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

  async getComments(avatarId: string): Promise<CommentWithAuthor[]> {
    const { data, error } = await this.supabase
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
      .is('parent_id', null)
      .order('created_at', { ascending: true });

    if (error) throw error;

    // Get replies for each comment
    const commentsWithReplies = await Promise.all(
      (data || []).map(async (comment) => {
        const { data: replies } = await this.supabase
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
          .eq('parent_id', comment.id)
          .order('created_at', { ascending: true });

        return {
          ...comment,
          replies: replies || [],
        } as CommentWithAuthor;
      })
    );

    return commentsWithReplies;
  }

  async addComment(
    avatarId: string,
    userId: string,
    content: string,
    parentId?: string
  ): Promise<Comment> {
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

    // Create notification for avatar owner
    const { data: avatar } = await this.supabase
      .from('avatars')
      .select('user_id')
      .eq('id', avatarId)
      .single();

    if (avatar && avatar.user_id !== userId) {
      await this.createNotification({
        user_id: avatar.user_id,
        type: 'comment',
        actor_id: userId,
        target_type: 'avatar',
        target_id: avatarId,
      });
    }

    // If replying, also notify the parent comment author
    if (parentId) {
      const { data: parentComment } = await this.supabase
        .from('comments')
        .select('user_id')
        .eq('id', parentId)
        .single();

      if (parentComment && parentComment.user_id !== userId && parentComment.user_id !== avatar?.user_id) {
        await this.createNotification({
          user_id: parentComment.user_id,
          type: 'comment',
          actor_id: userId,
          target_type: 'comment',
          target_id: parentId,
        });
      }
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

