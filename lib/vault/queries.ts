/**
 * Query building utilities for vault functionality
 * Provides type-safe query builders for collections and avatars
 */

export interface CollectionQueryOptions {
  search?: string;
  filter?: {
    isPublic?: boolean;
  };
  sortBy?: 'name' | 'created_at' | 'updated_at' | 'avatar_count' | 'order_index';
  sortOrder?: 'asc' | 'desc';
}

export interface CollectionAvatarQueryOptions {
  search?: string;
  sortBy?: 'added_at' | 'order_index' | 'created_at';
  sortOrder?: 'asc' | 'desc';
  limit?: number;
  offset?: number;
}

/**
 * Build filter object for collection queries
 */
export function buildCollectionFilter(filter?: CollectionQueryOptions['filter']) {
  if (!filter) return undefined;
  
  const result: Record<string, boolean> = {};
  if (filter.isPublic !== undefined) {
    result.is_public = filter.isPublic;
  }
  
  return Object.keys(result).length > 0 ? result : undefined;
}

/**
 * Normalize sort options for database queries
 */
export function normalizeSortOptions<T extends string>(
  sortBy: T | undefined,
  sortOrder: 'asc' | 'desc' | undefined,
  defaultSortBy: T,
  defaultSortOrder: 'asc' | 'desc' = 'asc'
) {
  return {
    sortBy: sortBy || defaultSortBy,
    sortOrder: sortOrder || defaultSortOrder,
  };
}

