'use client';

import { getSupabaseClient } from './client';
import type { DBAvatar, DBAvatarInsert, AvatarWithCreator, Profile } from '@/types/database';
import type { SupabaseClient } from '@supabase/supabase-js';

const AVATARS_PUBLIC_BUCKET = 'avatars-public';
const AVATARS_PRIVATE_BUCKET = 'avatars-private';

/**
 * Avatar Storage Service - handles all avatar CRUD operations with Supabase
 */
class AvatarStorageService {
  private get supabase(): SupabaseClient {
    return getSupabaseClient() as SupabaseClient;
  }

  /**
   * Upload avatar image to Supabase Storage
   */
  async uploadAvatar(
    base64Data: string,
    userId: string,
    isPublic: boolean = true
  ): Promise<string> {
    // Convert base64 to blob
    const base64Response = await fetch(base64Data);
    const blob = await base64Response.blob();
    
    // Generate unique filename
    const fileName = `${userId}/${Date.now()}-${Math.random().toString(36).substring(2, 9)}.png`;
    const bucket = isPublic ? AVATARS_PUBLIC_BUCKET : AVATARS_PRIVATE_BUCKET;

    const { data, error } = await this.supabase.storage
      .from(bucket)
      .upload(fileName, blob, {
        contentType: 'image/png',
        upsert: false,
      });

    if (error) {
      throw new Error(`Failed to upload avatar: ${error.message}`);
    }

    // Get public URL for public bucket
    if (isPublic) {
      const { data: urlData } = this.supabase.storage
        .from(bucket)
        .getPublicUrl(data.path);
      return urlData.publicUrl;
    }

    // For private bucket, return signed URL
    const { data: signedData, error: signedError } = await this.supabase.storage
      .from(bucket)
      .createSignedUrl(data.path, 60 * 60 * 24 * 365); // 1 year

    if (signedError) {
      throw new Error(`Failed to create signed URL: ${signedError.message}`);
    }

    return signedData.signedUrl;
  }

  /**
   * Save avatar record to database
   */
  async saveAvatar(avatar: DBAvatarInsert): Promise<DBAvatar> {
    const { data, error } = await this.supabase
      .from('avatars')
      .insert(avatar as Record<string, unknown>)
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to save avatar: ${error.message}`);
    }

    return data as DBAvatar;
  }

  /**
   * Create avatar with image upload
   */
  async createAvatar(
    base64Image: string,
    prompt: string,
    userId: string,
    isPublic: boolean = true,
    parentId?: string
  ): Promise<DBAvatar> {
    // Upload image first
    const imageUrl = await this.uploadAvatar(base64Image, userId, isPublic);

    // Save avatar record
    return this.saveAvatar({
      user_id: userId,
      image_url: imageUrl,
      prompt,
      is_public: isPublic,
      parent_id: parentId,
    });
  }

  /**
   * Get all avatars for a user
   */
  async getUserAvatars(userId: string): Promise<DBAvatar[]> {
    const { data, error } = await this.supabase
      .from('avatars')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Failed to fetch avatars: ${error.message}`);
    }

    return data || [];
  }

  /**
   * Get public avatars with creator info (for explore page)
   */
  async getPublicAvatars(options: {
    limit?: number;
    offset?: number;
    orderBy?: 'created_at' | 'likes_count';
    following?: string[]; // user IDs to filter by
  } = {}): Promise<AvatarWithCreator[]> {
    const { limit = 20, offset = 0, orderBy = 'created_at', following } = options;

    let query = this.supabase
      .from('avatars')
      .select(`
        *,
        creator:profiles!user_id (
          id,
          username,
          display_name,
          avatar_url
        )
      `)
      .eq('is_public', true)
      .order(orderBy, { ascending: false })
      .range(offset, offset + limit - 1);

    if (following && following.length > 0) {
      query = query.in('user_id', following);
    }

    const { data, error } = await query;

    if (error) {
      throw new Error(`Failed to fetch public avatars: ${error.message}`);
    }

    return (data || []) as unknown as AvatarWithCreator[];
  }

  /**
   * Get a single avatar by ID
   */
  async getAvatar(avatarId: string): Promise<DBAvatar | null> {
    const { data, error } = await this.supabase
      .from('avatars')
      .select('*')
      .eq('id', avatarId)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null;
      throw new Error(`Failed to fetch avatar: ${error.message}`);
    }

    return data;
  }

  /**
   * Get avatar with creator info
   */
  async getAvatarWithCreator(avatarId: string): Promise<AvatarWithCreator | null> {
    const { data, error } = await this.supabase
      .from('avatars')
      .select(`
        *,
        creator:profiles!user_id (
          id,
          username,
          display_name,
          avatar_url,
          followers_count
        )
      `)
      .eq('id', avatarId)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null;
      throw new Error(`Failed to fetch avatar: ${error.message}`);
    }

    return data as unknown as AvatarWithCreator;
  }

  /**
   * Update avatar visibility
   */
  async updateVisibility(avatarId: string, isPublic: boolean): Promise<void> {
    const { error } = await this.supabase
      .from('avatars')
      .update({ is_public: isPublic } as Record<string, unknown>)
      .eq('id', avatarId);

    if (error) {
      throw new Error(`Failed to update avatar: ${error.message}`);
    }
  }

  /**
   * Delete an avatar
   */
  async deleteAvatar(avatarId: string): Promise<void> {
    // First get the avatar to find the storage path
    const avatar = await this.getAvatar(avatarId);
    if (!avatar) return;

    // Delete from database (cascade will handle likes, comments, etc.)
    const { error } = await this.supabase
      .from('avatars')
      .delete()
      .eq('id', avatarId);

    if (error) {
      throw new Error(`Failed to delete avatar: ${error.message}`);
    }

    // Try to delete from storage (extract path from URL)
    try {
      const url = new URL(avatar.image_url);
      const pathMatch = url.pathname.match(/\/storage\/v1\/object\/public\/([^/]+)\/(.+)/);
      if (pathMatch) {
        const [, bucket, path] = pathMatch;
        await this.supabase.storage.from(bucket).remove([path]);
      }
    } catch (e) {
      console.error('Failed to delete avatar from storage:', e);
    }
  }

  /**
   * Delete multiple avatars
   */
  async deleteAvatars(avatarIds: string[]): Promise<void> {
    for (const id of avatarIds) {
      await this.deleteAvatar(id);
    }
  }

  /**
   * Check if user has liked an avatar
   */
  async hasLiked(avatarId: string, userId: string): Promise<boolean> {
    const { data, error } = await this.supabase
      .from('likes')
      .select('avatar_id')
      .eq('avatar_id', avatarId)
      .eq('user_id', userId)
      .maybeSingle();

    if (error) return false;
    return !!data;
  }

  /**
   * Get avatars liked by user
   */
  async getLikedAvatars(userId: string): Promise<AvatarWithCreator[]> {
    const { data, error } = await this.supabase
      .from('likes')
      .select(`
        avatar:avatars (
          *,
          creator:profiles!user_id (
            id,
            username,
            display_name,
            avatar_url
          )
        )
      `)
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Failed to fetch liked avatars: ${error.message}`);
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return (data?.map((d: any) => d.avatar) || []) as AvatarWithCreator[];
  }
}

// Export singleton instance
export const avatarStorageService = new AvatarStorageService();

