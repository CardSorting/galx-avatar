'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import { DEFAULT_PAGE_SIZE, COLLECTION_AVATAR_SORT_OPTIONS } from '@/lib/vault/constants';

export type CollectionAvatarSortBy = 'added_at' | 'order_index' | 'created_at';
export type SortOrder = 'asc' | 'desc';

interface UseCollectionFiltersOptions {
  defaultSortBy?: CollectionAvatarSortBy;
  defaultSortOrder?: SortOrder;
  defaultPageSize?: number;
}

interface UseCollectionFiltersReturn {
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  sortBy: CollectionAvatarSortBy;
  setSortBy: (sortBy: CollectionAvatarSortBy) => void;
  sortOrder: SortOrder;
  setSortOrder: (order: SortOrder) => void;
  currentPage: number;
  setCurrentPage: (page: number) => void;
  pageSize: number;
  totalPages: (total: number) => number;
  queryOptions: {
    search?: string;
    sortBy: CollectionAvatarSortBy;
    sortOrder: SortOrder;
    limit: number;
    offset: number;
  };
  resetFilters: () => void;
}

/**
 * Custom hook for managing collection avatar filters, sorting, and pagination
 * Uses URL search params for shareable state (Next.js 15 best practice)
 */
export function useCollectionFilters({
  defaultSortBy = 'order_index',
  defaultSortOrder = 'asc',
  defaultPageSize = DEFAULT_PAGE_SIZE,
}: UseCollectionFiltersOptions = {}): UseCollectionFiltersReturn {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Read from URL params or use defaults
  const searchQuery = searchParams.get('search') || '';
  const sortBy = (searchParams.get('sortBy') as CollectionAvatarSortBy) || defaultSortBy;
  const sortOrder = (searchParams.get('sortOrder') as SortOrder) || defaultSortOrder;
  const currentPage = parseInt(searchParams.get('page') || '1', 10);
  const pageSize = defaultPageSize;

  // Update URL params when state changes
  const updateSearchParams = useCallback((updates: Record<string, string | number | null>) => {
    const params = new URLSearchParams(searchParams.toString());
    
    Object.entries(updates).forEach(([key, value]) => {
      if (value === null || value === '' || value === 1) {
        params.delete(key);
      } else {
        params.set(key, String(value));
      }
    });

    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }, [pathname, router, searchParams]);

  const setSearchQuery = useCallback((query: string) => {
    updateSearchParams({ search: query || null, page: 1 });
  }, [updateSearchParams]);

  const setSortBy = useCallback((newSortBy: CollectionAvatarSortBy) => {
    updateSearchParams({ sortBy: newSortBy, page: 1 });
  }, [updateSearchParams]);

  const setSortOrder = useCallback((order: SortOrder) => {
    updateSearchParams({ sortOrder: order, page: 1 });
  }, [updateSearchParams]);

  const setCurrentPage = useCallback((page: number) => {
    updateSearchParams({ page: page > 1 ? page : null });
  }, [updateSearchParams]);

  const totalPages = useCallback((total: number) => {
    return Math.ceil(total / pageSize);
  }, [pageSize]);

  const queryOptions = useMemo(() => ({
    search: searchQuery || undefined,
    sortBy,
    sortOrder,
    limit: pageSize,
    offset: (currentPage - 1) * pageSize,
  }), [searchQuery, sortBy, sortOrder, currentPage, pageSize]);

  const resetFilters = useCallback(() => {
    router.replace(pathname, { scroll: false });
  }, [router, pathname]);

  return {
    searchQuery,
    setSearchQuery,
    sortBy,
    setSortBy,
    sortOrder,
    setSortOrder,
    currentPage,
    setCurrentPage,
    pageSize,
    totalPages,
    queryOptions,
    resetFilters,
  };
}

