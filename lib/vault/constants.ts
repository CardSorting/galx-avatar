/**
 * Constants for vault and collection features
 */

export const COLLECTION_SORT_OPTIONS = [
  { value: 'order_index', label: 'Custom Order' },
  { value: 'name', label: 'Name' },
  { value: 'created_at', label: 'Date Created' },
  { value: 'updated_at', label: 'Recently Updated' },
  { value: 'avatar_count', label: 'Avatar Count' },
] as const;

export const COLLECTION_AVATAR_SORT_OPTIONS = [
  { value: 'order_index', label: 'Custom Order' },
  { value: 'added_at', label: 'Date Added' },
  { value: 'created_at', label: 'Date Created' },
] as const;

export const DEFAULT_PAGE_SIZE = 20;

export const DEFAULT_COLLECTION_QUERY_OPTIONS = {
  sortBy: 'order_index' as const,
  sortOrder: 'asc' as const,
};

export const DEFAULT_COLLECTION_AVATAR_QUERY_OPTIONS = {
  sortBy: 'order_index' as const,
  sortOrder: 'asc' as const,
  limit: DEFAULT_PAGE_SIZE,
  offset: 0,
};

