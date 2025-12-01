'use client';

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { collectionStorageService } from '@/lib/supabase/storage';
import { useToast } from '@/lib/stores/ui-store';
import { deduplicateRequest, createRequestKey } from '@/lib/shared/request-deduplication';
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

  // Stabilize options object to prevent unnecessary re-fetches
  // Only re-fetch when actual option values change, not object reference
  const optionsKey = useMemo(() => 
    JSON.stringify({
      search: options.search,
      filter: options.filter,
      sortBy: options.sortBy,
      sortOrder: options.sortOrder,
    }),
    [options.search, options.filter, options.sortBy, options.sortOrder]
  );

  // Track abort controller for request cancellation
  const abortControllerRef = useRef<AbortController | null>(null);

  const fetchCollections = useCallback(async () => {
    if (!userId || !enabled) {
      setIsLoading(false);
      return;
    }

    // Cancel previous request if still in flight
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    // Create new abort controller
    const abortController = new AbortController();
    abortControllerRef.current = abortController;

    try {
      setIsLoading(true);
      setError(null);
      
      const filterOptions = options.filter || undefined;
      
      // Use request deduplication to prevent duplicate requests
      const requestKey = createRequestKey('collections', {
        userId,
        search: options.search,
        filter: filterOptions,
        sortBy: options.sortBy || 'order_index',
        sortOrder: options.sortOrder || 'asc',
      });
      
      const data = await deduplicateRequest(requestKey, () =>
        collectionStorageService.getUserCollections(userId, {
          search: options.search,
          filter: filterOptions,
          sortBy: options.sortBy || 'order_index',
          sortOrder: options.sortOrder || 'asc',
        })
      );
      
      // Check if request was aborted
      if (abortController.signal.aborted) return;
      
      setCollections(data);
    } catch (err: any) {
      // Ignore abort errors
      if (err?.name === 'AbortError') return;
      
      const error = err instanceof Error ? err : new Error('Failed to load collections');
      setError(error);
      console.error('Failed to load collections:', err);
      toast.error('Failed to load collections');
    } finally {
      if (!abortControllerRef.current?.signal.aborted) {
        setIsLoading(false);
      }
    }
  }, [userId, enabled, optionsKey, toast]);

  // Cleanup: abort request on unmount
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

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

