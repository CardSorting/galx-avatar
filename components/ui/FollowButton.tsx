'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';

interface FollowButtonProps {
  isFollowing: boolean;
  isFollowedBy?: boolean; // For "follows you" indicator
  onToggle: () => Promise<void> | void;
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  className?: string;
}

export const FollowButton: React.FC<FollowButtonProps> = ({
  isFollowing,
  isFollowedBy = false,
  onToggle,
  size = 'md',
  disabled = false,
  className = '',
}) => {
  const [isLoading, setIsLoading] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [optimisticFollowing, setOptimisticFollowing] = useState(isFollowing);

  React.useEffect(() => {
    setOptimisticFollowing(isFollowing);
  }, [isFollowing]);

  const handleClick = async () => {
    if (disabled || isLoading) return;

    setIsLoading(true);
    setOptimisticFollowing(!optimisticFollowing);

    try {
      await onToggle();
    } catch {
      setOptimisticFollowing(optimisticFollowing);
    } finally {
      setIsLoading(false);
    }
  };

  const sizes = {
    sm: 'px-3 py-1 text-xs',
    md: 'px-4 py-1.5 text-sm',
    lg: 'px-5 py-2 text-base',
  };

  const isMutual = optimisticFollowing && isFollowedBy;

  const getButtonText = () => {
    if (isLoading) return 'Loading...';
    if (!optimisticFollowing) {
      return isFollowedBy ? 'Follow Back' : 'Follow';
    }
    if (isHovered) return 'Unfollow';
    return isMutual ? 'Mutuals' : 'Following';
  };

  const getButtonStyle = () => {
    if (!optimisticFollowing) {
      return 'bg-accent text-surface-DEFAULT hover:bg-accent-400';
    }
    if (isHovered) {
      return 'bg-red-500/10 text-red-400 border-red-500/30';
    }
    return 'bg-surface-100 text-white border-white/10 hover:border-white/20';
  };

  return (
    <motion.button
      onClick={handleClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      disabled={disabled || isLoading}
      whileTap={{ scale: 0.95 }}
      className={`
        ${sizes[size]}
        font-medium rounded-full border
        ${getButtonStyle()}
        transition-all duration-200
        disabled:opacity-50 disabled:cursor-not-allowed
        ${className}
      `}
    >
      <span className="flex items-center gap-1.5">
        {isLoading && (
          <svg className="animate-spin h-3.5 w-3.5" viewBox="0 0 24 24">
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
              fill="none"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            />
          </svg>
        )}
        
        {!isLoading && isMutual && !isHovered && (
          <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
          </svg>
        )}
        
        {!isLoading && optimisticFollowing && isHovered && (
          <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M22 10.5h-6m-2.25-4.125a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zM4 19.235v-.11a6.375 6.375 0 0112.75 0v.109A12.318 12.318 0 0110.374 21c-2.331 0-4.512-.645-6.374-1.766z" />
          </svg>
        )}

        {!isLoading && !optimisticFollowing && (
          <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 7.5v3m0 0v3m0-3h3m-3 0h-3m-2.25-4.125a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zM4 19.235v-.11a6.375 6.375 0 0112.75 0v.109A12.318 12.318 0 0110.374 21c-2.331 0-4.512-.645-6.374-1.766z" />
          </svg>
        )}
        
        <span>{getButtonText()}</span>
      </span>
    </motion.button>
  );
};

