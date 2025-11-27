'use client';

import React from 'react';
import { motion } from 'framer-motion';
import type { DBAvatar } from '@/types/database';

interface AvatarGridProps {
  avatars: DBAvatar[];
  selectedIds?: string[];
  isMultiSelect?: boolean;
  onAvatarClick?: (avatar: DBAvatar) => void;
  onToggleSelect?: (id: string) => void;
  showPrivacyBadge?: boolean;
  showLikesCount?: boolean;
  className?: string;
}

/**
 * Reusable avatar grid component with selection support
 */
export const AvatarGrid: React.FC<AvatarGridProps> = ({
  avatars,
  selectedIds = [],
  isMultiSelect = false,
  onAvatarClick,
  onToggleSelect,
  showPrivacyBadge = true,
  showLikesCount = true,
  className = '',
}) => {
  const handleClick = (avatar: DBAvatar) => {
    if (isMultiSelect && onToggleSelect) {
      onToggleSelect(avatar.id);
    } else {
      onAvatarClick?.(avatar);
    }
  };

  const isSelected = (id: string) => selectedIds.includes(id);

  return (
    <div className={`grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 ${className}`}>
      {avatars.map((avatar, i) => {
        const selected = isSelected(avatar.id);

        return (
          <motion.div
            key={avatar.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.03 }}
            onClick={() => handleClick(avatar)}
            className={`
              relative aspect-square rounded-xl overflow-hidden bg-surface-100
              border cursor-pointer group transition-all duration-300
              ${selected
                ? 'border-accent ring-2 ring-accent/30'
                : 'border-white/[0.06] hover:border-white/[0.12]'
              }
            `}
          >
            <img
              src={avatar.image_url}
              alt={avatar.prompt}
              className="w-full h-full object-cover"
              loading="lazy"
            />

            {/* Selection checkbox */}
            {isMultiSelect && (
              <div className={`
                absolute top-3 left-3 w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-all
                ${selected
                  ? 'bg-accent border-accent'
                  : 'bg-black/50 border-white/50'
                }
              `}>
                {selected && (
                  <svg className="w-4 h-4 text-surface-DEFAULT" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                )}
              </div>
            )}

            {/* Privacy badge */}
            {showPrivacyBadge && (
              <div className="absolute top-3 right-3">
                <span className={`
                  px-2 py-0.5 rounded text-[10px] font-medium backdrop-blur-sm
                  ${avatar.is_public
                    ? 'bg-green-500/20 text-green-400 border border-green-500/30'
                    : 'bg-slate-500/20 text-slate-400 border border-slate-500/30'
                  }
                `}>
                  {avatar.is_public ? 'Public' : 'Private'}
                </span>
              </div>
            )}

            {/* Hover overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
              <div className="absolute bottom-3 inset-x-3">
                <p className="text-xs text-white line-clamp-2">{avatar.prompt}</p>
                {showLikesCount && (
                  <div className="flex items-center gap-2 mt-2 text-xs text-slate-400">
                    <span className="flex items-center gap-1">
                      <svg className="w-3 h-3" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M11.645 20.91l-.007-.003-.022-.012a15.247 15.247 0 01-.383-.218 25.18 25.18 0 01-4.244-3.17C4.688 15.36 2.25 12.174 2.25 8.25 2.25 5.322 4.714 3 7.688 3A5.5 5.5 0 0112 5.052 5.5 5.5 0 0116.313 3c2.973 0 5.437 2.322 5.437 5.25 0 3.925-2.438 7.111-4.739 9.256a25.175 25.175 0 01-4.244 3.17 15.247 15.247 0 01-.383.219l-.022.012-.007.004-.003.001a.752.752 0 01-.704 0l-.003-.001z" />
                      </svg>
                      {avatar.likes_count}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
};

