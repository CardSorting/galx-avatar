'use client';

import { useState, useEffect, useCallback } from 'react';
import { avatarStorageService } from '@/lib/supabase/storage';
import { useToast } from '@/lib/stores/ui-store';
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

  const fetchAvatars = useCallback(async () => {
    if (!userId || !enabled) {
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      setError(null);
      
      const data = await avatarStorageService.getUserAvatars(userId);
      setAvatars(data);
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Failed to load avatars');
      setError(error);
      console.error('Failed to load avatars:', err);
      toast.error('Failed to load avatars');
    } finally {
      setIsLoading(false);
    }
    // toast is stable and doesn't need to be in dependencies
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, enabled]);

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

