'use client';

import { useState, useCallback } from 'react';

export interface OperationProgress {
  current: number;
  total: number;
}

export interface BulkOperationState {
  isRunning: boolean;
  progress: OperationProgress;
  operationType: string | null;
}

export interface UseBulkOperationsReturn {
  state: BulkOperationState;
  startOperation: (type: string, total: number) => void;
  updateProgress: (current: number) => void;
  finishOperation: () => void;
  reset: () => void;
}

/**
 * Custom hook for managing bulk operations with progress tracking
 * Consolidates duplicate bulk operation state across vault pages
 */
export function useBulkOperations(): UseBulkOperationsReturn {
  const [state, setState] = useState<BulkOperationState>({
    isRunning: false,
    progress: { current: 0, total: 0 },
    operationType: null,
  });

  const startOperation = useCallback((type: string, total: number) => {
    setState({
      isRunning: true,
      progress: { current: 0, total },
      operationType: type,
    });
  }, []);

  const updateProgress = useCallback((current: number) => {
    setState((prev) => ({
      ...prev,
      progress: { ...prev.progress, current },
    }));
  }, []);

  const finishOperation = useCallback(() => {
    setState((prev) => ({
      ...prev,
      progress: { ...prev.progress, current: prev.progress.total },
      isRunning: false,
      operationType: null,
    }));
  }, []);

  const reset = useCallback(() => {
    setState({
      isRunning: false,
      progress: { current: 0, total: 0 },
      operationType: null,
    });
  }, []);

  return {
    state,
    startOperation,
    updateProgress,
    finishOperation,
    reset,
  };
}

