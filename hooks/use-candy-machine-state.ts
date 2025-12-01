/**
 * Hook for polling Candy Machine state from blockchain
 * Provides real-time supply updates
 */

'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { fetchCandyMachineState, fetchCandyMachineMintedCount } from '@/lib/candy-machine';
import type { CandyMachineState } from '@/lib/candy-machine/candy-machine-state';

export interface UseCandyMachineStateOptions {
  candyMachineAddress: string | null;
  enabled?: boolean;
  pollingInterval?: number; // milliseconds, default 10000 (10 seconds)
  onStateChange?: (state: CandyMachineState) => void;
}

export interface UseCandyMachineStateReturn {
  state: CandyMachineState | null;
  isLoading: boolean;
  error: string | null;
  lastUpdated: Date | null;
  refresh: () => Promise<void>;
}

/**
 * Hook to poll Candy Machine state from blockchain
 * Updates automatically at specified intervals
 */
export function useCandyMachineState({
  candyMachineAddress,
  enabled = true,
  pollingInterval = 10000, // 10 seconds default
  onStateChange,
}: UseCandyMachineStateOptions): UseCandyMachineStateReturn {
  const [state, setState] = useState<CandyMachineState | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const isMountedRef = useRef(true);
  // Store callback in ref to avoid dependency issues
  const onStateChangeRef = useRef(onStateChange);
  
  // Update ref when callback changes (but don't trigger re-fetch)
  useEffect(() => {
    onStateChangeRef.current = onStateChange;
  }, [onStateChange]);

  const fetchState = useCallback(async () => {
    if (!candyMachineAddress || !enabled) {
      return;
    }

    try {
      setIsLoading(true);
      setError(null);
      
      const newState = await fetchCandyMachineState(candyMachineAddress);
      
      if (isMountedRef.current) {
        setState(newState);
        setLastUpdated(new Date());
        
        // Call change callback from ref (always latest version)
        if (onStateChangeRef.current) {
          onStateChangeRef.current(newState);
        }
      }
    } catch (err) {
      if (isMountedRef.current) {
        const errorMessage = err instanceof Error ? err.message : 'Failed to fetch Candy Machine state';
        setError(errorMessage);
        console.error('Failed to fetch Candy Machine state:', err);
      }
    } finally {
      if (isMountedRef.current) {
        setIsLoading(false);
      }
    }
  }, [candyMachineAddress, enabled]);

  // Manual refresh function
  const refresh = useCallback(async () => {
    await fetchState();
  }, [fetchState]);

  // Initial fetch
  useEffect(() => {
    if (candyMachineAddress && enabled) {
      fetchState();
    } else {
      setState(null);
      setError(null);
      setLastUpdated(null);
    }
  }, [candyMachineAddress, enabled, fetchState]);

  // Set up polling interval
  useEffect(() => {
    if (!candyMachineAddress || !enabled) {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      return;
    }

    // Clear any existing interval
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }

    // Set up new interval
    intervalRef.current = setInterval(() => {
      fetchState();
    }, pollingInterval);

    // Cleanup on unmount or dependency change
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [candyMachineAddress, enabled, pollingInterval, fetchState]);

  // Cleanup on unmount
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, []);

  return {
    state,
    isLoading,
    error,
    lastUpdated,
    refresh,
  };
}

