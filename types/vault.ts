/**
 * Shared types for vault functionality
 */

export type PrivacyFilter = 'all' | 'public' | 'private';
export type ViewMode = 'grid' | 'collections';

export interface BulkOperationConfig {
  confirmMessage?: string;
  successMessage?: string;
  errorMessage?: string;
}

export interface OperationProgress {
  current: number;
  total: number;
}

export interface CollectionFilters {
  search?: string;
  privacy?: PrivacyFilter;
  sortBy?: 'name' | 'created_at' | 'updated_at' | 'avatar_count' | 'order_index';
  sortOrder?: 'asc' | 'desc';
}

export interface AvatarFilters {
  search?: string;
  privacy?: PrivacyFilter;
  sortBy?: 'added_at' | 'order_index' | 'created_at';
  sortOrder?: 'asc' | 'desc';
}

