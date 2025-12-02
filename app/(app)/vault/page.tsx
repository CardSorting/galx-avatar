'use client';

import React, { useState, useEffect, useMemo, useCallback, startTransition } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { useAuth } from '@/components/providers/AuthProvider';
import { Button } from '@/components/ui/Button';
import { collectionStorageService, avatarStorageService } from '@/lib/supabase/storage';
import { useToast } from '@/lib/stores/ui-store';
import { useAvatars, useCollections, useBulkOperations, useSelection, useVaultFilters } from '@/hooks';
import {
  EmptyState,
  VaultToolbar,
  BulkActionsBar,
  AvatarGrid,
  CollectionGrid,
  VaultHeader,
} from '@/components/vault';
import { executeBulkOperation } from '@/lib/vault/operations';
import type { DBAvatar } from '@/types/database';

// Dynamically import heavy modal components for better code splitting
const CollectionFormModal = dynamic(
  () => import('@/components/vault').then(mod => mod.CollectionFormModal),
  { 
    loading: () => null, // No loading state needed for modals
    ssr: false, // Modals don't need SSR
  }
);

export default function VaultPage() {
  const router = useRouter();
  const { profile } = useAuth();
  const toast = useToast();

  // Hooks for state management
  const bulkOps = useBulkOperations();
  const selection = useSelection();
  const filters = useVaultFilters('grid');

  // Collection avatars map for thumbnails
  const [collectionAvatarsMap, setCollectionAvatarsMap] = useState<Record<string, DBAvatar[]>>({});
  const [showCreateCollectionModal, setShowCreateCollectionModal] = useState(false);

  // Collections hook
  const {
    collections,
    isLoading: collectionsLoading,
    refetch: refetchCollections,
    updateOptions: updateCollectionOptions,
  } = useCollections({
    userId: profile?.id,
    enabled: filters.viewMode === 'collections',
    initialOptions: {
      search: filters.searchQuery || undefined,
      filter: filters.privacyFilter === 'all' ? undefined : { isPublic: filters.privacyFilter === 'public' },
      sortBy: filters.collectionSort.sortBy,
      sortOrder: filters.collectionSort.sortOrder,
    },
  });

  // Avatars hook
  const {
    avatars,
    isLoading: avatarsLoading,
    refetch: refetchAvatars,
  } = useAvatars({
    userId: profile?.id,
    enabled: filters.viewMode === 'grid' && !!profile,
  });

  // Update collection options when filters change
  // Use startTransition for non-urgent filter updates to keep UI responsive
  useEffect(() => {
    if (filters.viewMode === 'collections') {
      startTransition(() => {
        updateCollectionOptions({
          search: filters.searchQuery || undefined,
          filter: filters.privacyFilter === 'all' ? undefined : { isPublic: filters.privacyFilter === 'public' },
          sortBy: filters.collectionSort.sortBy,
          sortOrder: filters.collectionSort.sortOrder,
        });
      });
    }
  }, [filters.viewMode, filters.searchQuery, filters.privacyFilter, filters.collectionSort.sortBy, filters.collectionSort.sortOrder, updateCollectionOptions]);

  // Load avatars for collections to generate thumbnails (parallel loading for better performance)
  useEffect(() => {
    const loadCollectionAvatars = async () => {
      if (!collections.length || filters.viewMode !== 'collections') {
        setCollectionAvatarsMap({});
        return;
      }

      // Load all collections in parallel for better performance
      const avatarPromises = collections.map(async (collection) => {
        try {
          const collectionData = await collectionStorageService.getCollectionWithAvatars(collection.id);
          if (collectionData) {
            // Update thumbnail if collection doesn't have one (non-blocking)
            if (!collection.cover_url && collectionData.avatars.length > 0) {
              collectionStorageService.updateCollectionThumbnail(collection.id).catch(err => 
                console.error(`Failed to update thumbnail for collection ${collection.id}:`, err)
              );
            }
            return { collectionId: collection.id, avatars: collectionData.avatars };
          }
          return { collectionId: collection.id, avatars: [] };
        } catch (error) {
          console.error(`Failed to load avatars for collection ${collection.id}:`, error);
          return { collectionId: collection.id, avatars: [] };
        }
      });

      const results = await Promise.all(avatarPromises);
      const avatarsMap: Record<string, DBAvatar[]> = {};
      results.forEach(({ collectionId, avatars }) => {
        avatarsMap[collectionId] = avatars;
      });
      setCollectionAvatarsMap(avatarsMap);
    };

    loadCollectionAvatars();
  }, [collections, filters.viewMode]);

  // Filter avatars by privacy
  const filteredAvatars = useMemo(() => {
    if (filters.privacyFilter === 'all') return avatars;
    return avatars.filter(a => filters.privacyFilter === 'public' ? a.is_public : !a.is_public);
  }, [avatars, filters.privacyFilter]);

  // Selected avatars
  const selectedAvatars = useMemo(() =>
    avatars.filter(a => selection.selectedIds.includes(a.id)),
    [avatars, selection.selectedIds]
  );

  // Bulk operations
  const handleDelete = useCallback(async () => {
    if (selection.selectedIds.length === 0) return;

    if (!confirm(`Delete ${selection.selectedIds.length} avatar(s)? This cannot be undone.`)) {
      return;
    }

    bulkOps.startOperation('delete', selection.selectedIds.length);

    try {
      await executeBulkOperation(
        selection.selectedIds,
        async (id) => {
          await avatarStorageService.deleteAvatar(id);
        },
        (progress) => bulkOps.updateProgress(progress.current)
      );

      selection.clearSelection();
      selection.setIsMultiSelect(false);
      bulkOps.finishOperation();
      toast.success(`Deleted ${selection.selectedIds.length} avatar(s)`);
      await refetchAvatars();
    } catch (error) {
      console.error('Failed to delete:', error);
      toast.error('Failed to delete avatars');
    } finally {
      bulkOps.reset();
    }
  }, [selection, bulkOps, toast, refetchAvatars]);

  const handleEdit = useCallback(() => {
    if (selection.selectedIds.length === 1) {
      router.push(`/studio?id=${selection.selectedIds[0]}`);
    }
  }, [selection.selectedIds, router]);

  const handleSaveToCollection = useCallback(async (collectionId: string) => {
    if (selection.selectedIds.length === 0) return;

    bulkOps.startOperation('save-to-collection', selection.selectedIds.length);

    try {
      await collectionStorageService.addAvatarsToCollection(collectionId, selection.selectedIds);
      bulkOps.updateProgress(selection.selectedIds.length);

      selection.clearSelection();
      selection.setIsMultiSelect(false);
      bulkOps.finishOperation();
      toast.success(`Added ${selection.selectedIds.length} avatar(s) to collection`);
      await refetchCollections();
    } catch (error) {
      console.error('Failed to add avatars to collection:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to add avatars to collection');
    } finally {
      bulkOps.reset();
    }
  }, [selection, bulkOps, toast, refetchCollections]);

  const handleCreateCollection = useCallback(async (data: {
    name: string;
    description: string;
    tags: string[];
  }) => {
    if (!profile) return;

    try {
      const newCollection = await collectionStorageService.createCollection({
        user_id: profile.id,
        name: data.name,
        description: data.description || null,
        is_public: false,
        tags: data.tags.length > 0 ? data.tags : undefined,
      });

      // If avatars are selected, add them to the new collection
      if (selection.selectedIds.length > 0) {
        await collectionStorageService.addAvatarsToCollection(newCollection.id, selection.selectedIds);
        selection.clearSelection();
        selection.setIsMultiSelect(false);
      }

      await refetchCollections();
      setShowCreateCollectionModal(false);
      toast.success('Collection created successfully');
    } catch (error) {
      console.error('Failed to create collection:', error);
      toast.error('Failed to create collection');
      throw error;
    }
  }, [profile, selection, refetchCollections, toast]);

  return (
    <div className="max-w-7xl mx-auto px-6 py-8">
      {/* Header */}
      <VaultHeader avatarCount={avatars.length} />

      {/* Toolbar */}
      <VaultToolbar
        viewMode={filters.viewMode}
        onViewModeChange={filters.setViewMode}
        searchQuery={filters.viewMode === 'collections' ? filters.searchQuery : undefined}
        onSearchChange={filters.setSearchQuery}
        searchPlaceholder="Search collections..."
        privacyFilter={filters.viewMode === 'grid' ? filters.privacyFilter : undefined}
        onPrivacyFilterChange={filters.setPrivacyFilter}
        collectionSort={filters.collectionSort}
        onCollectionSortChange={filters.setCollectionSort}
        showCollectionFilters={filters.viewMode === 'collections'}
        isMultiSelect={selection.isMultiSelect}
        onToggleMultiSelect={selection.toggleMultiSelect}
        onCreateCollection={() => setShowCreateCollectionModal(true)}
        onCreateNew={() => router.push('/create')}
        bulkActions={
          selection.selectedCount > 0 && (
            <BulkActionsBar
              selectedCount={selection.selectedCount}
              bulkState={bulkOps.state}
              collections={collections}
              onEdit={handleEdit}
              onDelete={handleDelete}
              onSaveToCollection={handleSaveToCollection}
              onCreateCollection={() => {
                setShowCreateCollectionModal(true);
              }}
            />
          )
        }
      />

      {/* Content */}
      {filters.viewMode === 'collections' ? (
        collectionsLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="bg-surface-50 border border-white/[0.06] rounded-2xl p-4">
                <div className="aspect-video bg-surface-100 rounded-lg skeleton mb-4" />
                <div className="h-4 bg-surface-100 rounded skeleton mb-2" />
                <div className="h-3 bg-surface-100 rounded skeleton w-2/3" />
              </div>
            ))}
          </div>
        ) : collections.length === 0 ? (
          <EmptyState
            icon={<span className="text-4xl">🗂️</span>}
            title="No collections yet"
            description="Create your first collection to organize avatars into curated sets."
            action={{
              label: 'Create Collection',
              onClick: () => setShowCreateCollectionModal(true),
            }}
            secondaryAction={{
              label: 'Browse Grid View',
              onClick: () => filters.setViewMode('grid'),
            }}
          />
        ) : (
          <CollectionGrid
            collections={collections}
            collectionAvatarsMap={collectionAvatarsMap}
            onRefetch={refetchCollections}
            onCreateNew={() => setShowCreateCollectionModal(true)}
          />
        )
      ) : (
        avatarsLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {[...Array(10)].map((_, i) => (
              <div key={i} className="aspect-square skeleton rounded-xl" />
            ))}
          </div>
        ) : filteredAvatars.length === 0 ? (
          <EmptyState
            icon={<span className="text-4xl grayscale opacity-50">🖼️</span>}
            title={filters.privacyFilter === 'all' ? 'Your vault is empty' : `No ${filters.privacyFilter} avatars`}
            description={
              filters.privacyFilter === 'all'
                ? 'Create your first avatar to get started!'
                : `You don't have any ${filters.privacyFilter} avatars yet`
            }
            action={
              filters.privacyFilter === 'all'
                ? {
                    label: 'Create Avatar',
                    onClick: () => router.push('/create'),
                  }
                : undefined
            }
          />
        ) : (
          <AvatarGrid
            avatars={filteredAvatars}
            selectedIds={selection.selectedIds}
            isMultiSelect={selection.isMultiSelect}
            onAvatarClick={(avatar) => router.push(`/studio?id=${avatar.id}`)}
            onToggleSelect={selection.toggleSelect}
          />
        )
      )}

      {/* Selected preview panel */}
      {selection.selectedCount === 1 && selectedAvatars[0] && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="fixed bottom-6 left-1/2 -translate-x-1/2 p-4 bg-surface-50 border border-white/10 rounded-2xl shadow-2xl flex items-center gap-4 max-w-lg"
        >
          <img
            src={selectedAvatars[0].image_url}
            alt={selectedAvatars[0].prompt}
            className="w-16 h-16 rounded-lg object-cover"
          />
          <div className="flex-1 min-w-0">
            <p className="text-sm text-white truncate">{selectedAvatars[0].prompt}</p>
            <p className="text-xs text-slate-500 mt-1">
              {selectedAvatars[0].is_public ? 'Public' : 'Private'} • {selectedAvatars[0].likes_count} likes
            </p>
          </div>
          <Button onClick={handleEdit} size="sm">
            Edit
          </Button>
        </motion.div>
      )}

      {/* Create Collection Modal */}
      <CollectionFormModal
        isOpen={showCreateCollectionModal}
        onClose={() => setShowCreateCollectionModal(false)}
        onSubmit={handleCreateCollection}
        title="Create new collection"
      />
    </div>
  );
}
