'use client';

import type { Avatar } from '@/types/avatar';
import type { DBAvatar } from '@/types/database';

/**
 * Converts a DBAvatar (from Supabase) to Avatar (for studio)
 * Fetches the image from URL and converts to base64 data URI
 */
export async function convertDBAvatarToAvatar(dbAvatar: DBAvatar): Promise<Avatar> {
  try {
    // Fetch image from URL
    const response = await fetch(dbAvatar.image_url);
    if (!response.ok) {
      throw new Error(`Failed to fetch image: ${response.statusText}`);
    }

    // Convert to blob
    const blob = await response.blob();
    
    // Convert blob to base64 data URI
    const base64Data = await blobToBase64(blob);
    
    // Convert created_at timestamp to number
    const createdAt = new Date(dbAvatar.created_at).getTime();
    
    return {
      id: dbAvatar.id,
      imageData: base64Data,
      prompt: dbAvatar.prompt,
      createdAt,
      parentId: dbAvatar.parent_id || undefined,
    };
  } catch (error) {
    console.error('Failed to convert DBAvatar to Avatar:', error);
    throw new Error(
      `Failed to load avatar: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
}

/**
 * Converts multiple DBAvatars to Avatars
 */
export async function convertDBAvatarsToAvatars(dbAvatars: DBAvatar[]): Promise<Avatar[]> {
  const results = await Promise.allSettled(
    dbAvatars.map(avatar => convertDBAvatarToAvatar(avatar))
  );

  const avatars: Avatar[] = [];
  const errors: Error[] = [];

  results.forEach((result, index) => {
    if (result.status === 'fulfilled') {
      avatars.push(result.value);
    } else {
      console.error(`Failed to convert avatar ${dbAvatars[index].id}:`, result.reason);
      errors.push(
        new Error(`Failed to load avatar ${dbAvatars[index].id}: ${result.reason}`)
      );
    }
  });

  if (errors.length > 0 && avatars.length === 0) {
    // If all failed, throw the first error
    throw errors[0];
  }

  return avatars;
}

/**
 * Converts a Blob to base64 data URI
 */
function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result;
      if (typeof result === 'string') {
        resolve(result);
      } else {
        reject(new Error('Failed to convert blob to base64'));
      }
    };
    reader.onerror = () => {
      reject(new Error('Failed to read blob'));
    };
    reader.readAsDataURL(blob);
  });
}

