'use client';

import React from 'react';
import { Button } from '@/components/ui/Button';
import { SearchBar, FilterBar, SortSelect } from '@/components/vault';
import { COLLECTION_SORT_OPTIONS } from '@/lib/vault/constants';
import type { ViewMode, PrivacyFilter, CollectionSortOptions, AvatarSortOptions } from '@/hooks/use-vault-filters';

interface VaultToolbarProps {
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  
  // Search
  searchQuery?: string;
  onSearchChange?: (query: string) => void;
  searchPlaceholder?: string;
  
  // Filters
  privacyFilter?: PrivacyFilter;
  onPrivacyFilterChange?: (filter: PrivacyFilter) => void;
  
  // Collection sorting (for collections view)
  collectionSort?: CollectionSortOptions;
  onCollectionSortChange?: (sort: Partial<CollectionSortOptions>) => void;
  showCollectionFilters?: boolean;
  
  // Avatar sorting (for grid view)
  avatarSort?: AvatarSortOptions;
  onAvatarSortChange?: (sort: Partial<AvatarSortOptions>) => void;
  
  // Actions
  selectedCount?: number;
  isMultiSelect?: boolean;
  onToggleMultiSelect?: () => void;
  onCreateCollection?: () => void;
  onCreateNew?: () => void;
  
  // Bulk actions slot
  bulkActions?: React.ReactNode;
}

/**
 * Unified toolbar component for vault pages
 * Consolidates toolbar functionality across vault views
 */
export const VaultToolbar: React.FC<VaultToolbarProps> = ({
  viewMode,
  onViewModeChange,
  searchQuery = '',
  onSearchChange,
  searchPlaceholder = 'Search...',
  privacyFilter,
  onPrivacyFilterChange,
  collectionSort,
  onCollectionSortChange,
  showCollectionFilters = false,
  avatarSort,
  onAvatarSortChange,
  selectedCount = 0,
  isMultiSelect = false,
  onToggleMultiSelect,
  onCreateCollection,
  onCreateNew,
  bulkActions,
}) => {
  return (
    <div className="flex flex-col gap-4 mb-6">
      {/* Search and filters row for collections view */}
      {viewMode === 'collections' && showCollectionFilters && (
        <div className="flex items-center gap-3 p-4 bg-surface-50 border border-white/[0.06] rounded-xl">
          {onSearchChange && (
            <SearchBar
              value={searchQuery}
              onChange={onSearchChange}
              placeholder={searchPlaceholder || 'Search collections...'}
            />
          )}
          {privacyFilter !== undefined && onPrivacyFilterChange && (
            <FilterBar value={privacyFilter} onChange={onPrivacyFilterChange} />
          )}
          {collectionSort && onCollectionSortChange && (
            <SortSelect
              value={collectionSort.sortBy}
              onChange={(sortBy) => onCollectionSortChange({ sortBy })}
              options={COLLECTION_SORT_OPTIONS}
              sortOrder={collectionSort.sortOrder}
              onSortOrderChange={(sortOrder) => onCollectionSortChange({ sortOrder })}
            />
          )}
        </div>
      )}

      {/* Main toolbar */}
      <div className="flex items-center justify-between p-4 bg-surface-50 border border-white/[0.06] rounded-xl">
        {/* View modes and filters */}
        <div className="flex items-center gap-3">
          {/* View toggles */}
          <div className="flex items-center bg-surface-100 rounded-lg p-1">
            <button
              onClick={() => onViewModeChange('grid')}
              className={`
                px-3 py-1.5 rounded-md text-sm font-medium transition-colors
                ${viewMode === 'grid'
                  ? 'bg-accent text-surface-DEFAULT'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
                }
              `}
            >
              Grid
            </button>
            <button
              onClick={() => onViewModeChange('collections')}
              className={`
                px-3 py-1.5 rounded-md text-sm font-medium transition-colors
                ${viewMode === 'collections'
                  ? 'bg-accent text-surface-DEFAULT'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
                }
              `}
            >
              Collections
            </button>
          </div>

          {/* Privacy filters for grid view */}
          {viewMode === 'grid' && privacyFilter !== undefined && onPrivacyFilterChange && (
            <FilterBar value={privacyFilter} onChange={onPrivacyFilterChange} />
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2">
          {/* Multi-select toggle for grid view */}
          {viewMode === 'grid' && onToggleMultiSelect && (
            <Button
              onClick={onToggleMultiSelect}
              variant={isMultiSelect ? 'primary' : 'secondary'}
              size="sm"
            >
              {isMultiSelect ? 'Done' : 'Select'}
            </Button>
          )}

          {/* Bulk actions slot */}
          {bulkActions}

          {/* Create collection button */}
          {onCreateCollection && (
            <Button onClick={onCreateCollection} variant="secondary" size="sm">
              + New Collection
            </Button>
          )}

          {/* Create new button */}
          {onCreateNew && (
            <Button
              onClick={onCreateNew}
              variant="primary"
              size="sm"
              leftIcon={
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                </svg>
              }
            >
              Create New
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

