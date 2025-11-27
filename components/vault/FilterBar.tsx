'use client';

import React from 'react';

export type FilterType = 'all' | 'public' | 'private';

interface FilterBarProps {
  value: FilterType;
  onChange: (filter: FilterType) => void;
  className?: string;
}

const FILTER_OPTIONS: { value: FilterType; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'public', label: 'Public' },
  { value: 'private', label: 'Private' },
];

/**
 * Reusable filter bar component for privacy filters
 */
export const FilterBar: React.FC<FilterBarProps> = ({
  value,
  onChange,
  className = '',
}) => {
  return (
    <div className={`flex items-center gap-1 border-l border-white/10 pl-3 ${className}`}>
      {FILTER_OPTIONS.map((option) => (
        <button
          key={option.value}
          onClick={() => onChange(option.value)}
          className={`
            px-3 py-1.5 rounded-lg text-sm font-medium transition-colors
            ${value === option.value
              ? 'bg-accent text-surface-DEFAULT'
              : 'text-slate-400 hover:text-white hover:bg-white/5'
            }
          `}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
};

