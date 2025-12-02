'use client';

import React, { useMemo, useCallback } from 'react';
import Image from 'next/image';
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
 * Memoized avatar card component to prevent unnecessary re-renders
 */
const AvatarCard = React.memo<{
  avatar: DBAvatar;
  index: number;
  isSelected: boolean;
  isMultiSelect: boolean;
  showPrivacyBadge: boolean;
  showLikesCount: boolean;
  onClick: () => void;
}>(({ avatar, index, isSelected, isMultiSelect, showPrivacyBadge, showLikesCount, onClick }) => {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ 
        delay: Math.min(index * 0.02, 0.3), // Cap delay at 0.3s for better perceived performance
        duration: 0.2,
        ease: 'easeOut',
      }}
      onClick={onClick}
      className={`
        relative aspect-square rounded-xl overflow-hidden bg-surface-100
        border cursor-pointer group transition-all duration-200
        ${isSelected
          ? 'border-accent ring-2 ring-accent/30'
          : 'border-white/[0.06] hover:border-white/[0.12]'
        }
      `}
      style={{ willChange: 'transform, opacity' }}
    >
      <Image
        src={avatar.image_url}
        alt={avatar.prompt || 'Avatar'}
        fill
        sizes="(max-width: 768px) 50vw, (max-width: 1024px) 33vw, (max-width: 1280px) 25vw, 20vw"
        className="object-cover"
        loading="lazy"
        placeholder="blur"
        blurDataURL="data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAAIAAoDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAhEAACAQMDBQAAAAAAAAAAAAABAgMABAUGIWGRkqGx0f/EABUBAQEAAAAAAAAAAAAAAAAAAAMF/8QAGhEAAgIDAAAAAAAAAAAAAAAAAAECEgMRkf/aAAwDAQACEQADAD8AltJagyeH0AthI5xdrLcNM91BF5pX2HaH9bcfaSXWGaRmknyJckliyjqTzSlT54b6bk+h0R//2Q=="
      />

      {/* Selection checkbox */}
      {isMultiSelect && (
        <div className={`
          absolute top-3 left-3 w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-all z-10
          ${isSelected
            ? 'bg-accent border-accent'
            : 'bg-black/50 border-white/50'
          }
        `}>
          {isSelected && (
            <svg className="w-4 h-4 text-surface-DEFAULT" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          )}
        </div>
      )}

      {/* Privacy badge */}
      {showPrivacyBadge && (
        <div className="absolute top-3 right-3 z-10">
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
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200">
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
}, (prevProps, nextProps) => {
  // Custom comparison function for better memoization
  return (
    prevProps.avatar.id === nextProps.avatar.id &&
    prevProps.avatar.image_url === nextProps.avatar.image_url &&
    prevProps.isSelected === nextProps.isSelected &&
    prevProps.index === nextProps.index
  );
});

AvatarCard.displayName = 'AvatarCard';

/**
 * Reusable avatar grid component with selection support
 * Optimized with memoization and Next.js Image
 */
export const AvatarGrid: React.FC<AvatarGridProps> = React.memo(({
  avatars,
  selectedIds = [],
  isMultiSelect = false,
  onAvatarClick,
  onToggleSelect,
  showPrivacyBadge = true,
  showLikesCount = true,
  className = '',
}) => {
  // Memoize selected IDs set for O(1) lookup
  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  const isSelected = useCallback((id: string) => selectedSet.has(id), [selectedSet]);

  // Memoize click handlers per avatar to prevent re-renders
  const clickHandlers = useMemo(() => {
    const handlers = new Map<string, () => void>();
    avatars.forEach((avatar) => {
      handlers.set(avatar.id, () => {
        if (isMultiSelect && onToggleSelect) {
          onToggleSelect(avatar.id);
        } else {
          onAvatarClick?.(avatar);
        }
      });
    });
    return handlers;
  }, [avatars, isMultiSelect, onToggleSelect, onAvatarClick]);

  return (
    <div className={`grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 ${className}`}>
      {avatars.map((avatar, i) => {
        const clickHandler = clickHandlers.get(avatar.id);
        return (
          <AvatarCard
            key={avatar.id}
            avatar={avatar}
            index={i}
            isSelected={isSelected(avatar.id)}
            isMultiSelect={isMultiSelect}
            showPrivacyBadge={showPrivacyBadge}
            showLikesCount={showLikesCount}
            onClick={clickHandler || (() => {})}
          />
        );
      })}
    </div>
  );
}, (prevProps, nextProps) => {
  // Memoize grid component - only re-render if props actually change
  if (prevProps.avatars.length !== nextProps.avatars.length) return false;
  if (prevProps.selectedIds?.length !== nextProps.selectedIds?.length) return false;
  if (prevProps.className !== nextProps.className) return false;
  
  // Check if any avatar IDs changed
  const prevIds = prevProps.avatars.map(a => a.id).join(',');
  const nextIds = nextProps.avatars.map(a => a.id).join(',');
  if (prevIds !== nextIds) return false;
  
  // Check if selection changed
  const prevSelected = prevProps.selectedIds?.join(',') || '';
  const nextSelected = nextProps.selectedIds?.join(',') || '';
  if (prevSelected !== nextSelected) return false;
  
  return true; // Props are equal, skip re-render
});

AvatarGrid.displayName = 'AvatarGrid';

