'use client';

import React from 'react';
import type { DBAvatar } from '@/types/database';

interface CollectionThumbnailProps {
  avatars: DBAvatar[];
  className?: string;
}

export const CollectionThumbnail: React.FC<CollectionThumbnailProps> = ({ 
  avatars, 
  className = '' 
}) => {
  // Take first 4 avatars for thumbnail grid
  const thumbnailAvatars = avatars.slice(0, 4);
  
  if (thumbnailAvatars.length === 0) {
    return (
      <div className={`aspect-video bg-gradient-to-br from-surface-100 to-surface-200 relative overflow-hidden flex items-center justify-center ${className}`}>
        <span className="text-6xl opacity-20">🗂️</span>
      </div>
    );
  }

  if (thumbnailAvatars.length === 1) {
    return (
      <div className={`aspect-video relative overflow-hidden ${className}`}>
        <img
          src={thumbnailAvatars[0].image_url}
          alt={thumbnailAvatars[0].prompt}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  // 2x2 grid for 2-4 avatars
  return (
    <div className={`aspect-video relative overflow-hidden grid grid-cols-2 ${className}`}>
      {thumbnailAvatars.map((avatar, index) => (
        <div key={avatar.id} className="relative overflow-hidden">
          <img
            src={avatar.image_url}
            alt={avatar.prompt}
            className="w-full h-full object-cover"
          />
          {index === 3 && thumbnailAvatars.length === 4 && avatars.length > 4 && (
            <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
              <span className="text-white text-xs font-semibold">+{avatars.length - 4}</span>
            </div>
          )}
        </div>
      ))}
      {/* Fill empty slots if less than 4 avatars */}
      {thumbnailAvatars.length < 4 && (
        <>
          {[...Array(4 - thumbnailAvatars.length)].map((_, i) => (
            <div key={`empty-${i}`} className="bg-surface-200" />
          ))}
        </>
      )}
    </div>
  );
};

