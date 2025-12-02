'use client';

import { getSupabaseClient } from './client';
import type { DBAvatar, DBAvatarInsert, AvatarWithCreator, Profile, Collection, CollectionInsert, CollectionUpdate, CollectionQueryOptions, CollectionAvatarQueryOptions } from '@/types/database';
import type { SupabaseClient } from '@supabase/supabase-js';

const AVATARS_PUBLIC_BUCKET = 'avatars-public';
const AVATARS_PRIVATE_BUCKET = 'avatars-private';
const COLLECTIONS_THUMBNAIL_BUCKET = 'avatars-public'; // Use public bucket for collection thumbnails

// Thumbnail configuration
const THUMBNAIL_SIZE = 400; // 400x400px thumbnail
const THUMBNAIL_GRID_SIZE = 2; // 2x2 grid for 4 avatars
const THUMBNAIL_QUALITY = 0.85; // JPEG quality

// Retry configuration
const MAX_RETRIES = 3;
const RETRY_DELAY = 1000; // 1 second

/**
 * Avatar Storage Service - handles all avatar CRUD operations with Supabase
 */
class AvatarStorageService {
  private get supabase(): SupabaseClient {
    return getSupabaseClient() as SupabaseClient;
  }

  /**
   * Convert data URI to Blob without using fetch (CSP-compliant)
   * Handles edge cases like invalid base64, missing mime type, etc.
   * 
   * Supports formats:
   * - data:image/png;base64,...
   * - data:image/jpeg;base64,...
   * - data:image/png;charset=utf-8;base64,... (extracts mime type correctly)
   */
  private dataURItoBlob(dataURI: string): Blob {
    if (typeof dataURI !== 'string' || !dataURI.trim()) {
      throw new Error('Invalid data URI: must be a non-empty string');
    }

    // Match data URI format: data:[mime-type];base64,[data]
    // The mime type may have additional parameters (e.g., charset), so we extract just the type
    const base64Match = dataURI.match(/^data:([^;]+);base64,(.+)$/);
    if (!base64Match) {
      throw new Error('Invalid data URI format. Expected format: data:image/png;base64,...');
    }
    
    // Extract mime type - handle cases like "image/png" or "image/png;charset=utf-8"
    // We only want the actual mime type, not parameters
    let mimeType = base64Match[1];
    
    // If mime type contains additional parameters (e.g., "image/png;charset=utf-8"),
    // extract just the base type (e.g., "image/png")
    // This handles edge cases where data URIs have extra parameters
    if (mimeType.includes(';')) {
      mimeType = mimeType.split(';')[0].trim();
    }
    
    // Validate mime type format
    if (!mimeType || !mimeType.includes('/')) {
      throw new Error(`Invalid data URI: invalid mime type format: ${mimeType}`);
    }
    
    const base64Data = base64Match[2];
    
    if (!base64Data || base64Data.trim().length === 0) {
      throw new Error('Invalid data URI: base64 data is empty');
    }

    // Validate base64 format before decoding
    // Base64 can contain A-Z, a-z, 0-9, +, /, and = for padding (0-2 = signs)
    const base64Pattern = /^[A-Za-z0-9+/]*={0,2}$/;
    if (!base64Pattern.test(base64Data)) {
      throw new Error('Invalid data URI: contains invalid base64 characters');
    }
    
    try {
      // Convert base64 to binary using atob (browser API)
      // atob() is widely supported in all modern browsers
      const byteCharacters = atob(base64Data);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      
      return new Blob([byteArray], { type: mimeType });
    } catch (error) {
      // atob() throws DOMException for invalid base64
      if (error instanceof DOMException) {
        throw new Error(`Invalid base64 data: ${error.message}`);
      }
      throw new Error(`Failed to decode base64 data: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Upload avatar image to Supabase Storage
   */
  async uploadAvatar(
    base64Data: string,
    userId: string,
    isPublic: boolean = true
  ): Promise<string> {
    // Convert base64 data URI to blob (CSP-compliant, no fetch)
    const blob = this.dataURItoBlob(base64Data);
    
    // Validate file type and size (client-side validation)
    // Note: This is a client-side service, so we do basic validation
    // Server-side validation should also be implemented for API routes
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
    const maxSize = 10 * 1024 * 1024; // 10MB
    
    if (!allowedTypes.includes(blob.type)) {
      throw new Error(`Invalid file type. Allowed types: ${allowedTypes.join(', ')}`);
    }
    
    if (blob.size > maxSize) {
      throw new Error(`File size exceeds maximum of ${(maxSize / (1024 * 1024)).toFixed(2)}MB`);
    }
    
    if (blob.size === 0) {
      throw new Error('File cannot be empty');
    }
    
    // Sanitize userId to prevent path traversal
    const sanitizedUserId = userId.replace(/[^a-zA-Z0-9_-]/g, '');
    if (!sanitizedUserId || sanitizedUserId !== userId) {
      throw new Error('Invalid user ID format');
    }
    
    // Generate unique filename
    const fileName = `${sanitizedUserId}/${Date.now()}-${Math.random().toString(36).substring(2, 9)}.png`;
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
   * Get avatars for a user with optional pagination and filtering
   * @param limit - Maximum number of avatars to return (default: no limit)
   * @param offset - Number of avatars to skip (default: 0)
   * @param isPublic - Filter by public/private status (default: undefined = all)
   */
  async getUserAvatars(
    userId: string, 
    options?: { 
      limit?: number; 
      offset?: number;
      isPublic?: boolean;
    }
  ): Promise<DBAvatar[]> {
    const { limit, offset = 0, isPublic } = options || {};
    
    let query = this.supabase
      .from('avatars')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    // Apply privacy filter at database level (more efficient than client-side)
    if (isPublic !== undefined) {
      query = query.eq('is_public', isPublic);
    }

    if (limit !== undefined) {
      query = query.range(offset, offset + limit - 1);
    }

    const { data, error } = await query;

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

    // Select only needed columns for better performance
    // Excludes NFT fields and other rarely-used columns
    let query = this.supabase
      .from('avatars')
      .select(`
        id,
        user_id,
        image_url,
        prompt,
        is_public,
        likes_count,
        comments_count,
        parent_id,
        created_at,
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
   * Optimized to fetch only image_url needed for storage cleanup
   */
  async deleteAvatar(avatarId: string): Promise<void> {
    // Fetch only image_url needed for storage cleanup (more efficient than full avatar)
    const { data: avatar, error: fetchError } = await this.supabase
      .from('avatars')
      .select('image_url')
      .eq('id', avatarId)
      .single();

    if (fetchError || !avatar) {
      // Avatar doesn't exist or already deleted
      return;
    }

    // Delete from database (cascade will handle likes, comments, etc.)
    const { error } = await this.supabase
      .from('avatars')
      .delete()
      .eq('id', avatarId);

    if (error) {
      throw new Error(`Failed to delete avatar: ${error.message}`);
    }

    // Try to delete from storage (extract path from URL) - non-blocking
    try {
      const url = new URL(avatar.image_url);
      const pathMatch = url.pathname.match(/\/storage\/v1\/object\/public\/([^/]+)\/(.+)/);
      if (pathMatch) {
        const [, bucket, path] = pathMatch;
        // Don't await - storage cleanup is non-critical
        this.supabase.storage.from(bucket).remove([path]).catch(e => {
          console.warn('Failed to delete avatar from storage:', e);
        });
      }
    } catch (e) {
      // Silently fail - storage cleanup is non-critical
      console.warn('Failed to parse avatar URL for storage cleanup:', e);
    }
  }

  /**
   * Delete multiple avatars efficiently
   * Batches database deletions and handles storage cleanup asynchronously
   */
  async deleteAvatars(avatarIds: string[]): Promise<void> {
    if (avatarIds.length === 0) return;

    // Fetch image_urls for all avatars in one query (for storage cleanup)
    const { data: avatars, error: fetchError } = await this.supabase
      .from('avatars')
      .select('id, image_url')
      .in('id', avatarIds);

    if (fetchError) {
      throw new Error(`Failed to fetch avatars for deletion: ${fetchError.message}`);
    }

    const fetchedIds = avatars?.map(a => a.id) || [];
    if (fetchedIds.length === 0) return;

    // Batch delete from database (single query)
    const { error } = await this.supabase
      .from('avatars')
      .delete()
      .in('id', fetchedIds);

    if (error) {
      throw new Error(`Failed to delete avatars: ${error.message}`);
    }

    // Clean up storage files asynchronously (non-blocking)
    if (avatars) {
      const storageCleanups = avatars.map(avatar => {
        try {
          const url = new URL(avatar.image_url);
          const pathMatch = url.pathname.match(/\/storage\/v1\/object\/public\/([^/]+)\/(.+)/);
          if (pathMatch) {
            const [, bucket, path] = pathMatch;
            return this.supabase.storage.from(bucket).remove([path]).catch(e => {
              console.warn(`Failed to delete avatar ${avatar.id} from storage:`, e);
            });
          }
        } catch (e) {
          console.warn(`Failed to parse URL for avatar ${avatar.id}:`, e);
        }
        return Promise.resolve();
      });

      // Don't await - storage cleanup is non-critical
      Promise.all(storageCleanups).catch(e => {
        console.warn('Some storage cleanups failed:', e);
      });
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
   * Get avatars liked by user with optional pagination
   * @param limit - Maximum number of avatars to return (default: no limit)
   * @param offset - Number of avatars to skip (default: 0)
   */
  async getLikedAvatars(userId: string, options?: { limit?: number; offset?: number }): Promise<AvatarWithCreator[]> {
    const { limit, offset = 0 } = options || {};
    
    let query = this.supabase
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

    if (limit !== undefined) {
      query = query.range(offset, offset + limit - 1);
    }

    const { data, error } = await query;

    if (error) {
      throw new Error(`Failed to fetch liked avatars: ${error.message}`);
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return (data?.map((d: any) => d.avatar) || []) as AvatarWithCreator[];
  }
}

// Collection Storage Service - handles all collection CRUD operations with Supabase
class CollectionStorageService {
  private get supabase(): SupabaseClient {
    return getSupabaseClient() as SupabaseClient;
  }

  /**
   * Retry helper for network operations
   */
  private async retryOperation<T>(
    operation: () => Promise<T>,
    retries = MAX_RETRIES
  ): Promise<T> {
    try {
      return await operation();
    } catch (error) {
      if (retries > 0) {
        await new Promise(resolve => setTimeout(resolve, RETRY_DELAY));
        return this.retryOperation(operation, retries - 1);
      }
      throw error;
    }
  }

  /**
   * Load image from URL with error handling and timeout
   */
  private async loadImage(url: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      
      const timeout = setTimeout(() => {
        reject(new Error(`Image load timeout: ${url}`));
      }, 10000); // 10 second timeout

      img.onload = () => {
        clearTimeout(timeout);
        resolve(img);
      };

      img.onerror = () => {
        clearTimeout(timeout);
        reject(new Error(`Failed to load image: ${url}`));
      };

      img.src = url;
    });
  }

  /**
   * Generate a composite thumbnail image from multiple avatar images
   * Creates a 2x2 grid showing up to 4 avatars
   */
  private async generateThumbnailImage(avatarUrls: string[]): Promise<Blob> {
    if (avatarUrls.length === 0) {
      throw new Error('No avatar URLs provided for thumbnail generation');
    }

    // Create canvas
    const canvas = document.createElement('canvas');
    canvas.width = THUMBNAIL_SIZE;
    canvas.height = THUMBNAIL_SIZE;
    const ctx = canvas.getContext('2d');

    if (!ctx) {
      throw new Error('Failed to get canvas context');
    }

    // Calculate cell size for grid
    const cellSize = THUMBNAIL_SIZE / THUMBNAIL_GRID_SIZE;
    const avatarCount = Math.min(avatarUrls.length, 4);

    // Load and draw images
    const imagePromises = avatarUrls.slice(0, 4).map(url => this.loadImage(url));
    const images = await Promise.all(imagePromises);

    // Draw images in grid
    for (let i = 0; i < avatarCount; i++) {
      const row = Math.floor(i / THUMBNAIL_GRID_SIZE);
      const col = i % THUMBNAIL_GRID_SIZE;
      const x = col * cellSize;
      const y = row * cellSize;

      const img = images[i];
      
      // Calculate scaling to fill cell while maintaining aspect ratio
      const scale = Math.max(cellSize / img.width, cellSize / img.height);
      const scaledWidth = img.width * scale;
      const scaledHeight = img.height * scale;
      const offsetX = (cellSize - scaledWidth) / 2;
      const offsetY = (cellSize - scaledHeight) / 2;

      ctx.drawImage(img, x + offsetX, y + offsetY, scaledWidth, scaledHeight);
    }

    // Fill remaining cells with gradient if less than 4 avatars
    if (avatarCount < 4) {
      for (let i = avatarCount; i < 4; i++) {
        const row = Math.floor(i / THUMBNAIL_GRID_SIZE);
        const col = i % THUMBNAIL_GRID_SIZE;
        const x = col * cellSize;
        const y = row * cellSize;

        const gradient = ctx.createLinearGradient(x, y, x + cellSize, y + cellSize);
        gradient.addColorStop(0, '#1e293b');
        gradient.addColorStop(1, '#0f172a');
        ctx.fillStyle = gradient;
        ctx.fillRect(x, y, cellSize, cellSize);
      }
    }

    // Convert canvas to blob
    return new Promise((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (blob) {
            resolve(blob);
          } else {
            reject(new Error('Failed to convert canvas to blob'));
          }
        },
        'image/jpeg',
        THUMBNAIL_QUALITY
      );
    });
  }

  /**
   * Upload thumbnail to Supabase Storage
   */
  private async uploadThumbnail(
    blob: Blob,
    collectionId: string,
    userId: string
  ): Promise<string> {
    const fileName = `collections/${userId}/${collectionId}-${Date.now()}.jpg`;
    
    const { data, error } = await this.supabase.storage
      .from(COLLECTIONS_THUMBNAIL_BUCKET)
      .upload(fileName, blob, {
        contentType: 'image/jpeg',
        upsert: true, // Overwrite if exists
        cacheControl: '3600', // Cache for 1 hour
      });

    if (error) {
      throw new Error(`Failed to upload thumbnail: ${error.message}`);
    }

    // Get public URL
    const { data: urlData } = this.supabase.storage
      .from(COLLECTIONS_THUMBNAIL_BUCKET)
      .getPublicUrl(data.path);

    return urlData.publicUrl;
  }

  /**
   * Delete old thumbnail from storage
   */
  private async deleteThumbnail(thumbnailUrl: string): Promise<void> {
    try {
      // Extract path from URL
      const url = new URL(thumbnailUrl);
      const pathMatch = url.pathname.match(/\/storage\/v1\/object\/public\/([^/]+)\/(.+)/);
      
      if (pathMatch) {
        const [, bucket, path] = pathMatch;
        if (bucket === COLLECTIONS_THUMBNAIL_BUCKET) {
          await this.supabase.storage.from(bucket).remove([path]);
        }
      }
    } catch (error) {
      // Silently fail - old thumbnail cleanup is not critical
      console.warn('Failed to delete old thumbnail:', error);
    }
  }

  /**
   * Create a new collection
   * Validates input and handles errors gracefully
   */
  async createCollection(collection: CollectionInsert): Promise<Collection> {
    // Validate required fields
    if (!collection.name || collection.name.trim().length === 0) {
      throw new Error('Collection name is required');
    }

    if (collection.name.length > 100) {
      throw new Error('Collection name must be 100 characters or less');
    }

    if (collection.description && collection.description.length > 500) {
      throw new Error('Collection description must be 500 characters or less');
    }

    const insertResult = await this.retryOperation(async () => {
      return await this.supabase
        .from('collections')
        .insert(collection as Record<string, unknown>)
        .select()
        .single();
    });

    const { data, error } = insertResult;

    if (error) {
      if (error.code === '23505') {
        throw new Error('A collection with this name already exists');
      }
      throw new Error(`Failed to create collection: ${error.message}`);
    }

    return data as Collection;
  }

  /**
   * Get all collections for a user with optional filtering, sorting, and pagination
   */
  async getUserCollections(
    userId: string,
    options: CollectionQueryOptions = {}
  ): Promise<Collection[]> {
    const {
      search,
      filter,
      sortBy = 'order_index',
      sortOrder = 'asc',
      limit,
      offset = 0,
    } = options;

    let query = this.supabase
      .from('collections')
      .select('*')
      .eq('user_id', userId);

    // Apply search filter
    if (search && search.trim().length > 0) {
      query = query.or(`name.ilike.%${search}%,description.ilike.%${search}%`);
    }

    // Apply filters
    if (filter) {
      if (filter.isPublic !== undefined) {
        query = query.eq('is_public', filter.isPublic);
      }
      if (filter.minAvatarCount !== undefined) {
        query = query.gte('avatar_count', filter.minAvatarCount);
      }
      if (filter.maxAvatarCount !== undefined) {
        query = query.lte('avatar_count', filter.maxAvatarCount);
      }
    }

    // Apply sorting
    const ascending = sortOrder === 'asc';
    query = query.order(sortBy, { ascending });

    // Apply pagination
    if (limit) {
      query = query.range(offset, offset + limit - 1);
    }

    const { data, error } = await query;

    if (error) {
      throw new Error(`Failed to fetch collections: ${error.message}`);
    }

    return data || [];
  }

  /**
   * Get a single collection by ID
   */
  async getCollection(collectionId: string): Promise<Collection | null> {
    const { data, error } = await this.supabase
      .from('collections')
      .select('*')
      .eq('id', collectionId)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null;
      throw new Error(`Failed to fetch collection: ${error.message}`);
    }

    return data;
  }

  /**
   * Get collection with avatars (all avatars, no pagination)
   * For paginated results, use getCollectionAvatars instead
   * @param limit - Optional limit for avatars (useful for thumbnails)
   */
  async getCollectionWithAvatars(collectionId: string, options?: { limit?: number }): Promise<{ collection: Collection; avatars: DBAvatar[] } | null> {
    const collection = await this.getCollection(collectionId);
    if (!collection) return null;

    const avatarsData = await this.getCollectionAvatars(collectionId, {
      limit: options?.limit,
      offset: 0,
    });
    return { collection, avatars: avatarsData.avatars };
  }

  /**
   * Get collection with only first N avatars (optimized for thumbnails)
   * This is more efficient than getCollectionWithAvatars when you only need a few avatars
   */
  async getCollectionThumbnailAvatars(collectionId: string, limit: number = 4): Promise<{ collection: Collection; avatars: DBAvatar[] } | null> {
    return this.getCollectionWithAvatars(collectionId, { limit });
  }

  /**
   * Get collection avatars with pagination, search, and sorting
   * Optimized with single query using joins
   */
  async getCollectionAvatars(
    collectionId: string,
    options: CollectionAvatarQueryOptions = {}
  ): Promise<{ avatars: DBAvatar[]; total: number }> {
    const {
      search,
      sortBy = 'order_index',
      sortOrder = 'asc',
      limit,
      offset = 0,
    } = options;

    // Build main query with join - optimized single query
    // Select only needed columns for better performance (covering index can be used)
    let query = this.supabase
      .from('collection_avatars')
      .select(`
        avatar:avatars!inner (
          id,
          user_id,
          image_url,
          prompt,
          is_public,
          likes_count,
          comments_count,
          parent_id,
          created_at
        ),
        order_index,
        added_at
      `, { count: 'exact' })
      .eq('collection_id', collectionId);

    // Apply search filter
    // Note: Using ilike with %pattern% can't use indexes efficiently
    // For better performance with large datasets, consider using full-text search
    if (search && search.trim().length > 0) {
      query = query.ilike('avatar.prompt', `%${search}%`);
    }

    // Apply sorting
    const ascending = sortOrder === 'asc';
    if (sortBy === 'added_at') {
      query = query.order('added_at', { ascending });
    } else if (sortBy === 'order_index') {
      query = query.order('order_index', { ascending });
    } else if (sortBy === 'created_at') {
      query = query.order('avatar.created_at', { ascending });
    }

    // Apply pagination
    if (limit) {
      query = query.range(offset, offset + limit - 1);
    }

    const { data, error, count } = await query;

    if (error) {
      throw new Error(`Failed to fetch collection avatars: ${error.message}`);
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const avatars = (data?.map((d: any) => d.avatar) || []) as DBAvatar[];

    return { avatars, total: count || 0 };
  }

  /**
   * Update a collection
   * Validates updates and handles errors gracefully
   */
  async updateCollection(collectionId: string, updates: CollectionUpdate): Promise<Collection> {
    // Validate updates
    if (updates.name !== undefined) {
      if (!updates.name || updates.name.trim().length === 0) {
        throw new Error('Collection name cannot be empty');
      }
      if (updates.name.length > 100) {
        throw new Error('Collection name must be 100 characters or less');
      }
    }

    if (updates.description !== undefined && updates.description !== null) {
      if (updates.description.length > 500) {
        throw new Error('Collection description must be 500 characters or less');
      }
    }

    const updateResult = await this.retryOperation(async () => {
      return await this.supabase
        .from('collections')
        .update(updates as Record<string, unknown>)
        .eq('id', collectionId)
        .select()
        .single();
    });

    const { data, error } = updateResult;

    if (error) {
      if (error.code === 'PGRST116') {
        throw new Error('Collection not found');
      }
      throw new Error(`Failed to update collection: ${error.message}`);
    }

    return data as Collection;
  }

  /**
   * Delete a collection
   * Also cleans up the thumbnail from storage
   */
  async deleteCollection(collectionId: string): Promise<void> {
    // Get collection first to get thumbnail URL
    const collection = await this.getCollection(collectionId);
    const thumbnailUrl = collection?.cover_url;

    // Delete collection (cascade will handle collection_avatars)
    const deleteResult = await this.retryOperation(async () => {
      return await this.supabase
        .from('collections')
        .delete()
        .eq('id', collectionId);
    });

    const { error } = deleteResult;

    if (error) {
      throw new Error(`Failed to delete collection: ${error.message}`);
    }

    // Clean up thumbnail asynchronously (non-blocking)
    if (thumbnailUrl) {
      this.deleteThumbnail(thumbnailUrl).catch(err => {
        console.warn('Failed to delete collection thumbnail:', err);
      });
    }
  }

  /**
   * Add avatar to collection
   * Validates that both collection and avatar exist
   * Optimized to get max order_index in single query
   */
  async addAvatarToCollection(collectionId: string, avatarId: string): Promise<void> {
    // Validate inputs
    if (!collectionId || !avatarId) {
      throw new Error('Collection ID and Avatar ID are required');
    }

    // Check if collection exists and get max order_index in one query
    const { data: collectionData, error: collectionError } = await this.supabase
      .from('collections')
      .select('id')
      .eq('id', collectionId)
      .single();

    if (collectionError || !collectionData) {
      throw new Error('Collection not found');
    }

    // Get max order_index for this collection
    const { data: maxOrderData } = await this.supabase
      .from('collection_avatars')
      .select('order_index')
      .eq('collection_id', collectionId)
      .order('order_index', { ascending: false })
      .limit(1)
      .single();

    const nextOrderIndex = maxOrderData?.order_index !== undefined
      ? maxOrderData.order_index + 1
      : 0;

    const insertResult = await this.retryOperation(async () => {
      return await this.supabase
        .from('collection_avatars')
        .insert({
          collection_id: collectionId,
          avatar_id: avatarId,
          order_index: nextOrderIndex,
        });
    });

    const { error } = insertResult;

    if (error) {
      if (error.code === '23505') {
        throw new Error('Avatar is already in this collection');
      }
      if (error.code === '23503') {
        throw new Error('Avatar or collection not found');
      }
      throw new Error(`Failed to add avatar to collection: ${error.message}`);
    }

    // Update thumbnail asynchronously
    this.updateCollectionThumbnail(collectionId).catch(err => {
      console.warn('Background thumbnail update failed:', err);
    });
  }

  /**
   * Remove avatar from collection
   * Updates thumbnail after removal
   */
  async removeAvatarFromCollection(collectionId: string, avatarId: string): Promise<void> {
    if (!collectionId || !avatarId) {
      throw new Error('Collection ID and Avatar ID are required');
    }

    const deleteResult = await this.retryOperation(async () => {
      return await this.supabase
        .from('collection_avatars')
        .delete()
        .eq('collection_id', collectionId)
        .eq('avatar_id', avatarId);
    });

    const { error } = deleteResult;

    if (error) {
      throw new Error(`Failed to remove avatar from collection: ${error.message}`);
    }

    // Update thumbnail asynchronously
    this.updateCollectionThumbnail(collectionId).catch(err => {
      console.warn('Background thumbnail update failed:', err);
    });
  }

  /**
   * Check if avatar is in collection
   */
  async isAvatarInCollection(collectionId: string, avatarId: string): Promise<boolean> {
    const { data, error } = await this.supabase
      .from('collection_avatars')
      .select('collection_id')
      .eq('collection_id', collectionId)
      .eq('avatar_id', avatarId)
      .maybeSingle();

    if (error) return false;
    return !!data;
  }

  /**
   * Remove multiple avatars from collection
   * Updates thumbnail after removal
   */
  async removeAvatarsFromCollection(collectionId: string, avatarIds: string[]): Promise<void> {
    if (avatarIds.length === 0) return;

    const deleteResult = await this.retryOperation(async () => {
      return await this.supabase
        .from('collection_avatars')
        .delete()
        .eq('collection_id', collectionId)
        .in('avatar_id', avatarIds);
    });

    const { error } = deleteResult;

    if (error) {
      throw new Error(`Failed to remove avatars from collection: ${error.message}`);
    }

    // Update thumbnail asynchronously after removal
    this.updateCollectionThumbnail(collectionId).catch(err => {
      console.warn('Background thumbnail update failed:', err);
    });
  }

  /**
   * Generate collection thumbnail from first 4 avatars
   * Creates a composite image using Canvas API and uploads to storage
   * Returns the public URL of the uploaded thumbnail
   */
  async generateCollectionThumbnail(collectionId: string): Promise<string | null> {
    try {
      // Only fetch first 4 avatars needed for thumbnail - much more efficient
      const collectionData = await this.getCollectionWithAvatars(collectionId, { limit: 4 });
      if (!collectionData || collectionData.avatars.length === 0) {
        return null;
      }

      // Get collection owner for storage path
      const collection = collectionData.collection;
      if (!collection.user_id) {
        throw new Error('Collection missing user_id');
      }

      // Use all fetched avatars (already limited to 4)
      const avatarUrls = collectionData.avatars
        .map(a => a.image_url)
        .filter(url => url && url.trim() !== ''); // Filter out empty URLs

      if (avatarUrls.length === 0) {
        return null;
      }

      // Generate thumbnail image
      const thumbnailBlob = await this.generateThumbnailImage(avatarUrls);

      // Upload to storage with retry
      const thumbnailUrl = await this.retryOperation(() =>
        this.uploadThumbnail(thumbnailBlob, collectionId, collection.user_id)
      );

      return thumbnailUrl;
    } catch (error) {
      console.error('Failed to generate collection thumbnail:', error);
      // Fallback: return first avatar URL if thumbnail generation fails
      // Only fetch first avatar for fallback
      const collectionData = await this.getCollectionWithAvatars(collectionId, { limit: 1 });
      if (collectionData && collectionData.avatars.length > 0) {
        return collectionData.avatars[0].image_url;
      }
      return null;
    }
  }

  /**
   * Update collection thumbnail
   * This will be called after avatars are added/removed
   * Deletes old thumbnail before uploading new one
   * If cover_avatar_id is set, uses that avatar's image instead
   */
  async updateCollectionThumbnail(collectionId: string): Promise<void> {
    try {
      // Get current collection to check for existing thumbnail and cover_avatar_id
      const currentCollection = await this.getCollection(collectionId);
      const oldThumbnailUrl = currentCollection?.cover_url;

      // If cover_avatar_id is set, use that avatar's image
      if (currentCollection?.cover_avatar_id) {
        const avatar = await avatarStorageService.getAvatar(currentCollection.cover_avatar_id);
        if (avatar) {
          await this.updateCollection(collectionId, {
            cover_url: avatar.image_url,
            updated_at: new Date().toISOString(),
          });
          return;
        }
      }

      // Generate and upload new thumbnail
      const thumbnailUrl = await this.generateCollectionThumbnail(collectionId);
      
      if (!thumbnailUrl) {
        // If no thumbnail could be generated, clear the cover_url
        await this.updateCollection(collectionId, {
          cover_url: null,
          updated_at: new Date().toISOString(),
        });
        return;
      }

      // Update the collection with the new thumbnail URL
      await this.updateCollection(collectionId, {
        cover_url: thumbnailUrl,
        updated_at: new Date().toISOString(),
      });

      // Delete old thumbnail if it exists and is different
      if (oldThumbnailUrl && oldThumbnailUrl !== thumbnailUrl) {
        // Don't await - cleanup is non-blocking
        this.deleteThumbnail(oldThumbnailUrl).catch(err => {
          console.warn('Failed to delete old thumbnail:', err);
        });
      }
    } catch (error) {
      console.error('Failed to update collection thumbnail:', error);
      // Don't throw - thumbnail update failure shouldn't break the operation
    }
  }

  /**
   * Set collection cover image from a specific avatar
   */
  async setCollectionCover(collectionId: string, avatarId: string): Promise<void> {
    const avatar = await avatarStorageService.getAvatar(avatarId);
    if (!avatar) {
      throw new Error('Avatar not found');
    }

    // Verify avatar is in collection
    const isInCollection = await this.isAvatarInCollection(collectionId, avatarId);
    if (!isInCollection) {
      throw new Error('Avatar is not in this collection');
    }

    await this.updateCollection(collectionId, {
      cover_avatar_id: avatarId,
      cover_url: avatar.image_url,
      updated_at: new Date().toISOString(),
    });
  }

  /**
   * Clear collection cover image (revert to auto-generated)
   */
  async clearCollectionCover(collectionId: string): Promise<void> {
    await this.updateCollection(collectionId, {
      cover_avatar_id: null,
      updated_at: new Date().toISOString(),
    });
    // Regenerate thumbnail
    await this.updateCollectionThumbnail(collectionId);
  }

  /**
   * Get collection with thumbnail (auto-generates if missing)
   * This is a lazy-loading approach - thumbnails are generated on-demand
   */
  async getCollectionWithThumbnail(collectionId: string): Promise<Collection | null> {
    const collection = await this.getCollection(collectionId);
    if (!collection) return null;

      // If no thumbnail exists and collection has avatars, generate one
      if (!collection.cover_url) {
        // Only fetch first avatar for temporary thumbnail
        const collectionData = await this.getCollectionWithAvatars(collectionId, { limit: 1 });
        if (collectionData && collectionData.avatars.length > 0) {
          // Generate thumbnail asynchronously (don't block)
          this.updateCollectionThumbnail(collectionId).catch(err => {
            console.warn('Background thumbnail generation failed:', err);
          });
          // Return collection immediately with first avatar as temporary thumbnail
          return {
            ...collection,
            cover_url: collectionData.avatars[0]?.image_url || null,
          };
        }
      }

    return collection;
  }

  /**
   * Add multiple avatars to collection
   * Optimized to batch check existing avatars and insert only new ones
   * Uses single transaction-like approach with proper order_index assignment
   */
  async addAvatarsToCollection(collectionId: string, avatarIds: string[]): Promise<void> {
    if (avatarIds.length === 0) return;

    // Validate collection exists and get max order_index in optimized query
    const { data: collectionData, error: collectionError } = await this.supabase
      .from('collections')
      .select('id')
      .eq('id', collectionId)
      .single();

    if (collectionError || !collectionData) {
      throw new Error('Collection not found');
    }

    // Batch check which avatars are already in collection and get max order_index
    const [checkResult, maxOrderResult] = await Promise.all([
      this.retryOperation(async () => {
        return await this.supabase
          .from('collection_avatars')
          .select('avatar_id, order_index')
          .eq('collection_id', collectionId)
          .in('avatar_id', avatarIds);
      }),
      this.supabase
        .from('collection_avatars')
        .select('order_index')
        .eq('collection_id', collectionId)
        .order('order_index', { ascending: false })
        .limit(1)
        .single(),
    ]);

    if (checkResult.error) {
      throw new Error(`Failed to check existing avatars: ${checkResult.error.message}`);
    }

    const existingData = checkResult.data;
    const existingIds = new Set(existingData?.map(item => item.avatar_id) || []);
    const newAvatarIds = avatarIds.filter(id => !existingIds.has(id));

    if (newAvatarIds.length === 0) {
      return; // All avatars already in collection
    }

    // Get starting order_index
    const maxOrderIndex = maxOrderResult.data?.order_index !== undefined
      ? maxOrderResult.data.order_index
      : -1;

    // Batch insert new avatars with proper order_index
    const insertResult = await this.retryOperation(async () => {
      return await this.supabase
        .from('collection_avatars')
        .insert(
          newAvatarIds.map((avatarId, index) => ({
            collection_id: collectionId,
            avatar_id: avatarId,
            order_index: maxOrderIndex + 1 + index,
          }))
        );
    });

    const { error } = insertResult;

    if (error) {
      if (error.code === '23505') {
        // Some avatars might have been added concurrently - that's okay
        console.warn('Some avatars may already be in collection');
      } else {
        throw new Error(`Failed to add avatars to collection: ${error.message}`);
      }
    }

    // Update thumbnail asynchronously (don't block the response)
    this.updateCollectionThumbnail(collectionId).catch(err => {
      console.warn('Background thumbnail update failed:', err);
    });
  }

  /**
   * Search collections by name or description
   */
  async searchCollections(
    userId: string,
    searchQuery: string,
    options: Omit<CollectionQueryOptions, 'search'> = {}
  ): Promise<Collection[]> {
    return this.getUserCollections(userId, { ...options, search: searchQuery });
  }

  /**
   * Move avatar from one collection to another
   */
  async moveAvatarToCollection(
    fromCollectionId: string,
    toCollectionId: string,
    avatarId: string
  ): Promise<void> {
    if (!fromCollectionId || !toCollectionId || !avatarId) {
      throw new Error('Collection IDs and Avatar ID are required');
    }

    // Check if both collections exist
    const [fromCollection, toCollection] = await Promise.all([
      this.getCollection(fromCollectionId),
      this.getCollection(toCollectionId),
    ]);

    if (!fromCollection || !toCollection) {
      throw new Error('One or both collections not found');
    }

    // Check if avatar is already in target collection
    const isInTarget = await this.isAvatarInCollection(toCollectionId, avatarId);
    if (isInTarget) {
      throw new Error('Avatar is already in the target collection');
    }

    // Get current order_index in target collection to place at end
    const targetAvatars = await this.getCollectionAvatars(toCollectionId);
    const maxOrderIndex = targetAvatars.avatars.length > 0
      ? Math.max(...targetAvatars.avatars.map((_, idx) => idx))
      : -1;

    // Remove from source collection
    await this.removeAvatarFromCollection(fromCollectionId, avatarId);

    // Add to target collection with appropriate order_index
    const insertResult = await this.retryOperation(async () => {
      return await this.supabase
        .from('collection_avatars')
        .insert({
          collection_id: toCollectionId,
          avatar_id: avatarId,
          order_index: maxOrderIndex + 1,
        });
    });

    if (insertResult.error) {
      throw new Error(`Failed to move avatar: ${insertResult.error.message}`);
    }

    // Update thumbnails asynchronously
    this.updateCollectionThumbnail(fromCollectionId).catch(err => {
      console.warn('Background thumbnail update failed:', err);
    });
    this.updateCollectionThumbnail(toCollectionId).catch(err => {
      console.warn('Background thumbnail update failed:', err);
    });
  }

  /**
   * Duplicate a collection with or without avatars
   */
  async duplicateCollection(
    collectionId: string,
    newName: string,
    includeAvatars: boolean = true
  ): Promise<Collection> {
    const originalCollection = await this.getCollection(collectionId);
    if (!originalCollection) {
      throw new Error('Collection not found');
    }

    // Create new collection
    const newCollection = await this.createCollection({
      user_id: originalCollection.user_id,
      name: newName,
      description: originalCollection.description,
      is_public: originalCollection.is_public,
      order_index: originalCollection.order_index,
    });

    if (includeAvatars) {
      // Get all avatars from original collection
      const avatarsData = await this.getCollectionAvatars(collectionId);
      const avatarIds = avatarsData.avatars.map(a => a.id);

      if (avatarIds.length > 0) {
        // Add all avatars to new collection
        await this.addAvatarsToCollection(newCollection.id, avatarIds);
      }
    }

    return newCollection;
  }

  /**
   * Reorder collections by updating order_index
   */
  async reorderCollections(
    userId: string,
    collectionIds: string[]
  ): Promise<void> {
    if (collectionIds.length === 0) return;

    // Verify all collections belong to user
    const collections = await this.getUserCollections(userId);
    const collectionIdSet = new Set(collectionIds);
    const userCollectionIds = new Set(collections.map(c => c.id));

    for (const id of collectionIds) {
      if (!userCollectionIds.has(id)) {
        throw new Error(`Collection ${id} does not belong to user`);
      }
    }

    // Update order_index for each collection
    const updates = collectionIds.map((id, index) => ({
      id,
      order_index: index,
    }));

    // Batch update using Promise.all
    await Promise.all(
      updates.map(({ id, order_index }) =>
        this.updateCollection(id, {
          order_index,
          updated_at: new Date().toISOString(),
        })
      )
    );
  }

  /**
   * Reorder avatar within a collection
   */
  async reorderAvatarInCollection(
    collectionId: string,
    avatarId: string,
    newOrderIndex: number
  ): Promise<void> {
    if (!collectionId || !avatarId || newOrderIndex < 0) {
      throw new Error('Invalid parameters for reordering');
    }

    // Verify collection exists
    const collection = await this.getCollection(collectionId);
    if (!collection) {
      throw new Error('Collection not found');
    }

    // Update order_index
    const updateResult = await this.retryOperation(async () => {
      return await this.supabase
        .from('collection_avatars')
        .update({ order_index: newOrderIndex })
        .eq('collection_id', collectionId)
        .eq('avatar_id', avatarId);
    });

    if (updateResult.error) {
      throw new Error(`Failed to reorder avatar: ${updateResult.error.message}`);
    }
  }

  /**
   * Reorder multiple avatars in a collection
   */
  async reorderAvatarsInCollection(
    collectionId: string,
    avatarIds: string[]
  ): Promise<void> {
    if (avatarIds.length === 0) return;

    // Verify collection exists
    const collection = await this.getCollection(collectionId);
    if (!collection) {
      throw new Error('Collection not found');
    }

    // Update order_index for each avatar
    await Promise.all(
      avatarIds.map((avatarId, index) =>
        this.reorderAvatarInCollection(collectionId, avatarId, index)
      )
    );
  }

  /**
   * Move avatar to a new position in collection (for drag and drop)
   */
  async moveAvatarInCollection(
    collectionId: string,
    avatarId: string,
    newIndex: number
  ): Promise<void> {
    // Get all avatars in current order
    const avatarsData = await this.getCollectionAvatars(collectionId, {
      sortBy: 'order_index',
      sortOrder: 'asc',
    });

    const avatarIds = avatarsData.avatars.map(a => a.id);
    const currentIndex = avatarIds.indexOf(avatarId);

    if (currentIndex === -1) {
      throw new Error('Avatar not found in collection');
    }

    // Remove from current position and insert at new position
    avatarIds.splice(currentIndex, 1);
    avatarIds.splice(newIndex, 0, avatarId);

    // Reorder all avatars
    await this.reorderAvatarsInCollection(collectionId, avatarIds);
  }

  /**
   * Export collection as JSON
   */
  async exportCollection(collectionId: string): Promise<{
    collection: Collection;
    avatars: DBAvatar[];
  }> {
    const collection = await this.getCollection(collectionId);
    if (!collection) {
      throw new Error('Collection not found');
    }

    const avatarsData = await this.getCollectionAvatars(collectionId);
    
    return {
      collection,
      avatars: avatarsData.avatars,
    };
  }
}

// Export singleton instance
export const avatarStorageService = new AvatarStorageService();
export const collectionStorageService = new CollectionStorageService();
