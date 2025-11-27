'use client';

import { useState, useCallback } from 'react';

export type PrivacyFilter = 'all' | 'public' | 'private';

export type ViewMode = 'grid' | 'collections';

export interface CollectionSortOptions {
  sortBy: 'name' | 'created_at' | 'updated_at' | 'avatar_count' | 'order_index';
  sortOrder: 'asc' | 'desc';
}

export interface AvatarSortOptions {
  sortBy: 'added_at' | 'order_index' | 'created_at';
  sortOrder: 'asc' | 'desc';
}

export interface UseVaultFiltersReturn {
  // View mode
  viewMode: ViewMode;
  setViewMode: (mode: ViewMode) => void;
  
  // Privacy filter
  privacyFilter: PrivacyFilter;
  setPrivacyFilter: (filter: PrivacyFilter) => void;
  
  // Search
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  
  // Collection sorting
  collectionSort: CollectionSortOptions;
  setCollectionSort: (sort: Partial<CollectionSortOptions>) => void;
  
  // Avatar sorting
  avatarSort: AvatarSortOptions;
  setAvatarSort: (sort: Partial<AvatarSortOptions>) => void;
  
  // Reset all filters
  resetFilters: () => void;
}

/**
 * Custom hook for managing vault filters and sorting
 * Consolidates filter state management across vault pages
 */
export function useVaultFilters(initialViewMode: ViewMode = 'grid'): UseVaultFiltersReturn {
  const [viewMode, setViewMode] = useState<ViewMode>(initialViewMode);
  const [privacyFilter, setPrivacyFilter] = useState<PrivacyFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  
  const [collectionSort, setCollectionSortState] = useState<CollectionSortOptions>({
    sortBy: 'order_index',
    sortOrder: 'asc',
  });
  
  const [avatarSort, setAvatarSortState] = useState<AvatarSortOptions>({
    sortBy: 'order_index',
    sortOrder: 'asc',
  });

  const setCollectionSort = useCallback((sort: Partial<CollectionSortOptions>) => {
    setCollectionSortState((prev) => ({ ...prev, ...sort }));
  }, []);

  const setAvatarSort = useCallback((sort: Partial<AvatarSortOptions>) => {
    setAvatarSortState((prev) => ({ ...prev, ...sort }));
  }, []);

  const resetFilters = useCallback(() => {
    setPrivacyFilter('all');
    setSearchQuery('');
    setCollectionSortState({ sortBy: 'order_index', sortOrder: 'asc' });
    setAvatarSortState({ sortBy: 'order_index', sortOrder: 'asc' });
  }, []);

  return {
    viewMode,
    setViewMode,
    privacyFilter,
    setPrivacyFilter,
    searchQuery,
    setSearchQuery,
    collectionSort,
    setCollectionSort,
    avatarSort,
    setAvatarSort,
    resetFilters,
  };
}

