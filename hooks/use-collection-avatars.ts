'use client';

import { useState, useEffect, useCallback } from 'react';
import { collectionStorageService } from '@/lib/supabase/storage';
import { useToast } from '@/lib/stores/ui-store';
import type { DBAvatar, CollectionAvatarQueryOptions } from '@/types/database';

interface UseCollectionAvatarsOptions {
  collectionId: string | undefined;
  enabled?: boolean;
  initialOptions?: CollectionAvatarQueryOptions;
}

interface UseCollectionAvatarsReturn {
  avatars: DBAvatar[];
  total: number;
  isLoading: boolean;
  error: Error | null;
  refetch: () => Promise<void>;
  updateOptions: (options: Partial<CollectionAvatarQueryOptions>) => void;
}

/**
 * Custom hook for fetching and managing collection avatars with pagination
 */
export function useCollectionAvatars({
  collectionId,
  enabled = true,
  initialOptions = {},
}: UseCollectionAvatarsOptions): UseCollectionAvatarsReturn {
  const toast = useToast();
  const [avatars, setAvatars] = useState<DBAvatar[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [options, setOptions] = useState<CollectionAvatarQueryOptions>(initialOptions);

  const fetchAvatars = useCallback(async () => {
    if (!collectionId || !enabled) {
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      setError(null);
      
      const result = await collectionStorageService.getCollectionAvatars(collectionId, {
        search: options.search,
        sortBy: options.sortBy || 'order_index',
        sortOrder: options.sortOrder || 'asc',
        limit: options.limit,
        offset: options.offset,
      });
      
      setAvatars(result.avatars);
      setTotal(result.total);
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Failed to load avatars');
      setError(error);
      console.error('Failed to load avatars:', err);
      toast.error('Failed to load avatars');
    } finally {
      setIsLoading(false);
    }
  }, [collectionId, enabled, options, toast]);

  useEffect(() => {
    fetchAvatars();
  }, [fetchAvatars]);

  const updateOptions = useCallback((newOptions: Partial<CollectionAvatarQueryOptions>) => {
    setOptions(prev => ({ ...prev, ...newOptions }));
  }, []);

  return {
    avatars,
    total,
    isLoading,
    error,
    refetch: fetchAvatars,
    updateOptions,
  };
}

