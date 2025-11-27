'use client';

import React from 'react';
import { motion } from 'framer-motion';

interface UsageBarProps {
  used: number;
  limit: number; // -1 for unlimited
  label?: string;
  showUpgrade?: boolean;
  onUpgrade?: () => void;
  variant?: 'default' | 'compact';
}

export const UsageBar: React.FC<UsageBarProps> = ({
  used,
  limit,
  label = 'Generations',
  showUpgrade = true,
  onUpgrade,
  variant = 'default',
}) => {
  const isUnlimited = limit === -1;
  const percentage = isUnlimited ? 0 : Math.min(100, (used / limit) * 100);
  const isNearLimit = percentage >= 80;
  const isAtLimit = percentage >= 100;

  const getProgressColor = () => {
    if (isAtLimit) return 'from-red-500 to-red-400';
    if (isNearLimit) return 'from-amber-500 to-orange-400';
    return 'from-accent to-accent-400';
  };

  if (variant === 'compact') {
    return (
      <div className="flex items-center gap-3">
        <div className="flex-1">
          <div className="h-1.5 bg-surface-200 rounded-full overflow-hidden">
            {!isUnlimited && (
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${percentage}%` }}
                transition={{ duration: 0.5, ease: 'easeOut' }}
                className={`h-full bg-gradient-to-r ${getProgressColor()}`}
              />
            )}
          </div>
        </div>
        <span className="text-xs text-slate-400 tabular-nums whitespace-nowrap">
          {isUnlimited ? (
            <span className="text-accent">∞</span>
          ) : (
            <>{used}/{limit}</>
          )}
        </span>
      </div>
    );
  }

  return (
    <div className="bg-surface-100 border border-white/10 rounded-xl p-4">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm font-medium text-slate-300">{label}</span>
        <span className="text-sm tabular-nums">
          {isUnlimited ? (
            <span className="text-accent font-medium">Unlimited</span>
          ) : (
            <>
              <span className={isNearLimit ? 'text-amber-400' : 'text-white'}>
                {used}
              </span>
              <span className="text-slate-500"> / {limit}</span>
            </>
          )}
        </span>
      </div>

      {/* Progress bar */}
      <div className="h-2 bg-surface-300 rounded-full overflow-hidden">
        {!isUnlimited && (
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${percentage}%` }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
            className={`h-full bg-gradient-to-r ${getProgressColor()} rounded-full`}
          />
        )}
        {isUnlimited && (
          <div className="h-full bg-gradient-to-r from-accent/30 to-accent/10 rounded-full" />
        )}
      </div>

      {/* Warning/upgrade prompt */}
      {!isUnlimited && isNearLimit && showUpgrade && (
        <div className="mt-3 flex items-center justify-between">
          <span className="text-xs text-amber-400">
            {isAtLimit 
              ? "You've reached your limit" 
              : `${limit - used} remaining this month`
            }
          </span>
          {onUpgrade && (
            <button
              onClick={onUpgrade}
              className="text-xs font-medium text-accent hover:text-accent-400 transition-colors"
            >
              Upgrade →
            </button>
          )}
        </div>
      )}
    </div>
  );
};

