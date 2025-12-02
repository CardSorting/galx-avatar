'use client';

import React, { useState, useEffect, useMemo, useCallback, Suspense, startTransition } from 'react';
import { useRouter, useParams } from 'next/navigation';
import dynamic from 'next/dynamic';
import { useAuth } from '@/components/providers/AuthProvider';
import { useToast } from '@/lib/stores/ui-store';
import { collectionStorageService } from '@/lib/supabase/storage';
import { DraggableAvatar } from '@/components/avatar/DraggableAvatar';
import {
  useCollection,
  useCollectionAvatars,
  useBulkOperations,
  useSelection,
  useCollectionFilters,
  useCollectionOperations,
  useDragAndDrop,
  useDebounce,
} from '@/hooks';
import {
  EmptyState,
  Pagination,
  CollectionHeader,
  CollectionToolbar,
} from '@/components/vault';
import { DEFAULT_PAGE_SIZE } from '@/lib/vault/constants';

// Lazy load heavy modal components for better code splitting
const CollectionFormModal = dynamic(
  () => import('@/components/vault').then(mod => mod.CollectionFormModal),
  { loading: () => null, ssr: false }
);

const CoverSelectionModal = dynamic(
  () => import('@/components/vault').then(mod => mod.CoverSelectionModal),
  { loading: () => null, ssr: false }
);

const DeleteCollectionModal = dynamic(
  () => import('@/components/vault').then(mod => mod.DeleteCollectionModal),
  { loading: () => null, ssr: false }
);

/**
 * Collection Detail Page
 * Displays a collection with its avatars, supports drag-and-drop reordering,
 * search, filtering, and bulk operations
 */
export default function CollectionDetailPage() {
  const router = useRouter();
  const params = useParams();
  const { profile } = useAuth();
  const toast = useToast();

  const collectionId = params.id as string;

  // Modal state - consolidated into a single state object
  const [modals, setModals] = useState({
    edit: false,
    delete: false,
    coverSelection: false,
  });

  const openModal = useCallback((modal: keyof typeof modals) => {
    setModals(prev => ({ ...prev, [modal]: true }));
  }, []);

  const closeModal = useCallback((modal: keyof typeof modals) => {
    setModals(prev => ({ ...prev, [modal]: false }));
  }, []);

  // Hooks for state management
  const bulkOps = useBulkOperations();
  const selection = useSelection();

  // Filters hook - uses URL search params (Next.js 15 best practice)
  const filters = useCollectionFilters();
  const debouncedSearch = useDebounce(filters.searchQuery, 300);

  // Data hooks
  const {
    collection,
    isLoading: isLoadingCollection,
    refetch: refetchCollection,
    updateCollection: updateCollectionState,
  } = useCollection({
    collectionId,
    enabled: !!collectionId,
  });

  const {
    avatars,
    total: totalAvatars,
    isLoading: isLoadingAvatars,
    refetch: refetchAvatars,
    updateOptions: updateAvatarOptions,
  } = useCollectionAvatars({
    collectionId,
    enabled: !!collectionId,
    initialOptions: filters.queryOptions,
  });

  // Update avatar options when debounced search or filters change
  // Use startTransition for non-urgent filter updates to keep UI responsive
  useEffect(() => {
    startTransition(() => {
      updateAvatarOptions({
        ...filters.queryOptions,
        search: debouncedSearch || undefined,
      });
    });
  }, [debouncedSearch, filters.queryOptions, updateAvatarOptions]);

  // Collection operations hook
  const operations = useCollectionOperations({
    collectionId,
    onCollectionUpdate: updateCollectionState,
    onAvatarsRefetch: refetchAvatars,
    onCollectionRefetch: refetchCollection,
  });

  // Drag and drop hook
  const dragAndDrop = useDragAndDrop({
    collectionId,
    onDrop: async (draggedId, draggedIndex, targetIndex) => {
      await collectionStorageService.moveAvatarInCollection(collectionId, draggedId, targetIndex);
      await refetchAvatars();
      toast.success('Avatar moved');
    },
  });

  // Check collection ownership and redirect if needed
  useEffect(() => {
    if (collection && profile && collection.user_id !== profile.id) {
      toast.error('You do not have permission to view this collection');
      router.push('/vault');
    }
  }, [collection, profile, router, toast]);

  // Handlers
  const handleEdit = useCallback(async (data: {
    name: string;
    description: string;
    tags: string[];
    isPublic?: boolean;
  }) => {
    await operations.handleEdit(data);
    closeModal('edit');
  }, [operations, closeModal]);

  const handleDelete = useCallback(async () => {
    await operations.handleDelete();
  }, [operations]);

  const handleRemoveAvatars = useCallback(async () => {
    if (selection.selectedIds.length === 0) return;

    bulkOps.startOperation('remove', selection.selectedIds.length);

    try {
      await operations.handleRemoveAvatars(selection.selectedIds);
      bulkOps.updateProgress(selection.selectedIds.length);
      selection.clearSelection();
      selection.setIsMultiSelect(false);
      bulkOps.finishOperation();
    } catch (error) {
      // Error handling is done in the operations hook
    } finally {
      bulkOps.reset();
    }
  }, [selection, bulkOps, operations]);

  const handleReorder = useCallback(async (avatarId: string, direction: 'up' | 'down') => {
    await operations.handleReorder(avatarId, direction, avatars);
  }, [operations, avatars]);

  const handleCoverUpdated = useCallback(async () => {
    await refetchCollection();
  }, [refetchCollection]);

  // Memoized values
  const totalPages = useMemo(
    () => filters.totalPages(totalAvatars),
    [filters, totalAvatars]
  );

  // Loading state
  if (isLoadingCollection) {
    return (
      <div className="max-w-7xl mx-auto px-6 py-8">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-surface-100 rounded w-1/3" />
          <div className="h-64 bg-surface-100 rounded-2xl" />
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {[...Array(10)].map((_, i) => (
              <div key={i} className="aspect-square bg-surface-100 rounded-xl" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!collection) {
    return null;
  }

  return (
    <div className="max-w-7xl mx-auto px-6 py-8">
      <Suspense fallback={<div className="h-64 bg-surface-100 rounded-2xl animate-pulse" />}>
        <CollectionHeader
          collection={collection}
          onEditClick={() => openModal('edit')}
          onDeleteClick={() => openModal('delete')}
          onSetCoverClick={() => openModal('coverSelection')}
        />
      </Suspense>

      <CollectionToolbar
        searchQuery={filters.searchQuery}
        onSearchChange={filters.setSearchQuery}
        sortBy={filters.sortBy}
        onSortByChange={filters.setSortBy}
        sortOrder={filters.sortOrder}
        onSortOrderChange={filters.setSortOrder}
        totalAvatars={totalAvatars}
        selectedCount={selection.selectedCount}
        isMultiSelect={selection.isMultiSelect}
        onToggleMultiSelect={selection.toggleMultiSelect}
        bulkState={bulkOps.state}
        onRemoveFromCollection={handleRemoveAvatars}
      />

      {/* Avatars Grid */}
      <Suspense fallback={
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {[...Array(DEFAULT_PAGE_SIZE)].map((_, i) => (
            <div key={i} className="aspect-square bg-surface-100 rounded-xl animate-pulse" />
          ))}
        </div>
      }>
        {isLoadingAvatars ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {[...Array(DEFAULT_PAGE_SIZE)].map((_, i) => (
              <div key={i} className="aspect-square bg-surface-100 rounded-xl animate-pulse" />
            ))}
          </div>
        ) : avatars.length === 0 ? (
          <EmptyState
            icon={<span className="text-4xl">🖼️</span>}
            title={filters.searchQuery ? 'No avatars found' : 'No avatars in this collection'}
            description={
              filters.searchQuery
                ? 'Try adjusting your search query.'
                : 'Add avatars from your vault to get started.'
            }
            action={
              !filters.searchQuery
                ? {
                    label: 'Go to Vault',
                    onClick: () => router.push('/vault'),
                  }
                : undefined
            }
          />
        ) : (
          <>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {avatars.map((avatar, i) => {
                const isDragging = dragAndDrop.draggedAvatarId === avatar.id;
                const isSelected = selection.isSelected(avatar.id);
                const showReorderButtons = filters.sortBy === 'order_index';
                const canMoveUp = i > 0;
                const canMoveDown = i < avatars.length - 1;

                return (
                  <DraggableAvatar
                    key={avatar.id}
                    avatar={avatar}
                    index={i}
                    isSelected={isSelected}
                    isMultiSelect={selection.isMultiSelect}
                    onToggleSelect={selection.toggleSelect}
                    onDragStart={dragAndDrop.handleDragStart}
                    onDragOver={dragAndDrop.handleDragOver}
                    onDrop={dragAndDrop.handleDrop}
                    onDragEnd={dragAndDrop.handleDragEnd}
                    isDragging={isDragging}
                    dragOverIndex={dragAndDrop.dragOverIndex}
                    showReorderButtons={showReorderButtons}
                    onReorder={handleReorder}
                    canMoveUp={canMoveUp}
                    canMoveDown={canMoveDown}
                  />
                );
              })}
            </div>

            {totalPages > 1 && (
              <Pagination
                currentPage={filters.currentPage}
                totalPages={totalPages}
                onPageChange={filters.setCurrentPage}
              />
            )}
          </>
        )}
      </Suspense>

      {/* Modals */}
      <CollectionFormModal
        isOpen={modals.edit}
        onClose={() => closeModal('edit')}
        onSubmit={handleEdit}
        initialData={collection}
        title="Edit Collection"
      />

      <DeleteCollectionModal
        isOpen={modals.delete}
        onClose={() => closeModal('delete')}
        onConfirm={handleDelete}
        collectionName={collection.name}
      />

      <CoverSelectionModal
        isOpen={modals.coverSelection}
        onClose={() => closeModal('coverSelection')}
        collection={collection}
        avatars={avatars}
        onCoverUpdated={handleCoverUpdated}
      />
    </div>
  );
}
