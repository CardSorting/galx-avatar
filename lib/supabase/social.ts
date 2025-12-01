'use client';

import { getSupabaseClient } from './client';
import type { Comment, CommentInsert, CommentWithAuthor, Follow, NotificationInsert } from '@/types/database';

/**
 * Social interactions service for likes, comments, and follows
 */
class SocialService {
  private supabase = getSupabaseClient();

  // ========== LIKES ==========

  async toggleLike(avatarId: string, userId: string): Promise<boolean> {
    const { data: existing } = await this.supabase
      .from('likes')
      .select('user_id')
      .eq('avatar_id', avatarId)
      .eq('user_id', userId)
      .maybeSingle();

    if (existing) {
      await this.supabase.from('likes').delete()
        .eq('avatar_id', avatarId)
        .eq('user_id', userId);
      return false;
    } else {
      await this.supabase.from('likes').insert({
        avatar_id: avatarId,
        user_id: userId,
      });

      // Create notification for avatar owner
      const { data: avatar } = await this.supabase
        .from('avatars')
        .select('user_id')
        .eq('id', avatarId)
        .single();

      if (avatar && avatar.user_id !== userId) {
        await this.createNotification({
          user_id: avatar.user_id,
          type: 'like',
          actor_id: userId,
          target_type: 'avatar',
          target_id: avatarId,
        });
      }

      return true;
    }
  }

  async getLikeStatus(avatarId: string, userId: string): Promise<boolean> {
    const { data } = await this.supabase
      .from('likes')
      .select('user_id')
      .eq('avatar_id', avatarId)
      .eq('user_id', userId)
      .maybeSingle();

    return !!data;
  }

  async getLikedAvatarIds(userId: string): Promise<string[]> {
    const { data } = await this.supabase
      .from('likes')
      .select('avatar_id')
      .eq('user_id', userId);

    return data?.map(l => l.avatar_id) || [];
  }

  // ========== COMMENTS ==========

  async getComments(avatarId: string, signal?: AbortSignal): Promise<CommentWithAuthor[]> {
    // Fetch ALL comments (parents + replies) in a single query to avoid N+1 problem
    // Note: Supabase doesn't support AbortSignal directly, but we can check it before/after
    if (signal?.aborted) {
      throw new Error('Request aborted');
    }
    
    const { data: allComments, error } = await this.supabase
      .from('comments')
      .select(`
        *,
        author:profiles!user_id (
          id,
          username,
          display_name,
          avatar_url
        )
      `)
      .eq('avatar_id', avatarId)
      .order('created_at', { ascending: true });
    
    if (signal?.aborted) {
      throw new Error('Request aborted');
    }

    if (error) throw error;

    if (!allComments || allComments.length === 0) {
      return [];
    }

    // Separate parents and replies
    const parentComments = allComments.filter(c => !c.parent_id);
    const replies = allComments.filter(c => c.parent_id);

    // Group replies by parent_id for O(n) lookup
    const repliesByParent = new Map<string, typeof replies>();
    for (const reply of replies) {
      const parentId = reply.parent_id as string;
      if (!repliesByParent.has(parentId)) {
        repliesByParent.set(parentId, []);
      }
      repliesByParent.get(parentId)!.push(reply);
    }

    // Attach replies to their parent comments
    // Type assertion needed because Supabase query returns partial Profile type
    const commentsWithReplies = parentComments.map(comment => ({
      ...comment,
      replies: (repliesByParent.get(comment.id) || []),
    })) as CommentWithAuthor[];

    return commentsWithReplies;
  }

  async addComment(
    avatarId: string,
    userId: string,
    content: string,
    parentId?: string
  ): Promise<Comment> {
    // Insert comment first
    const { data, error } = await this.supabase
      .from('comments')
      .insert({
        avatar_id: avatarId,
        user_id: userId,
        content,
        parent_id: parentId,
      })
      .select()
      .single();

    if (error) throw error;

    // Parallelize fetching avatar and parent comment (if replying)
    const [avatarResult, parentCommentResult] = await Promise.all([
      // Get avatar owner for notification
      this.supabase
        .from('avatars')
        .select('user_id')
        .eq('id', avatarId)
        .single(),
      // Get parent comment author if replying
      parentId
        ? this.supabase
            .from('comments')
            .select('user_id')
            .eq('id', parentId)
            .single()
        : Promise.resolve({ data: null, error: null }),
    ]);

    const avatar = avatarResult.data;
    const parentComment = parentCommentResult.data;

    // Batch notification creation
    const notifications: NotificationInsert[] = [];

    // Notify avatar owner (if not the commenter)
    if (avatar && avatar.user_id !== userId) {
      notifications.push({
        user_id: avatar.user_id,
        type: 'comment',
        actor_id: userId,
        target_type: 'avatar',
        target_id: avatarId,
      });
    }

    // Notify parent comment author (if replying and not already notified)
    if (parentId && parentComment && parentComment.user_id !== userId && parentComment.user_id !== avatar?.user_id) {
      notifications.push({
        user_id: parentComment.user_id,
        type: 'comment',
        actor_id: userId,
        target_type: 'comment',
        target_id: parentId,
      });
    }

    // Batch insert all notifications
    if (notifications.length > 0) {
      await this.supabase.from('notifications').insert(notifications);
    }

    return data;
  }

  async deleteComment(commentId: string, userId: string): Promise<void> {
    await this.supabase.from('comments').delete()
      .eq('id', commentId)
      .eq('user_id', userId);
  }

  async updateComment(commentId: string, userId: string, content: string): Promise<void> {
    await this.supabase.from('comments').update({ content, updated_at: new Date().toISOString() })
      .eq('id', commentId)
      .eq('user_id', userId);
  }

  // ========== FOLLOWS ==========

  async toggleFollow(followerId: string, followingId: string): Promise<boolean> {
    if (followerId === followingId) return false;

    const { data: existing } = await this.supabase
      .from('follows')
      .select('follower_id')
      .eq('follower_id', followerId)
      .eq('following_id', followingId)
      .maybeSingle();

    if (existing) {
      await this.supabase.from('follows').delete()
        .eq('follower_id', followerId)
        .eq('following_id', followingId);
      return false;
    } else {
      await this.supabase.from('follows').insert({
        follower_id: followerId,
        following_id: followingId,
      });

      // Create notification
      await this.createNotification({
        user_id: followingId,
        type: 'new_follower',
        actor_id: followerId,
      });

      return true;
    }
  }

  async getFollowStatus(followerId: string, followingId: string): Promise<{
    isFollowing: boolean;
    isFollowedBy: boolean;
  }> {
    const { data } = await this.supabase
      .from('follows')
      .select('follower_id, following_id')
      .or(`and(follower_id.eq.${followerId},following_id.eq.${followingId}),and(follower_id.eq.${followingId},following_id.eq.${followerId})`);

    return {
      isFollowing: data?.some(f => f.follower_id === followerId) || false,
      isFollowedBy: data?.some(f => f.following_id === followerId) || false,
    };
  }

  async getFollowers(userId: string): Promise<string[]> {
    const { data } = await this.supabase
      .from('follows')
      .select('follower_id')
      .eq('following_id', userId);

    return data?.map(f => f.follower_id) || [];
  }

  async getFollowing(userId: string): Promise<string[]> {
    const { data } = await this.supabase
      .from('follows')
      .select('following_id')
      .eq('follower_id', userId);

    return data?.map(f => f.following_id) || [];
  }

  // ========== NOTIFICATIONS ==========

  private async createNotification(notification: NotificationInsert): Promise<void> {
    await this.supabase.from('notifications').insert(notification);
  }
}

export const socialService = new SocialService();

