'use client';

import React, { useMemo, useCallback } from 'react';
import type { Avatar } from '@/types/avatar';
import { AvatarCard } from './AvatarCard';

interface GalleryGridProps {
  avatars: Avatar[];
  selectedIds: string[];
  isMultiSelectMode: boolean;
  onToggleSelect: (id: string) => void;
}

export const GalleryGrid: React.FC<GalleryGridProps> = React.memo(({ 
  avatars, 
  selectedIds, 
  isMultiSelectMode, 
  onToggleSelect 
}) => {
  // Memoize selected IDs set for O(1) lookup
  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  
  const isSelected = useCallback((id: string) => selectedSet.has(id), [selectedSet]);
  
  const handleToggle = useCallback((id: string) => {
    onToggleSelect(id);
  }, [onToggleSelect]);

  if (avatars.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center border-2 border-dashed border-slate-800 rounded-3xl bg-slate-900/50">
        <div className="w-16 h-16 bg-slate-800 rounded-2xl flex items-center justify-center mb-4 shadow-xl">
            <span className="text-3xl grayscale opacity-40">🖼️</span>
        </div>
        <h3 className="text-lg font-bold text-slate-300 mb-2">Collection Empty</h3>
        <p className="text-slate-500 text-sm max-w-xs mx-auto">Generate content to build your library.</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 sm:gap-5">
      {avatars.map((avatar) => (
        <AvatarCard
          key={avatar.id}
          avatar={avatar}
          isSelected={isSelected(avatar.id)}
          isMultiSelectMode={isMultiSelectMode}
          onClick={() => handleToggle(avatar.id)}
        />
      ))}
    </div>
  );
}, (prevProps, nextProps) => {
  // Custom comparison for better memoization
  if (prevProps.avatars.length !== nextProps.avatars.length) return false;
  if (prevProps.selectedIds.length !== nextProps.selectedIds.length) return false;
  
  const prevIds = prevProps.avatars.map(a => a.id).join(',');
  const nextIds = nextProps.avatars.map(a => a.id).join(',');
  if (prevIds !== nextIds) return false;
  
  const prevSelected = prevProps.selectedIds.join(',');
  const nextSelected = nextProps.selectedIds.join(',');
  if (prevSelected !== nextSelected) return false;
  
  return true;
});

GalleryGrid.displayName = 'GalleryGrid';

