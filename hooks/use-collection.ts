'use client';

import { useState, useEffect, useCallback } from 'react';
import { collectionStorageService } from '@/lib/supabase/storage';
import { useToast } from '@/lib/stores/ui-store';
import type { Collection } from '@/types/database';

interface UseCollectionOptions {
  collectionId: string | undefined;
  enabled?: boolean;
}

interface UseCollectionReturn {
  collection: Collection | null;
  isLoading: boolean;
  error: Error | null;
  refetch: () => Promise<void>;
  updateCollection: (updates: Partial<Collection>) => void;
}

/**
 * Custom hook for fetching and managing a single collection
 */
export function useCollection({
  collectionId,
  enabled = true,
}: UseCollectionOptions): UseCollectionReturn {
  const toast = useToast();
  const [collection, setCollection] = useState<Collection | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchCollection = useCallback(async () => {
    if (!collectionId || !enabled) {
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      setError(null);
      
      const data = await collectionStorageService.getCollection(collectionId);
      setCollection(data);
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Failed to load collection');
      setError(error);
      console.error('Failed to load collection:', err);
      toast.error('Failed to load collection');
    } finally {
      setIsLoading(false);
    }
    // toast is stable and doesn't need to be in dependencies
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [collectionId, enabled]);

  useEffect(() => {
    fetchCollection();
  }, [fetchCollection]);

  const updateCollection = useCallback((updates: Partial<Collection>) => {
    setCollection(prev => prev ? { ...prev, ...updates } : null);
  }, []);

  return {
    collection,
    isLoading,
    error,
    refetch: fetchCollection,
    updateCollection,
  };
}

