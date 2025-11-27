'use client';

import React from 'react';
import Link from 'next/link';

interface UserAvatarProps {
  src?: string | null;
  username?: string;
  displayName?: string | null;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  showStatus?: boolean;
  isOnline?: boolean;
  isPro?: boolean;
  href?: string;
  className?: string;
}

const sizeClasses = {
  xs: 'w-6 h-6 text-[10px]',
  sm: 'w-8 h-8 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-12 h-12 text-base',
  xl: 'w-16 h-16 text-lg',
};

const statusSizes = {
  xs: 'w-1.5 h-1.5 border',
  sm: 'w-2 h-2 border',
  md: 'w-2.5 h-2.5 border-2',
  lg: 'w-3 h-3 border-2',
  xl: 'w-4 h-4 border-2',
};

export const UserAvatar: React.FC<UserAvatarProps> = ({
  src,
  username,
  displayName,
  size = 'md',
  showStatus = false,
  isOnline = false,
  isPro = false,
  href,
  className = '',
}) => {
  const initials = displayName
    ? displayName
        .split(' ')
        .map((n) => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2)
    : username?.slice(0, 2).toUpperCase() || '??';

  const gradientColors = [
    'from-cyan-400 to-blue-500',
    'from-purple-400 to-pink-500',
    'from-amber-400 to-orange-500',
    'from-green-400 to-emerald-500',
    'from-rose-400 to-red-500',
  ];

  // Consistent gradient based on username
  const gradientIndex = username
    ? username.charCodeAt(0) % gradientColors.length
    : 0;

  const avatarContent = (
    <div className={`relative inline-flex ${className}`}>
      {/* Main avatar */}
      <div
        className={`
          ${sizeClasses[size]}
          rounded-full overflow-hidden flex-shrink-0
          flex items-center justify-center font-semibold
          ${src ? '' : `bg-gradient-to-br ${gradientColors[gradientIndex]}`}
          ${isPro ? 'ring-2 ring-amber-400 ring-offset-2 ring-offset-surface' : ''}
          transition-transform hover:scale-105
        `}
      >
        {src ? (
          <img
            src={src}
            alt={displayName || username || 'User'}
            className="w-full h-full object-cover"
          />
        ) : (
          <span className="text-white drop-shadow-sm">{initials}</span>
        )}
      </div>

      {/* Online status indicator */}
      {showStatus && (
        <span
          className={`
            absolute bottom-0 right-0 rounded-full
            ${statusSizes[size]}
            ${isOnline ? 'bg-green-400' : 'bg-slate-500'}
            border-surface
          `}
        />
      )}

      {/* Pro badge */}
      {isPro && size !== 'xs' && size !== 'sm' && (
        <span
          className={`
            absolute -bottom-1 -right-1 
            bg-gradient-to-r from-amber-400 to-orange-500
            text-[8px] font-bold text-surface-DEFAULT
            px-1 rounded
          `}
        >
          PRO
        </span>
      )}
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="inline-flex">
        {avatarContent}
      </Link>
    );
  }

  return avatarContent;
};

