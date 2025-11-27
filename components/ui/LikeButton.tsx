'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface LikeButtonProps {
  isLiked: boolean;
  count: number;
  onToggle: () => Promise<void> | void;
  size?: 'sm' | 'md' | 'lg';
  showCount?: boolean;
  disabled?: boolean;
}

export const LikeButton: React.FC<LikeButtonProps> = ({
  isLiked,
  count,
  onToggle,
  size = 'md',
  showCount = true,
  disabled = false,
}) => {
  const [isAnimating, setIsAnimating] = useState(false);
  const [optimisticLiked, setOptimisticLiked] = useState(isLiked);
  const [optimisticCount, setOptimisticCount] = useState(count);

  // Sync with props when they change
  React.useEffect(() => {
    setOptimisticLiked(isLiked);
    setOptimisticCount(count);
  }, [isLiked, count]);

  const handleClick = async () => {
    if (disabled || isAnimating) return;

    // Optimistic update
    setIsAnimating(true);
    setOptimisticLiked(!optimisticLiked);
    setOptimisticCount(optimisticLiked ? optimisticCount - 1 : optimisticCount + 1);

    try {
      await onToggle();
    } catch {
      // Revert on error
      setOptimisticLiked(optimisticLiked);
      setOptimisticCount(optimisticCount);
    } finally {
      setTimeout(() => setIsAnimating(false), 300);
    }
  };

  const sizes = {
    sm: { icon: 'w-4 h-4', button: 'p-1.5 gap-1 text-xs' },
    md: { icon: 'w-5 h-5', button: 'p-2 gap-1.5 text-sm' },
    lg: { icon: 'w-6 h-6', button: 'p-2.5 gap-2 text-base' },
  };

  return (
    <motion.button
      onClick={handleClick}
      disabled={disabled}
      whileTap={{ scale: 0.9 }}
      className={`
        inline-flex items-center rounded-full
        ${sizes[size].button}
        ${optimisticLiked
          ? 'bg-red-500/10 text-red-400'
          : 'bg-white/5 text-slate-400 hover:bg-white/10 hover:text-white'
        }
        transition-colors duration-200
        disabled:opacity-50 disabled:cursor-not-allowed
      `}
    >
      <div className="relative">
        {/* Heart icon */}
        <motion.svg
          className={sizes[size].icon}
          viewBox="0 0 24 24"
          fill={optimisticLiked ? 'currentColor' : 'none'}
          stroke="currentColor"
          strokeWidth={2}
          animate={isAnimating && optimisticLiked ? { scale: [1, 1.3, 1] } : {}}
          transition={{ duration: 0.3 }}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z"
          />
        </motion.svg>

        {/* Burst effect */}
        <AnimatePresence>
          {isAnimating && optimisticLiked && (
            <motion.div
              initial={{ scale: 0, opacity: 1 }}
              animate={{ scale: 2, opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.4 }}
              className="absolute inset-0 rounded-full bg-red-400"
            />
          )}
        </AnimatePresence>
      </div>

      {/* Count */}
      {showCount && (
        <AnimatePresence mode="wait">
          <motion.span
            key={optimisticCount}
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="font-medium tabular-nums"
          >
            {optimisticCount > 0 ? formatCount(optimisticCount) : ''}
          </motion.span>
        </AnimatePresence>
      )}
    </motion.button>
  );
};

function formatCount(num: number): string {
  if (num >= 1000000) {
    return (num / 1000000).toFixed(1).replace(/\.0$/, '') + 'M';
  }
  if (num >= 1000) {
    return (num / 1000).toFixed(1).replace(/\.0$/, '') + 'K';
  }
  return num.toString();
}

