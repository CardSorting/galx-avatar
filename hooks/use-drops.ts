/**
 * Drops Hook
 * Handles drop business logic, database operations, and UI state
 * Separated from candy-machine blockchain operations
 */

'use client';

import { useState, useCallback } from 'react';
import { useAuth } from '@/components/providers/AuthProvider';
import { dropsService } from '@/lib/drops/drops-service';
import type { NFTDrop, DropStatusInfo, CreateDropParams } from '@/types/drops';

export interface DropCreationProgress {
  stage: 'uploading' | 'creating-cm' | 'adding-items' | 'complete';
  progress: number; // 0-100
  message: string;
  currentItem?: number;
  totalItems?: number;
}

export interface TransactionStatus {
  signature?: string;
  status: 'pending' | 'confirmed' | 'failed';
  error?: string;
}

export interface UseDropsReturn {
  // State
  isLoading: boolean;
  error: string | null;
  creationProgress: DropCreationProgress | null;
  transactionStatus: TransactionStatus | null;

  // Drop Operations
  getUserDrops: (userId: string) => Promise<NFTDrop[]>;
  getDrop: (dropId: string) => Promise<NFTDrop | null>;
  getDropStatus: (drop: NFTDrop) => DropStatusInfo;
  deleteDrop: (dropId: string) => Promise<void>;
  updateDrop: (dropId: string, updates: Partial<NFTDrop>) => Promise<NFTDrop>;
  incrementMintedCount: (dropId: string) => Promise<void>;
  getCollectionAvatars: (collectionId: string) => Promise<Array<{
    id: string;
    image_url: string;
    prompt: string;
  }>>;

  // Progress/Status Setters (called by candy-machine operations)
  setCreationProgress: (progress: DropCreationProgress | null) => void;
  setTransactionStatus: (status: TransactionStatus | null) => void;
}

/**
 * Hook for managing drops (business logic only)
 * Blockchain operations are handled separately in use-candy-machine
 */
export function useDrops(): UseDropsReturn {
  const { profile } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [creationProgress, setCreationProgress] = useState<DropCreationProgress | null>(null);
  const [transactionStatus, setTransactionStatus] = useState<TransactionStatus | null>(null);

  const getUserDrops = useCallback(async (userId: string): Promise<NFTDrop[]> => {
    setIsLoading(true);
    setError(null);
    try {
      return await dropsService.getUserDrops(userId);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch drops';
      setError(errorMessage);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const getDrop = useCallback(async (dropId: string): Promise<NFTDrop | null> => {
    setIsLoading(true);
    setError(null);
    try {
      return await dropsService.getDrop(dropId);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch drop';
      setError(errorMessage);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const getDropStatus = useCallback((drop: NFTDrop): DropStatusInfo => {
    return dropsService.getDropStatus(drop);
  }, []);

  const deleteDrop = useCallback(async (dropId: string): Promise<void> => {
    setIsLoading(true);
    setError(null);
    try {
      await dropsService.deleteDrop(dropId);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to delete drop';
      setError(errorMessage);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const updateDrop = useCallback(async (dropId: string, updates: Partial<NFTDrop>): Promise<NFTDrop> => {
    setIsLoading(true);
    setError(null);
    try {
      return await dropsService.updateDrop(dropId, updates as any);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to update drop';
      setError(errorMessage);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const incrementMintedCount = useCallback(async (dropId: string): Promise<void> => {
    try {
      await dropsService.incrementMintedCount(dropId);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to increment minted count';
      setError(errorMessage);
      throw err;
    }
  }, []);

  const getCollectionAvatars = useCallback(async (collectionId: string) => {
    try {
      return await dropsService.getCollectionAvatars(collectionId);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch collection avatars';
      setError(errorMessage);
      throw err;
    }
  }, []);

  return {
    isLoading,
    error,
    creationProgress,
    transactionStatus,
    getUserDrops,
    getDrop,
    getDropStatus,
    deleteDrop,
    updateDrop,
    incrementMintedCount,
    getCollectionAvatars,
    setCreationProgress,
    setTransactionStatus,
  };
}

