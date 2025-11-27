'use client';

import { useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/lib/stores/ui-store';
import { collectionStorageService } from '@/lib/supabase/storage';
import type { Collection } from '@/types/database';

interface UseCollectionOperationsOptions {
  collectionId: string;
  onCollectionUpdate?: (collection: Collection) => void;
  onAvatarsRefetch?: () => Promise<void>;
  onCollectionRefetch?: () => Promise<void>;
}

interface UseCollectionOperationsReturn {
  handleEdit: (data: {
    name: string;
    description: string;
    tags: string[];
    isPublic?: boolean;
  }) => Promise<void>;
  handleDelete: () => Promise<void>;
  handleRemoveAvatars: (avatarIds: string[]) => Promise<void>;
  handleMoveAvatar: (avatarId: string, targetCollectionId: string) => Promise<void>;
  handleReorder: (avatarId: string, direction: 'up' | 'down', avatars: Array<{ id: string }>) => Promise<void>;
  handleSetCover: (avatarId: string) => Promise<void>;
  handleClearCover: () => Promise<void>;
}

/**
 * Custom hook for collection mutation operations
 * Consolidates all collection CRUD operations into a single hook
 */
export function useCollectionOperations({
  collectionId,
  onCollectionUpdate,
  onAvatarsRefetch,
  onCollectionRefetch,
}: UseCollectionOperationsOptions): UseCollectionOperationsReturn {
  const router = useRouter();
  const toast = useToast();

  const handleEdit = useCallback(async (data: {
    name: string;
    description: string;
    tags: string[];
    isPublic?: boolean;
  }) => {
    try {
      const updated = await collectionStorageService.updateCollection(collectionId, {
        name: data.name,
        description: data.description || null,
        is_public: data.isPublic ?? undefined,
        tags: data.tags,
        updated_at: new Date().toISOString(),
      });

      onCollectionUpdate?.(updated);
      toast.success('Collection updated successfully');
    } catch (error) {
      console.error('Failed to update collection:', error);
      toast.error('Failed to update collection');
      throw error;
    }
  }, [collectionId, onCollectionUpdate, toast]);

  const handleDelete = useCallback(async () => {
    try {
      await collectionStorageService.deleteCollection(collectionId);
      toast.success('Collection deleted successfully');
      router.push('/vault');
    } catch (error) {
      console.error('Failed to delete collection:', error);
      toast.error('Failed to delete collection');
      throw error;
    }
  }, [collectionId, router, toast]);

  const handleRemoveAvatars = useCallback(async (avatarIds: string[]) => {
    if (avatarIds.length === 0) return;

    try {
      await collectionStorageService.removeAvatarsFromCollection(collectionId, avatarIds);
      toast.success(`Removed ${avatarIds.length} avatar(s) from collection`);
      await Promise.all([
        onCollectionRefetch?.(),
        onAvatarsRefetch?.(),
      ]);
    } catch (error) {
      console.error('Failed to remove avatars:', error);
      toast.error('Failed to remove avatars from collection');
      throw error;
    }
  }, [collectionId, onCollectionRefetch, onAvatarsRefetch, toast]);

  const handleMoveAvatar = useCallback(async (avatarId: string, targetCollectionId: string) => {
    try {
      await collectionStorageService.moveAvatarToCollection(collectionId, targetCollectionId, avatarId);
      toast.success('Avatar moved successfully');
      await onAvatarsRefetch?.();
    } catch (error) {
      console.error('Failed to move avatar:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to move avatar');
      throw error;
    }
  }, [collectionId, onAvatarsRefetch, toast]);

  const handleReorder = useCallback(async (
    avatarId: string,
    direction: 'up' | 'down',
    avatars: Array<{ id: string }>
  ) => {
    const currentIndex = avatars.findIndex(a => a.id === avatarId);
    if (currentIndex === -1) return;

    const newIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
    if (newIndex < 0 || newIndex >= avatars.length) return;

    try {
      const avatarIds = avatars.map(a => a.id);
      [avatarIds[currentIndex], avatarIds[newIndex]] = [avatarIds[newIndex], avatarIds[currentIndex]];
      await collectionStorageService.reorderAvatarsInCollection(collectionId, avatarIds);
      await onAvatarsRefetch?.();
      toast.success('Avatar reordered');
    } catch (error) {
      console.error('Failed to reorder avatar:', error);
      toast.error('Failed to reorder avatar');
      throw error;
    }
  }, [collectionId, onAvatarsRefetch, toast]);

  const handleSetCover = useCallback(async (avatarId: string) => {
    try {
      await collectionStorageService.setCollectionCover(collectionId, avatarId);
      await onCollectionRefetch?.();
      toast.success('Cover image updated');
    } catch (error) {
      console.error('Failed to set cover:', error);
      toast.error('Failed to set cover image');
      throw error;
    }
  }, [collectionId, onCollectionRefetch, toast]);

  const handleClearCover = useCallback(async () => {
    try {
      await collectionStorageService.clearCollectionCover(collectionId);
      await onCollectionRefetch?.();
      toast.success('Cover image cleared');
    } catch (error) {
      console.error('Failed to clear cover:', error);
      toast.error('Failed to clear cover image');
      throw error;
    }
  }, [collectionId, onCollectionRefetch, toast]);

  return {
    handleEdit,
    handleDelete,
    handleRemoveAvatars,
    handleMoveAvatar,
    handleReorder,
    handleSetCover,
    handleClearCover,
  };
}

