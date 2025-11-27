'use client';

import { useState, useEffect, useCallback } from 'react';
import { collectionStorageService } from '@/lib/supabase/storage';
import { useToast } from '@/lib/stores/ui-store';
import type { Collection, CollectionQueryOptions } from '@/types/database';

interface UseCollectionsOptions {
  userId: string | undefined;
  enabled?: boolean;
  initialOptions?: CollectionQueryOptions;
}

interface UseCollectionsReturn {
  collections: Collection[];
  isLoading: boolean;
  error: Error | null;
  refetch: () => Promise<void>;
  updateOptions: (options: Partial<CollectionQueryOptions>) => void;
}

/**
 * Custom hook for fetching and managing collections
 * Follows Next.js 15 best practices with proper error handling
 */
export function useCollections({
  userId,
  enabled = true,
  initialOptions = {},
}: UseCollectionsOptions): UseCollectionsReturn {
  const toast = useToast();
  const [collections, setCollections] = useState<Collection[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [options, setOptions] = useState<CollectionQueryOptions>(initialOptions);

  const fetchCollections = useCallback(async () => {
    if (!userId || !enabled) {
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      setError(null);
      
      const filterOptions = options.filter 
        ? { isPublic: options.filter === 'public' }
        : undefined;
      
      const data = await collectionStorageService.getUserCollections(userId, {
        search: options.search,
        filter: filterOptions,
        sortBy: options.sortBy || 'order_index',
        sortOrder: options.sortOrder || 'asc',
      });
      
      setCollections(data);
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Failed to load collections');
      setError(error);
      console.error('Failed to load collections:', err);
      toast.error('Failed to load collections');
    } finally {
      setIsLoading(false);
    }
  }, [userId, enabled, options, toast]);

  useEffect(() => {
    fetchCollections();
  }, [fetchCollections]);

  const updateOptions = useCallback((newOptions: Partial<CollectionQueryOptions>) => {
    setOptions(prev => ({ ...prev, ...newOptions }));
  }, []);

  return {
    collections,
    isLoading,
    error,
    refetch: fetchCollections,
    updateOptions,
  };
}

