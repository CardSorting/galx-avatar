'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import type { DBAvatar } from '@/types/database';

interface DraggableAvatarProps {
  avatar: DBAvatar;
  index: number;
  isSelected: boolean;
  isMultiSelect: boolean;
  onToggleSelect: (id: string) => void;
  onDragStart: (e: React.DragEvent, avatarId: string, index: number) => void;
  onDragOver: (e: React.DragEvent) => void;
  onDrop: (e: React.DragEvent, targetIndex: number) => void;
  onDragEnd: () => void;
  isDragging: boolean;
  dragOverIndex: number | null;
  showReorderButtons?: boolean;
  onReorder?: (avatarId: string, direction: 'up' | 'down') => void;
  canMoveUp?: boolean;
  canMoveDown?: boolean;
}

export const DraggableAvatar: React.FC<DraggableAvatarProps> = ({
  avatar,
  index,
  isSelected,
  isMultiSelect,
  onToggleSelect,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
  isDragging,
  dragOverIndex,
  showReorderButtons = false,
  onReorder,
  canMoveUp = true,
  canMoveDown = true,
}) => {
  const [isHovered, setIsHovered] = useState(false);
  const isDragOver = dragOverIndex === index;

  return (
    <motion.div
      draggable={!isMultiSelect}
      onDragStart={(e) => onDragStart(e as unknown as React.DragEvent, avatar.id, index)}
      onDragOver={(e) => {
        e.preventDefault();
        onDragOver(e as unknown as React.DragEvent);
      }}
      onDrop={(e) => {
        e.preventDefault();
        onDrop(e as unknown as React.DragEvent, index);
      }}
      onDragEnd={onDragEnd}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      initial={{ opacity: 0, y: 20 }}
      animate={{ 
        opacity: isDragging ? 0.5 : 1,
        y: 0,
        scale: isDragOver ? 1.05 : 1,
      }}
      transition={{ delay: index * 0.03 }}
      className={`
        relative group cursor-move
        ${isDragOver ? 'z-50' : ''}
        ${isDragging ? 'opacity-50' : ''}
      `}
    >
      <div
        onClick={() => onToggleSelect(avatar.id)}
        className={`
          relative aspect-square rounded-xl overflow-hidden bg-surface-100
          border transition-all duration-300
          ${isSelected
            ? 'border-accent ring-2 ring-accent/30'
            : 'border-white/[0.06] hover:border-white/[0.12]'
          }
          ${isDragOver ? 'border-accent ring-4 ring-accent/50' : ''}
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

        {/* Drag handle indicator */}
        {!isMultiSelect && (
          <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity z-10">
            <div className="p-1.5 bg-black/70 rounded backdrop-blur-sm">
              <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8h16M4 16h16" />
              </svg>
            </div>
          </div>
        )}

        {/* Reorder buttons (only in custom order mode) */}
        {showReorderButtons && !isMultiSelect && isHovered && (
          <div className="absolute top-3 right-3 flex flex-col gap-1 z-10">
            <button
              onClick={(e) => {
                e.stopPropagation();
                onReorder?.(avatar.id, 'up');
              }}
              disabled={!canMoveUp}
              className="p-1 bg-black/70 hover:bg-black/90 rounded text-white disabled:opacity-30 disabled:cursor-not-allowed"
              title="Move up"
            >
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
              </svg>
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onReorder?.(avatar.id, 'down');
              }}
              disabled={!canMoveDown}
              className="p-1 bg-black/70 hover:bg-black/90 rounded text-white disabled:opacity-30 disabled:cursor-not-allowed"
              title="Move down"
            >
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>
          </div>
        )}

        {/* Hover overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
          <div className="absolute bottom-3 inset-x-3">
            <p className="text-xs text-white line-clamp-2">{avatar.prompt}</p>
          </div>
        </div>

        {/* Drag over indicator */}
        {isDragOver && (
          <div className="absolute inset-0 border-2 border-dashed border-accent bg-accent/10 flex items-center justify-center">
            <div className="text-accent font-semibold text-sm">Drop here</div>
          </div>
        )}
      </div>
    </motion.div>
  );
};

