'use client';

import type { Avatar } from '@/types/avatar';
import { DELAYS } from '@/lib/constants/app';

/**
 * Client-side avatar utility functions
 */

/**
 * Downloads an avatar image
 */
export function downloadAvatar(avatar: Avatar): void {
  const link = document.createElement('a');
  link.href = avatar.imageData;
  link.download = `dreambeesart-${avatar.id.slice(0, 6)}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Downloads multiple avatars with a delay between each
 */
export function downloadAvatars(avatars: Avatar[], delayMs: number = DELAYS.BATCH_DOWNLOAD_MS): void {
  avatars.forEach((avatar, index) => {
    setTimeout(() => {
      downloadAvatar(avatar);
    }, index * delayMs);
  });
}

/**
 * Creates a new avatar object
 */
export function createAvatar(
  imageData: string,
  prompt: string,
  parentId?: string
): Avatar {
  return {
    id: crypto.randomUUID(),
    imageData,
    prompt: prompt.trim(),
    createdAt: Date.now(),
    ...(parentId && { parentId }),
  };
}

