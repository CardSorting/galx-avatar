'use client';

import React from 'react';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { LikeButton } from '@/components/ui/LikeButton';
import type { AvatarWithCreator } from '@/types/database';

interface AvatarDetailModalProps {
  avatar: AvatarWithCreator;
  isLiked: boolean;
  onLikeToggle: () => void;
  onClose: () => void;
}

export function AvatarDetailModal({
  avatar,
  isLiked,
  onLikeToggle,
  onClose,
}: AvatarDetailModalProps) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        onClick={e => e.stopPropagation()}
        className="relative max-w-4xl w-full max-h-[90vh] bg-surface-50 border border-white/10 rounded-2xl overflow-hidden flex flex-col md:flex-row"
      >
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-10 p-2 bg-black/50 hover:bg-black/70 rounded-full text-white transition-colors"
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        {/* Image */}
        <div className="flex-1 bg-surface-100 relative min-h-[400px]">
          <Image
            src={avatar.image_url}
            alt={avatar.prompt}
            fill
            sizes="(max-width: 768px) 100vw, 50vw"
            className="object-contain"
            priority
          />
        </div>

        {/* Details */}
        <div className="w-full md:w-80 p-6 flex flex-col">
          {/* Creator */}
          <a
            href={`/profile/${avatar.creator?.username}`}
            className="flex items-center gap-3 mb-6 hover:opacity-80 transition-opacity"
          >
            <UserAvatar
              src={avatar.creator?.avatar_url}
              username={avatar.creator?.username}
              size="md"
            />
            <div>
              <p className="font-medium text-white">
                {avatar.creator?.display_name || avatar.creator?.username}
              </p>
              <p className="text-sm text-slate-400">@{avatar.creator?.username}</p>
            </div>
          </a>

          {/* Prompt */}
          <div className="flex-1 mb-6">
            <h4 className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-2">
              Prompt
            </h4>
            <p className="text-sm text-slate-300 leading-relaxed">
              {avatar.prompt}
            </p>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-3 pt-4 border-t border-white/10">
            <LikeButton
              isLiked={isLiked}
              count={avatar.likes_count}
              onToggle={onLikeToggle}
              size="lg"
            />
            
            <button className="flex-1 py-2.5 bg-surface-100 border border-white/10 rounded-xl text-sm font-medium text-slate-300 hover:bg-surface-200 transition-colors">
              Share
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

