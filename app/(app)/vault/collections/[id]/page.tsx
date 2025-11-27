'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/components/providers/AuthProvider';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/lib/stores/ui-store';
import { collectionStorageService } from '@/lib/supabase/storage';
import { DraggableAvatar } from '@/components/avatar/DraggableAvatar';
import { CollectionTags } from '@/components/avatar/CollectionTags';
import { useCollection, useCollectionAvatars } from '@/hooks';
import { SortSelect, EmptyState, SearchBar, CollectionFormModal, Pagination } from '@/components/vault';
import { COLLECTION_AVATAR_SORT_OPTIONS, DEFAULT_PAGE_SIZE } from '@/lib/vault/constants';
import type { DBAvatar, Collection } from '@/types/database';

export default function CollectionDetailPage() {
  const router = useRouter();
  const params = useParams();
  const { profile } = useAuth();
  const toast = useToast();
  
  const collectionId = params.id as string;
  
  // Selection and UI state
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isMultiSelect, setIsMultiSelect] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showCoverSelectionModal, setShowCoverSelectionModal] = useState(false);
  const [deleteAvatars, setDeleteAvatars] = useState(false);
  
  // Bulk operations state
  const [isDeleting, setIsDeleting] = useState(false);
  const [isRemovingAvatars, setIsRemovingAvatars] = useState(false);
  const [operationProgress, setOperationProgress] = useState({ current: 0, total: 0 });

  // Pagination and search state
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'added_at' | 'order_index' | 'created_at'>('order_index');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  // Drag and drop state
  const [draggedAvatarId, setDraggedAvatarId] = useState<string | null>(null);
  const [draggedIndex, setDraggedIndex] = useState<number>(-1);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  // Use hooks for data fetching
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
    initialOptions: {
      search: searchQuery || undefined,
      sortBy,
      sortOrder,
      limit: DEFAULT_PAGE_SIZE,
      offset: (currentPage - 1) * DEFAULT_PAGE_SIZE,
    },
  });

  // Check collection ownership and redirect if needed
  useEffect(() => {
    if (collection && profile && collection.user_id !== profile.id) {
      toast.error('You do not have permission to view this collection');
      router.push('/vault');
    }
  }, [collection, profile, router, toast]);

  // Update avatar options when filters change
  useEffect(() => {
    updateAvatarOptions({
      search: searchQuery || undefined,
      sortBy,
      sortOrder,
      limit: DEFAULT_PAGE_SIZE,
      offset: (currentPage - 1) * DEFAULT_PAGE_SIZE,
    });
  }, [searchQuery, sortBy, sortOrder, currentPage, updateAvatarOptions]);

  // Reset to first page when search or sort changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, sortBy, sortOrder]);

  const handleEdit = useCallback(async (data: {
    name: string;
    description: string;
    tags: string[];
    isPublic?: boolean;
  }) => {
    if (!collection) return;

    try {
      const updated = await collectionStorageService.updateCollection(collection.id, {
        name: data.name,
        description: data.description || null,
        is_public: data.isPublic ?? collection.is_public,
        tags: data.tags,
        updated_at: new Date().toISOString(),
      });

      updateCollectionState(updated);
      setShowEditModal(false);
      toast.success('Collection updated successfully');
    } catch (error) {
      console.error('Failed to update collection:', error);
      toast.error('Failed to update collection');
      throw error;
    }
  }, [collection, updateCollectionState, toast]);

  const handleDelete = async () => {
    if (!collection || !isDeleting) return;

    try {
      await collectionStorageService.deleteCollection(collection.id);
      toast.success('Collection deleted successfully');
      router.push('/vault');
    } catch (error) {
      console.error('Failed to delete collection:', error);
      toast.error('Failed to delete collection');
    } finally {
      setIsDeleting(false);
      setShowDeleteModal(false);
    }
  };

  const handleRemoveAvatars = useCallback(async () => {
    if (selectedIds.length === 0) return;

    setIsRemovingAvatars(true);
    setOperationProgress({ current: 0, total: selectedIds.length });

    try {
      await collectionStorageService.removeAvatarsFromCollection(collectionId, selectedIds);
      setOperationProgress({ current: selectedIds.length, total: selectedIds.length });
      
      setSelectedIds([]);
      setIsMultiSelect(false);
      toast.success(`Removed ${selectedIds.length} avatar(s) from collection`);
      
      // Refresh collection and avatars
      await Promise.all([refetchCollection(), refetchAvatars()]);
    } catch (error) {
      console.error('Failed to remove avatars:', error);
      toast.error('Failed to remove avatars from collection');
    } finally {
      setIsRemovingAvatars(false);
      setOperationProgress({ current: 0, total: 0 });
    }
  }, [selectedIds, collectionId, refetchCollection, refetchAvatars, toast]);

  const totalPages = Math.ceil(totalAvatars / DEFAULT_PAGE_SIZE);

  const handleMoveAvatar = useCallback(async (avatarId: string, targetCollectionId: string) => {
    try {
      await collectionStorageService.moveAvatarToCollection(collectionId, targetCollectionId, avatarId);
      toast.success('Avatar moved successfully');
      await refetchAvatars();
    } catch (error) {
      console.error('Failed to move avatar:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to move avatar');
    }
  }, [collectionId, refetchAvatars, toast]);

  const handleReorder = useCallback(async (avatarId: string, direction: 'up' | 'down') => {
    if (!collection) return;

    const currentIndex = avatars.findIndex(a => a.id === avatarId);
    if (currentIndex === -1) return;

    const newIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
    if (newIndex < 0 || newIndex >= avatars.length) return;

    try {
      // Get all avatar IDs in current order
      const avatarIds = avatars.map(a => a.id);
      
      // Swap positions
      [avatarIds[currentIndex], avatarIds[newIndex]] = [avatarIds[newIndex], avatarIds[currentIndex]];
      
      // Reorder all avatars
      await collectionStorageService.reorderAvatarsInCollection(collectionId, avatarIds);
      
      // Reload to reflect new order
      await refetchAvatars();
      toast.success('Avatar reordered');
    } catch (error) {
      console.error('Failed to reorder avatar:', error);
      toast.error('Failed to reorder avatar');
    }
  }, [collection, avatars, collectionId, refetchAvatars, toast]);

  // Drag and drop handlers
  const handleDragStart = (e: React.DragEvent, avatarId: string, index: number) => {
    setDraggedAvatarId(avatarId);
    setDraggedIndex(index);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/html', avatarId);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = useCallback(async (e: React.DragEvent, targetIndex: number) => {
    e.preventDefault();
    
    if (draggedAvatarId === null || draggedIndex === -1) return;
    if (draggedIndex === targetIndex) {
      setDragOverIndex(null);
      setDraggedAvatarId(null);
      setDraggedIndex(-1);
      return;
    }

    try {
      await collectionStorageService.moveAvatarInCollection(collectionId, draggedAvatarId, targetIndex);
      await refetchAvatars();
      toast.success('Avatar moved');
    } catch (error) {
      console.error('Failed to move avatar:', error);
      toast.error('Failed to move avatar');
    } finally {
      setDragOverIndex(null);
      setDraggedAvatarId(null);
      setDraggedIndex(-1);
    }
  }, [draggedAvatarId, draggedIndex, collectionId, refetchAvatars, toast]);

  const handleDragEnd = () => {
    setDragOverIndex(null);
    setDraggedAvatarId(null);
    setDraggedIndex(-1);
  };

  const handleSetCover = useCallback(async (avatarId: string) => {
    try {
      await collectionStorageService.setCollectionCover(collectionId, avatarId);
      await refetchCollection();
      setShowCoverSelectionModal(false);
      toast.success('Cover image updated');
    } catch (error) {
      console.error('Failed to set cover:', error);
      toast.error('Failed to set cover image');
    }
  }, [collectionId, refetchCollection, toast]);

  const toggleSelect = (id: string) => {
    if (isMultiSelect) {
      setSelectedIds(prev => 
        prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
      );
    } else {
      setSelectedIds([id]);
    }
  };

  const selectedAvatars = useMemo(() =>
    avatars.filter(a => selectedIds.includes(a.id)),
    [avatars, selectedIds]
  );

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
      {/* Breadcrumb */}
      <div className="mb-6">
        <nav className="flex items-center gap-2 text-sm text-slate-400">
          <Link href="/vault" className="hover:text-white transition-colors">
            Vault
          </Link>
          <span>/</span>
          <Link href="/vault?view=collections" className="hover:text-white transition-colors">
            Collections
          </Link>
          <span>/</span>
          <span className="text-white">{collection.name}</span>
        </nav>
      </div>

      {/* Collection Header */}
      <div className="mb-8">
        <div className="bg-gradient-to-r from-surface-50 to-surface-100 border border-white/[0.06] rounded-2xl p-6">
          <div className="flex items-start justify-between mb-4">
            <div className="flex-1">
              <h1 className="text-3xl font-display font-bold text-white mb-2">{collection.name}</h1>
              {collection.description && (
                <p className="text-slate-300 mb-4">{collection.description}</p>
              )}
              {collection.tags && collection.tags.length > 0 && (
                <div className="mb-4">
                  <CollectionTags tags={collection.tags} onTagsChange={() => {}} editable={false} />
                </div>
              )}
              <div className="flex items-center gap-4 text-sm text-slate-400">
                <span>{collection.avatar_count} avatars</span>
                <span>•</span>
                <span>Created {new Date(collection.created_at).toLocaleDateString()}</span>
                {collection.is_public && (
                  <>
                    <span>•</span>
                    <span className="px-2 py-0.5 bg-green-500/20 text-green-400 rounded-full text-xs">
                      Public
                    </span>
                  </>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button
                onClick={() => setShowCoverSelectionModal(true)}
                variant="secondary"
                size="sm"
              >
                Set Cover
              </Button>
              <Button
                onClick={() => setShowEditModal(true)}
                variant="secondary"
                size="sm"
              >
                Edit
              </Button>
              <Button
                onClick={() => setShowDeleteModal(true)}
                variant="danger"
                size="sm"
              >
                Delete
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Search and Sort Bar */}
      <div className="mb-4 p-4 bg-surface-50 border border-white/[0.06] rounded-xl">
        <div className="flex items-center gap-3 flex-wrap">
          <SearchBar
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="Search avatars..."
          />
          <SortSelect
            value={sortBy}
            onChange={setSortBy}
            options={COLLECTION_AVATAR_SORT_OPTIONS}
            sortOrder={sortOrder}
            onSortOrderChange={setSortOrder}
          />
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex items-center justify-between mb-6 p-4 bg-surface-50 border border-white/[0.06] rounded-xl">
        <div className="flex items-center gap-3">
          <h2 className="text-lg font-semibold text-white">
            Avatars in Collection
            {totalAvatars > 0 && (
              <span className="text-sm text-slate-400 ml-2">
                ({totalAvatars} total)
              </span>
            )}
          </h2>
          {selectedIds.length > 0 && (
            <span className="text-sm text-slate-400">
              {selectedIds.length} selected
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Button
            onClick={() => {
              setIsMultiSelect(!isMultiSelect);
              if (isMultiSelect) setSelectedIds([]);
            }}
            variant={isMultiSelect ? 'primary' : 'secondary'}
            size="sm"
          >
            {isMultiSelect ? 'Done' : 'Select'}
          </Button>
          {selectedIds.length > 0 && (
            <Button
              onClick={handleRemoveAvatars}
              variant="danger"
              size="sm"
              disabled={isRemovingAvatars}
              isLoading={isRemovingAvatars}
            >
              {isRemovingAvatars 
                ? `Removing... (${operationProgress.current}/${operationProgress.total})`
                : `Remove (${selectedIds.length})`
              }
            </Button>
          )}
        </div>
      </div>

      {/* Avatars Grid */}
      {isLoadingAvatars ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {[...Array(DEFAULT_PAGE_SIZE)].map((_, i) => (
            <div key={i} className="aspect-square bg-surface-100 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : avatars.length === 0 ? (
        <EmptyState
          icon={<span className="text-4xl">🖼️</span>}
          title={searchQuery ? 'No avatars found' : 'No avatars in this collection'}
          description={
            searchQuery 
              ? 'Try adjusting your search query.'
              : 'Add avatars from your vault to get started.'
          }
          action={
            !searchQuery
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
              const isSelected = selectedIds.includes(avatar.id);
              const isDragging = draggedAvatarId === avatar.id;

              return (
                <DraggableAvatar
                  key={avatar.id}
                  avatar={avatar}
                  index={i}
                  isSelected={isSelected}
                  isMultiSelect={isMultiSelect}
                  onToggleSelect={toggleSelect}
                  onDragStart={handleDragStart}
                  onDragOver={handleDragOver}
                  onDrop={handleDrop}
                  onDragEnd={handleDragEnd}
                  isDragging={isDragging}
                  dragOverIndex={dragOverIndex}
                  showReorderButtons={sortBy === 'order_index'}
                  onReorder={handleReorder}
                  canMoveUp={i > 0}
                  canMoveDown={i < avatars.length - 1}
                />
              );
            })}
          </div>

          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
          />
        </>
      )}

      {/* Edit Collection Modal */}
      <CollectionFormModal
        isOpen={showEditModal}
        onClose={() => setShowEditModal(false)}
        onSubmit={handleEdit}
        initialData={collection}
        title="Edit Collection"
      />

      {/* Delete Collection Modal */}
      <Modal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        title="Delete Collection"
      >
        <div className="p-6 space-y-6">
          <p className="text-slate-300">
            Are you sure you want to delete this collection? This action cannot be undone.
          </p>
          
          <div>
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={deleteAvatars}
                onChange={(e) => setDeleteAvatars(e.target.checked)}
                className="w-5 h-5 rounded border-white/20 bg-surface-100 text-accent focus:ring-2 focus:ring-accent/50"
              />
              <div>
                <span className="text-sm font-medium text-white">Also delete all avatars in this collection</span>
                <p className="text-xs text-slate-400">If unchecked, avatars will remain in your vault</p>
              </div>
            </label>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
            <Button
              onClick={() => setShowDeleteModal(false)}
              variant="ghost"
            >
              Cancel
            </Button>
            <Button
              onClick={() => {
                setIsDeleting(true);
                handleDelete();
              }}
              variant="danger"
              disabled={isDeleting}
              isLoading={isDeleting}
            >
              Delete Collection
            </Button>
          </div>
        </div>
      </Modal>

      {/* Cover Selection Modal */}
      <Modal
        isOpen={showCoverSelectionModal}
        onClose={() => setShowCoverSelectionModal(false)}
        title="Select Cover Image"
      >
        <div className="p-6 space-y-4">
          <p className="text-slate-300 text-sm mb-4">
            Choose an avatar from this collection to use as the cover image.
          </p>
          <div className="grid grid-cols-3 gap-3 max-h-96 overflow-y-auto">
            {avatars.map((avatar) => (
              <button
                key={avatar.id}
                onClick={() => handleSetCover(avatar.id)}
                className={`
                  aspect-square rounded-lg overflow-hidden border-2 transition-all
                  ${collection?.cover_avatar_id === avatar.id
                    ? 'border-accent ring-2 ring-accent/30'
                    : 'border-white/10 hover:border-white/30'
                  }
                `}
              >
                <img
                  src={avatar.image_url}
                  alt={avatar.prompt}
                  className="w-full h-full object-cover"
                />
              </button>
            ))}
          </div>
          {collection?.cover_avatar_id && (
            <div className="pt-4 border-t border-white/10">
              <button
                onClick={async () => {
                  try {
                    await collectionStorageService.clearCollectionCover(collectionId);
                    await refetchCollection();
                    toast.success('Cover image cleared');
                  } catch (error) {
                    console.error('Failed to clear cover:', error);
                    toast.error('Failed to clear cover image');
                  }
                }}
                className="text-sm text-red-400 hover:text-red-300"
              >
                Clear cover image (use auto-generated)
              </button>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}

