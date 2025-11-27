'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { useAuth } from '@/components/providers/AuthProvider';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/lib/stores/ui-store';
import { collectionStorageService, avatarStorageService } from '@/lib/supabase/storage';
import { Pagination } from '@/components/ui/Pagination';
import { DraggableAvatar } from '@/components/avatar/DraggableAvatar';
import { CollectionTags } from '@/components/avatar/CollectionTags';
import type { DBAvatar, Collection } from '@/types/database';

export default function CollectionDetailPage() {
  const router = useRouter();
  const params = useParams();
  const { profile } = useAuth();
  const toast = useToast();
  
  const collectionId = params.id as string;
  
  const [collection, setCollection] = useState<Collection | null>(null);
  const [avatars, setAvatars] = useState<DBAvatar[]>([]);
  const [totalAvatars, setTotalAvatars] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isMultiSelect, setIsMultiSelect] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteAvatars, setDeleteAvatars] = useState(false);
  const [isRemovingAvatars, setIsRemovingAvatars] = useState(false);
  const [operationProgress, setOperationProgress] = useState({ current: 0, total: 0 });
  
  // Pagination and search state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize] = useState(20);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'added_at' | 'order_index' | 'created_at'>('order_index');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [isLoadingAvatars, setIsLoadingAvatars] = useState(false);
  
  // Edit form state
  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editIsPublic, setEditIsPublic] = useState(false);
  const [editTags, setEditTags] = useState<string[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  // Drag and drop state
  const [draggedAvatarId, setDraggedAvatarId] = useState<string | null>(null);
  const [draggedIndex, setDraggedIndex] = useState<number>(-1);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  // Cover selection state
  const [showCoverSelectionModal, setShowCoverSelectionModal] = useState(false);

  useEffect(() => {
    const loadCollection = async () => {
      if (!profile || !collectionId) return;

      try {
        setIsLoading(true);
        const collectionData = await collectionStorageService.getCollection(collectionId);
        if (!collectionData) {
          toast.error('Collection not found');
          router.push('/vault');
          return;
        }

        // Check if user owns this collection
        if (collectionData.user_id !== profile.id) {
          toast.error('You do not have permission to view this collection');
          router.push('/vault');
          return;
        }

        setCollection(collectionData);
        setEditName(collectionData.name);
        setEditDescription(collectionData.description || '');
        setEditIsPublic(collectionData.is_public);
        setEditTags(collectionData.tags || []);
      } catch (error) {
        console.error('Failed to load collection:', error);
        toast.error('Failed to load collection');
        router.push('/vault');
      } finally {
        setIsLoading(false);
      }
    };

    loadCollection();
  }, [profile, collectionId, router, toast]);

  // Load avatars with pagination and search
  useEffect(() => {
    const loadAvatars = async () => {
      if (!collectionId) return;

      try {
        setIsLoadingAvatars(true);
        const offset = (currentPage - 1) * pageSize;
        const result = await collectionStorageService.getCollectionAvatars(collectionId, {
          search: searchQuery || undefined,
          sortBy,
          sortOrder,
          limit: pageSize,
          offset,
        });

        setAvatars(result.avatars);
        setTotalAvatars(result.total);
      } catch (error) {
        console.error('Failed to load avatars:', error);
        toast.error('Failed to load avatars');
      } finally {
        setIsLoadingAvatars(false);
      }
    };

    loadAvatars();
  }, [collectionId, currentPage, pageSize, searchQuery, sortBy, sortOrder, toast]);

  const handleEdit = async () => {
    if (!collection || !editName.trim()) return;

    setIsSaving(true);
    try {
      const updated = await collectionStorageService.updateCollection(collection.id, {
        name: editName.trim(),
        description: editDescription.trim() || null,
        is_public: editIsPublic,
        tags: editTags,
        updated_at: new Date().toISOString(),
      });

      setCollection(updated);
      setShowEditModal(false);
      toast.success('Collection updated successfully');
    } catch (error) {
      console.error('Failed to update collection:', error);
      toast.error('Failed to update collection');
    } finally {
      setIsSaving(false);
    }
  };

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

  const handleRemoveAvatars = async () => {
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
      const collectionData = await collectionStorageService.getCollection(collectionId);
      if (collectionData) {
        setCollection(collectionData);
      }
      
      // Reload current page
      const offset = (currentPage - 1) * pageSize;
      const result = await collectionStorageService.getCollectionAvatars(collectionId, {
        search: searchQuery || undefined,
        sortBy,
        sortOrder,
        limit: pageSize,
        offset,
      });
      setAvatars(result.avatars);
      setTotalAvatars(result.total);
    } catch (error) {
      console.error('Failed to remove avatars:', error);
      toast.error('Failed to remove avatars from collection');
    } finally {
      setIsRemovingAvatars(false);
      setOperationProgress({ current: 0, total: 0 });
    }
  };

  const totalPages = Math.ceil(totalAvatars / pageSize);

  const handleMoveAvatar = async (avatarId: string, targetCollectionId: string) => {
    try {
      await collectionStorageService.moveAvatarToCollection(collectionId, targetCollectionId, avatarId);
      toast.success('Avatar moved successfully');
      
      // Reload avatars
      const offset = (currentPage - 1) * pageSize;
      const result = await collectionStorageService.getCollectionAvatars(collectionId, {
        search: searchQuery || undefined,
        sortBy,
        sortOrder,
        limit: pageSize,
        offset,
      });
      setAvatars(result.avatars);
      setTotalAvatars(result.total);
    } catch (error) {
      console.error('Failed to move avatar:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to move avatar');
    }
  };

  const handleReorder = async (avatarId: string, direction: 'up' | 'down') => {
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
      const offset = (currentPage - 1) * pageSize;
      const result = await collectionStorageService.getCollectionAvatars(collectionId, {
        search: searchQuery || undefined,
        sortBy: 'order_index',
        sortOrder: 'asc',
        limit: pageSize,
        offset,
      });
      setAvatars(result.avatars);
      toast.success('Avatar reordered');
    } catch (error) {
      console.error('Failed to reorder avatar:', error);
      toast.error('Failed to reorder avatar');
    }
  };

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

  const handleDrop = async (e: React.DragEvent, targetIndex: number) => {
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
      
      // Reload to reflect new order
      const offset = (currentPage - 1) * pageSize;
      const result = await collectionStorageService.getCollectionAvatars(collectionId, {
        search: searchQuery || undefined,
        sortBy: 'order_index',
        sortOrder: 'asc',
      });
      setAvatars(result.avatars);
      toast.success('Avatar moved');
    } catch (error) {
      console.error('Failed to move avatar:', error);
      toast.error('Failed to move avatar');
    } finally {
      setDragOverIndex(null);
      setDraggedAvatarId(null);
      setDraggedIndex(-1);
    }
  };

  const handleDragEnd = () => {
    setDragOverIndex(null);
    setDraggedAvatarId(null);
    setDraggedIndex(-1);
  };

  const handleSetCover = async (avatarId: string) => {
    try {
      await collectionStorageService.setCollectionCover(collectionId, avatarId);
      const updated = await collectionStorageService.getCollection(collectionId);
      if (updated) {
        setCollection(updated);
      }
      setShowCoverSelectionModal(false);
      toast.success('Cover image updated');
    } catch (error) {
      console.error('Failed to set cover:', error);
      toast.error('Failed to set cover image');
    }
  };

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

  if (isLoading) {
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
          {/* Search */}
          <div className="flex-1 min-w-[200px] relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1); // Reset to first page on search
              }}
              placeholder="Search avatars..."
              className="w-full px-4 py-2 pl-10 bg-surface-100 border border-white/10 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-accent/50 focus:border-accent transition-all"
            />
            <svg
              className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>

          {/* Sort */}
          <div className="relative">
            <select
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value as any);
                setCurrentPage(1);
              }}
              className="px-3 py-2 bg-surface-100 border border-white/10 rounded-lg text-sm text-white focus:outline-none focus:ring-2 focus:ring-accent/50 focus:border-accent appearance-none pr-8"
            >
              <option value="order_index">Custom Order</option>
              <option value="added_at">Date Added</option>
              <option value="created_at">Date Created</option>
            </select>
            <div className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none">
              <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </div>
          </div>

          {/* Sort Order */}
          <button
            onClick={() => {
              setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
              setCurrentPage(1);
            }}
            className="p-2 bg-surface-100 hover:bg-surface-200 border border-white/10 rounded-lg text-slate-400 hover:text-white transition-colors"
            title={sortOrder === 'asc' ? 'Ascending' : 'Descending'}
          >
            {sortOrder === 'asc' ? (
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
              </svg>
            ) : (
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            )}
          </button>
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
          {[...Array(pageSize)].map((_, i) => (
            <div key={i} className="aspect-square bg-surface-100 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : avatars.length === 0 ? (
        <div className="text-center py-20 bg-surface-50 border border-dashed border-white/10 rounded-2xl">
          <div className="w-20 h-20 mx-auto mb-4 rounded-2xl bg-surface-100 flex items-center justify-center">
            <span className="text-4xl">🖼️</span>
          </div>
          <h3 className="text-xl font-semibold text-white mb-2">
            {searchQuery ? 'No avatars found' : 'No avatars in this collection'}
          </h3>
          <p className="text-slate-500 mb-6">
            {searchQuery 
              ? 'Try adjusting your search query.'
              : 'Add avatars from your vault to get started.'
            }
          </p>
          {!searchQuery && (
            <Button onClick={() => router.push('/vault')}>
              Go to Vault
            </Button>
          )}
        </div>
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

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="mt-6 flex items-center justify-center gap-2">
              <Button
                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
                variant="secondary"
                size="sm"
              >
                Previous
              </Button>
              <span className="text-sm text-slate-400 px-4">
                Page {currentPage} of {totalPages}
              </span>
              <Button
                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                disabled={currentPage === totalPages}
                variant="secondary"
                size="sm"
              >
                Next
              </Button>
            </div>
          )}
        </>
      )}

      {/* Edit Collection Modal */}
      <Modal
        isOpen={showEditModal}
        onClose={() => setShowEditModal(false)}
        title="Edit Collection"
      >
        <div className="p-6 space-y-6">
          <div>
            <label htmlFor="edit-name" className="block text-sm font-medium text-white mb-2">
              Collection name
            </label>
            <input
              id="edit-name"
              type="text"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              placeholder="Enter collection name..."
              className="w-full px-4 py-3 bg-surface-100 border border-white/10 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-accent/50 focus:border-accent transition-all"
            />
          </div>

          <div>
            <label htmlFor="edit-description" className="block text-sm font-medium text-white mb-2">
              Description (optional)
            </label>
            <textarea
              id="edit-description"
              value={editDescription}
              onChange={(e) => setEditDescription(e.target.value)}
              placeholder="Describe this collection..."
              rows={3}
              className="w-full px-4 py-3 bg-surface-100 border border-white/10 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-accent/50 focus:border-accent transition-all resize-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-white mb-2">
              Tags
            </label>
            <CollectionTags
              tags={editTags}
              onTagsChange={setEditTags}
              editable={true}
            />
            <p className="text-xs text-slate-400 mt-2">
              Add tags to organize and categorize your collection
            </p>
          </div>

          <div>
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={editIsPublic}
                onChange={(e) => setEditIsPublic(e.target.checked)}
                className="w-5 h-5 rounded border-white/20 bg-surface-100 text-accent focus:ring-2 focus:ring-accent/50"
              />
              <div>
                <span className="text-sm font-medium text-white">Make collection public</span>
                <p className="text-xs text-slate-400">Others can view this collection</p>
              </div>
            </label>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
            <Button
              onClick={() => setShowEditModal(false)}
              variant="ghost"
            >
              Cancel
            </Button>
            <Button
              onClick={handleEdit}
              disabled={!editName.trim() || isSaving}
              isLoading={isSaving}
            >
              Save Changes
            </Button>
          </div>
        </div>
      </Modal>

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
                    const updated = await collectionStorageService.getCollection(collectionId);
                    if (updated) {
                      setCollection(updated);
                    }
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

