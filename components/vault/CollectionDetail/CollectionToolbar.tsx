'use client';

import React from 'react';
import { Button } from '@/components/ui/Button';
import { SearchBar, SortSelect, BulkActionsBar } from '@/components/vault';
import { COLLECTION_AVATAR_SORT_OPTIONS } from '@/lib/vault/constants';
import type { CollectionAvatarSortBy, SortOrder } from '@/hooks';
import type { BulkOperationState } from '@/hooks/use-bulk-operations';

interface CollectionToolbarProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  sortBy: CollectionAvatarSortBy;
  onSortByChange: (sortBy: CollectionAvatarSortBy) => void;
  sortOrder: SortOrder;
  onSortOrderChange: (order: SortOrder) => void;
  totalAvatars: number;
  selectedCount: number;
  isMultiSelect: boolean;
  onToggleMultiSelect: () => void;
  bulkState: BulkOperationState;
  onRemoveFromCollection: () => void;
}

/**
 * Collection toolbar component with search, sort, and bulk actions
 */
const CollectionToolbarComponent: React.FC<CollectionToolbarProps> = ({
  searchQuery,
  onSearchChange,
  sortBy,
  onSortByChange,
  sortOrder,
  onSortOrderChange,
  totalAvatars,
  selectedCount,
  isMultiSelect,
  onToggleMultiSelect,
  bulkState,
  onRemoveFromCollection,
}) => {
  return (
    <>
      {/* Search and Sort Bar */}
      <div className="mb-4 p-4 bg-surface-50 border border-white/[0.06] rounded-xl">
        <div className="flex items-center gap-3 flex-wrap">
          <SearchBar
            value={searchQuery}
            onChange={onSearchChange}
            placeholder="Search avatars..."
          />
          <SortSelect
            value={sortBy}
            onChange={onSortByChange}
            options={COLLECTION_AVATAR_SORT_OPTIONS}
            sortOrder={sortOrder}
            onSortOrderChange={onSortOrderChange}
          />
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex items-center justify-between mb-6 p-4 bg-surface-50 border border-white/[0.06] rounded-xl">
        <div className="flex items-center gap-3">
          <h2 className="text-lg font-semibold text-white">
            Avatars in Collection
            {totalAvatars > 0 && (
              <span className="text-sm text-slate-400 ml-2">
                ({totalAvatars} total)
              </span>
            )}
          </h2>
          {selectedCount > 0 && (
            <span className="text-sm text-slate-400">
              {selectedCount} selected
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Button
            onClick={onToggleMultiSelect}
            variant={isMultiSelect ? 'primary' : 'secondary'}
            size="sm"
          >
            {isMultiSelect ? 'Done' : 'Select'}
          </Button>
          <BulkActionsBar
            selectedCount={selectedCount}
            bulkState={bulkState}
            onRemoveFromCollection={onRemoveFromCollection}
            showRemoveAction={true}
          />
        </div>
      </div>
    </>
  );
};

export const CollectionToolbar = React.memo(CollectionToolbarComponent);

