'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { avatarStorageService } from '@/lib/supabase/storage';
import { useToast } from '@/lib/stores/ui-store';
import { deduplicateRequest } from '@/lib/shared/request-deduplication';
import type { DBAvatar } from '@/types/database';

interface UseAvatarsOptions {
  userId: string | undefined;
  enabled?: boolean;
}

interface UseAvatarsReturn {
  avatars: DBAvatar[];
  isLoading: boolean;
  error: Error | null;
  refetch: () => Promise<void>;
}

/**
 * Custom hook for fetching user avatars
 */
export function useAvatars({
  userId,
  enabled = true,
}: UseAvatarsOptions): UseAvatarsReturn {
  const toast = useToast();
  const [avatars, setAvatars] = useState<DBAvatar[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const fetchAvatars = useCallback(async () => {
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
      
      // Use request deduplication to prevent duplicate requests
      const data = await deduplicateRequest(
        `user-avatars-${userId}`,
        () => avatarStorageService.getUserAvatars(userId),
        { abortController }
      );
      
      // Check if request was aborted
      if (abortController.signal.aborted) return;
      
      setAvatars(data);
    } catch (err: any) {
      // Ignore abort errors
      if (err?.name === 'AbortError') return;
      
      const error = err instanceof Error ? err : new Error('Failed to load avatars');
      setError(error);
      console.error('Failed to load avatars:', err);
      toast.error('Failed to load avatars');
    } finally {
      if (!abortControllerRef.current?.signal.aborted) {
        setIsLoading(false);
      }
    }
    // toast is stable and doesn't need to be in dependencies
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, enabled]);

  // Cleanup: abort request on unmount
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  useEffect(() => {
    fetchAvatars();
  }, [fetchAvatars]);

  return {
    avatars,
    isLoading,
    error,
    refetch: fetchAvatars,
  };
}

