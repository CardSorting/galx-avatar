'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { useAuth } from '@/components/providers/AuthProvider';
import { Button } from '@/components/ui/Button';
import { avatarStorageService, collectionStorageService } from '@/lib/supabase/storage';
import { Modal } from '@/components/ui/Modal';
import { CollectionThumbnail } from '@/components/avatar/CollectionThumbnail';
import { CollectionTags } from '@/components/avatar/CollectionTags';
import { CollectionQuickActions } from '@/components/avatar/CollectionQuickActions';
import { useToast } from '@/lib/stores/ui-store';
import type { DBAvatar, Collection } from '@/types/database';

export default function VaultPage() {
  const router = useRouter();
  const { profile } = useAuth();
  const toast = useToast();
  
  const [avatars, setAvatars] = useState<DBAvatar[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isMultiSelect, setIsMultiSelect] = useState(false);
  const [filter, setFilter] = useState<'all' | 'public' | 'private'>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'collections'>('grid');
  const [collections, setCollections] = useState<Collection[]>([]);
  const [collectionsLoading, setCollectionsLoading] = useState(true);
  const [collectionAvatarsMap, setCollectionAvatarsMap] = useState<Record<string, DBAvatar[]>>({});
  const [showCreateCollectionModal, setShowCreateCollectionModal] = useState(false);
  const [creatingCollection, setCreatingCollection] = useState(false);
  const [newCollectionName, setNewCollectionName] = useState('');
  const [newCollectionDescription, setNewCollectionDescription] = useState('');
  const [newCollectionTags, setNewCollectionTags] = useState<string[]>([]);
  const [showSaveToCollectionMenu, setShowSaveToCollectionMenu] = useState(false);
  
  // Search and filter state
  const [collectionSearch, setCollectionSearch] = useState('');
  const [collectionFilter, setCollectionFilter] = useState<'all' | 'public' | 'private'>('all');
  const [collectionSortBy, setCollectionSortBy] = useState<'name' | 'created_at' | 'updated_at' | 'avatar_count' | 'order_index'>('order_index');
  const [collectionSortOrder, setCollectionSortOrder] = useState<'asc' | 'desc'>('asc');
  
  // Bulk operations state
  const [isDeleting, setIsDeleting] = useState(false);
  const [isSavingToCollection, setIsSavingToCollection] = useState(false);
  const [operationProgress, setOperationProgress] = useState({ current: 0, total: 0 });

  useEffect(() => {
    const loadAvatars = async () => {
      if (!profile) return;

      try {
        const data = await avatarStorageService.getUserAvatars(profile.id);
        setAvatars(data);
      } catch (error) {
        console.error('Failed to load avatars:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadAvatars();
  }, [profile]);

  useEffect(() => {
    const loadCollections = async () => {
      if (!profile) return;

      try {
        setCollectionsLoading(true);
        const filterOptions = collectionFilter === 'all' 
          ? undefined 
          : { isPublic: collectionFilter === 'public' };
        
        const data = await collectionStorageService.getUserCollections(profile.id, {
          search: collectionSearch || undefined,
          filter: filterOptions,
          sortBy: collectionSortBy,
          sortOrder: collectionSortOrder,
        });
        setCollections(data);
        
        // Load avatars for each collection to generate thumbnails
        const avatarsMap: Record<string, DBAvatar[]> = {};
        for (const collection of data) {
          try {
            const collectionData = await collectionStorageService.getCollectionWithAvatars(collection.id);
            if (collectionData) {
              avatarsMap[collection.id] = collectionData.avatars;
              // Update thumbnail if collection doesn't have one
              if (!collection.cover_url && collectionData.avatars.length > 0) {
                await collectionStorageService.updateCollectionThumbnail(collection.id);
              }
            }
          } catch (error) {
            console.error(`Failed to load avatars for collection ${collection.id}:`, error);
          }
        }
        setCollectionAvatarsMap(avatarsMap);
      } catch (error) {
        console.error('Failed to load collections:', error);
      } finally {
        setCollectionsLoading(false);
      }
    };

    if (viewMode === 'collections' || collections.length === 0) {
      loadCollections();
    }
  }, [profile, viewMode, collectionSearch, collectionFilter, collectionSortBy, collectionSortOrder]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (showSaveToCollectionMenu && !target.closest('.save-to-collection-menu')) {
        setShowSaveToCollectionMenu(false);
      }
    };

    if (showSaveToCollectionMenu) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [showSaveToCollectionMenu]);

  const filteredAvatars = useMemo(() => {
    if (filter === 'all') return avatars;
    return avatars.filter(a => filter === 'public' ? a.is_public : !a.is_public);
  }, [avatars, filter]);

  const toggleSelect = (id: string) => {
    if (isMultiSelect) {
      setSelectedIds(prev => 
        prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
      );
    } else {
      setSelectedIds([id]);
    }
  };

  const handleDelete = async () => {
    if (selectedIds.length === 0) return;
    
    if (!confirm(`Delete ${selectedIds.length} avatar(s)? This cannot be undone.`)) {
      return;
    }

    setIsDeleting(true);
    setOperationProgress({ current: 0, total: selectedIds.length });

    try {
      // Delete with progress tracking
      for (let i = 0; i < selectedIds.length; i++) {
        await avatarStorageService.deleteAvatar(selectedIds[i]);
        setOperationProgress({ current: i + 1, total: selectedIds.length });
      }
      
      setAvatars(prev => prev.filter(a => !selectedIds.includes(a.id)));
      setSelectedIds([]);
      setIsMultiSelect(false);
      toast.success(`Deleted ${selectedIds.length} avatar(s)`);
    } catch (error) {
      console.error('Failed to delete:', error);
      toast.error('Failed to delete avatars');
    } finally {
      setIsDeleting(false);
      setOperationProgress({ current: 0, total: 0 });
    }
  };

  const handleEdit = () => {
    if (selectedIds.length === 1) {
      router.push(`/studio?id=${selectedIds[0]}`);
    }
  };

  const selectedAvatars = useMemo(() =>
    avatars.filter(a => selectedIds.includes(a.id)),
    [avatars, selectedIds]
  );

  const handleCreateCollection = async () => {
    if (!profile || !newCollectionName.trim()) return;

    setCreatingCollection(true);
    try {
      const newCollection = await collectionStorageService.createCollection({
        user_id: profile.id,
        name: newCollectionName.trim(),
        description: newCollectionDescription.trim() || null,
        is_public: false,
        tags: newCollectionTags.length > 0 ? newCollectionTags : undefined,
      });

      // If avatars are selected, add them to the new collection
      if (selectedIds.length > 0) {
        await collectionStorageService.addAvatarsToCollection(newCollection.id, selectedIds);
        setSelectedIds([]);
        setIsMultiSelect(false);
      }

      // Refresh collections to get updated thumbnail
      const filterOptions = collectionFilter === 'all' 
        ? undefined 
        : { isPublic: collectionFilter === 'public' };
      const data = await collectionStorageService.getUserCollections(profile.id, {
        search: collectionSearch || undefined,
        filter: filterOptions,
        sortBy: collectionSortBy,
        sortOrder: collectionSortOrder,
      });
      setCollections(data);
      setShowCreateCollectionModal(false);
      setNewCollectionName('');
      setNewCollectionDescription('');
      setNewCollectionTags([]);
      toast.success('Collection created successfully');
    } catch (error) {
      console.error('Failed to create collection:', error);
      toast.error('Failed to create collection');
    } finally {
      setCreatingCollection(false);
    }
  };

  const handleSaveToCollection = async (collectionId: string) => {
    if (selectedIds.length === 0) return;

    setIsSavingToCollection(true);
    setOperationProgress({ current: 0, total: selectedIds.length });

    try {
      await collectionStorageService.addAvatarsToCollection(collectionId, selectedIds);
      setOperationProgress({ current: selectedIds.length, total: selectedIds.length });
      
      setSelectedIds([]);
      setIsMultiSelect(false);
      setShowSaveToCollectionMenu(false);
      
      // Refresh collections to update counts and thumbnails
      const filterOptions = collectionFilter === 'all' 
        ? undefined 
        : { isPublic: collectionFilter === 'public' };
      const data = await collectionStorageService.getUserCollections(profile!.id, {
        search: collectionSearch || undefined,
        filter: filterOptions,
        sortBy: collectionSortBy,
        sortOrder: collectionSortOrder,
      });
      setCollections(data);
      toast.success(`Added ${selectedIds.length} avatar(s) to collection`);
    } catch (error) {
      console.error('Failed to add avatars to collection:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to add avatars to collection');
    } finally {
      setIsSavingToCollection(false);
      setOperationProgress({ current: 0, total: 0 });
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-8">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-3xl font-display font-bold text-white">Library</h1>
              <span className="text-sm px-2 py-1 bg-accent/20 text-accent border border-accent/30 rounded-full">
                Archive & series
              </span>
            </div>
            <h2 className="text-xl font-semibold text-white">Vault</h2>
          </div>

          <div className="flex items-center gap-3">
            <Button
              onClick={() => router.push('/create')}
              variant="primary"
              leftIcon={
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                </svg>
              }
            >
              Create New
            </Button>
          </div>
        </div>

        <div className="bg-gradient-to-r from-surface-50 to-surface-100 border border-white/[0.06] rounded-2xl p-6">
          <h3 className="text-lg font-semibold text-white mb-2">Organize your work</h3>
          <p className="text-slate-400 text-sm mb-4">
            Revisit prompts, bundle collections, and keep the best sets together.
          </p>
          <div className="flex items-center gap-4 text-sm">
            <span className="text-slate-300 flex items-center gap-2">
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
              </svg>
              Browse collection
            </span>
            <span className="text-slate-300 flex items-center gap-2">
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
              </svg>
              Save
            </span>
            <span className="text-slate-500">• {avatars.length} avatars total</span>
          </div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col gap-4 mb-6">
        {/* Search and filters row */}
        {viewMode === 'collections' && (
          <div className="flex items-center gap-3 p-4 bg-surface-50 border border-white/[0.06] rounded-xl">
            {/* Search bar */}
            <div className="flex-1 relative">
              <input
                type="text"
                value={collectionSearch}
                onChange={(e) => setCollectionSearch(e.target.value)}
                placeholder="Search collections..."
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

            {/* Collection privacy filter */}
            <div className="flex items-center gap-1 border-l border-white/10 pl-3">
              {(['all', 'public', 'private'] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setCollectionFilter(f)}
                  className={`
                    px-3 py-1.5 rounded-lg text-sm font-medium transition-colors
                    ${collectionFilter === f
                      ? 'bg-accent text-surface-DEFAULT'
                      : 'text-slate-400 hover:text-white hover:bg-white/5'
                    }
                  `}
                >
                  {f.charAt(0).toUpperCase() + f.slice(1)}
                </button>
              ))}
            </div>

            {/* Sort dropdown */}
            <div className="relative">
              <select
                value={collectionSortBy}
                onChange={(e) => setCollectionSortBy(e.target.value as any)}
                className="px-3 py-2 bg-surface-100 border border-white/10 rounded-lg text-sm text-white focus:outline-none focus:ring-2 focus:ring-accent/50 focus:border-accent appearance-none pr-8"
              >
                <option value="order_index">Custom Order</option>
                <option value="name">Name</option>
                <option value="created_at">Date Created</option>
                <option value="updated_at">Recently Updated</option>
                <option value="avatar_count">Avatar Count</option>
              </select>
              <div className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none">
                <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </div>
            </div>

            {/* Sort order toggle */}
            <button
              onClick={() => setCollectionSortOrder(collectionSortOrder === 'asc' ? 'desc' : 'asc')}
              className="p-2 bg-surface-100 hover:bg-surface-200 border border-white/10 rounded-lg text-slate-400 hover:text-white transition-colors"
              title={collectionSortOrder === 'asc' ? 'Ascending' : 'Descending'}
            >
              {collectionSortOrder === 'asc' ? (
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
        )}

        {/* Main toolbar */}
        <div className="flex items-center justify-between p-4 bg-surface-50 border border-white/[0.06] rounded-xl">
          {/* View modes and filters */}
          <div className="flex items-center gap-3">
            {/* View toggles */}
            <div className="flex items-center bg-surface-100 rounded-lg p-1">
              <button
                onClick={() => setViewMode('grid')}
                className={`
                  px-3 py-1.5 rounded-md text-sm font-medium transition-colors
                  ${viewMode === 'grid'
                    ? 'bg-accent text-surface-DEFAULT'
                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                  }
                `}
              >
                Grid
              </button>
              <button
                onClick={() => setViewMode('collections')}
                className={`
                  px-3 py-1.5 rounded-md text-sm font-medium transition-colors
                  ${viewMode === 'collections'
                    ? 'bg-accent text-surface-DEFAULT'
                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                  }
                `}
              >
                Collections
              </button>
            </div>

            {/* Privacy filters for grid view */}
            {viewMode === 'grid' && (
              <div className="flex items-center gap-1 border-l border-white/10 pl-3">
                {(['all', 'public', 'private'] as const).map((f) => (
                  <button
                    key={f}
                    onClick={() => setFilter(f)}
                    className={`
                      px-3 py-1.5 rounded-lg text-sm font-medium transition-colors
                      ${filter === f
                        ? 'bg-accent text-surface-DEFAULT'
                        : 'text-slate-400 hover:text-white hover:bg-white/5'
                      }
                    `}
                  >
                    {f.charAt(0).toUpperCase() + f.slice(1)}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2">
          {viewMode === 'grid' && (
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
          )}

          {selectedIds.length > 0 && (
            <>
              <div className="relative save-to-collection-menu">
                <button
                  onClick={() => setShowSaveToCollectionMenu(!showSaveToCollectionMenu)}
                  disabled={isSavingToCollection}
                  className="px-3 py-1.5 bg-surface-100 hover:bg-surface-200 border border-white/10 rounded-lg text-sm font-medium text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSavingToCollection 
                    ? `Saving... (${operationProgress.current}/${operationProgress.total})`
                    : `Save to Collection (${selectedIds.length})`
                  }
                </button>
                {showSaveToCollectionMenu && (
                  <div className="absolute top-full mt-2 right-0 z-20 bg-surface-100 border border-white/10 rounded-lg shadow-xl min-w-48 max-h-64 overflow-y-auto">
                    <div className="p-2">
                      {collections.length === 0 ? (
                        <div className="px-3 py-2 text-sm text-slate-400">
                          No collections yet
                        </div>
                      ) : (
                        collections.map(collection => (
                          <button
                            key={collection.id}
                            onClick={() => handleSaveToCollection(collection.id)}
                            className="w-full text-left px-3 py-2 text-sm text-white hover:bg-surface-200 rounded-md transition-colors"
                          >
                            {collection.name} ({collection.avatar_count} items)
                          </button>
                        ))
                      )}
                      <div className="border-t border-white/10 mt-2 pt-2">
                        <button
                          onClick={() => {
                            setShowSaveToCollectionMenu(false);
                            setShowCreateCollectionModal(true);
                          }}
                          className="w-full text-left px-3 py-2 text-sm text-accent hover:bg-surface-200 rounded-md transition-colors font-medium"
                        >
                          + Create New Collection
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
              <Button onClick={handleEdit} variant="secondary" size="sm" disabled={selectedIds.length !== 1}>
                Edit
              </Button>
              <Button 
                onClick={handleDelete} 
                variant="danger" 
                size="sm"
                disabled={isDeleting}
                isLoading={isDeleting}
              >
                {isDeleting 
                  ? `Deleting... (${operationProgress.current}/${operationProgress.total})`
                  : `Delete (${selectedIds.length})`
                }
              </Button>
            </>
          )}

          <Button onClick={() => setShowCreateCollectionModal(true)} variant="secondary" size="sm">
            + New Collection
          </Button>
          </div>
        </div>
      </div>

      {/* Content */}
      {viewMode === 'collections' ? (
        /* Collections View */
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
          <div className="text-center py-20 bg-surface-50 border border-dashed border-white/10 rounded-2xl">
            <div className="w-20 h-20 mx-auto mb-4 rounded-2xl bg-surface-100 flex items-center justify-center">
              <span className="text-4xl">🗂️</span>
            </div>
            <h3 className="text-xl font-semibold text-white mb-2">No collections yet</h3>
            <p className="text-slate-500 mb-6">
              Create your first collection to organize avatars into curated sets.
            </p>
            <div className="flex gap-3 justify-center">
              <Button onClick={() => setShowCreateCollectionModal(true)}>
                Create Collection
              </Button>
              <Button onClick={() => setViewMode('grid')} variant="secondary">
                Browse Grid View
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {collections.map((collection, i) => (
                <motion.div
                  key={collection.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="bg-surface-50 border border-white/[0.06] rounded-2xl overflow-hidden hover:border-white/20 transition-all group cursor-pointer"
                  onClick={() => router.push(`/vault/collections/${collection.id}`)}
                >
                  <div className="relative">
                    {collectionAvatarsMap[collection.id] ? (
                      <CollectionThumbnail 
                        avatars={collectionAvatarsMap[collection.id]} 
                        className="rounded-t-2xl"
                      />
                    ) : collection.cover_url ? (
                      <div className="aspect-video relative overflow-hidden">
                        <img
                          src={collection.cover_url}
                          alt={collection.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ) : (
                      <div className="aspect-video bg-gradient-to-br from-surface-100 to-surface-200 relative overflow-hidden flex items-center justify-center">
                        <span className="text-6xl opacity-20">🗂️</span>
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent pointer-events-none" />
                    <div className="absolute top-3 left-3">
                      <span className="px-2 py-1 bg-black/50 text-white text-xs rounded-full backdrop-blur-sm">
                        {collection.avatar_count} items
                      </span>
                    </div>
                  </div>
                  <div className="p-4">
                    <div className="flex items-start justify-between mb-2">
                      <h3 className="font-semibold text-white flex-1">{collection.name}</h3>
                      <CollectionQuickActions
                        collection={collection}
                        onEdit={() => router.push(`/vault/collections/${collection.id}`)}
                        onDelete={async () => {
                          if (confirm(`Delete collection "${collection.name}"?`)) {
                            try {
                              await collectionStorageService.deleteCollection(collection.id);
                              toast.success('Collection deleted');
                              // Reload collections
                              const filterOptions = collectionFilter === 'all' 
                                ? undefined 
                                : { isPublic: collectionFilter === 'public' };
                              const data = await collectionStorageService.getUserCollections(profile!.id, {
                                search: collectionSearch || undefined,
                                filter: filterOptions,
                                sortBy: collectionSortBy,
                                sortOrder: collectionSortOrder,
                              });
                              setCollections(data);
                            } catch (error) {
                              console.error('Failed to delete collection:', error);
                              toast.error('Failed to delete collection');
                            }
                          }
                        }}
                        onDuplicate={async () => {
                          try {
                            const newCollection = await collectionStorageService.duplicateCollection(
                              collection.id,
                              `${collection.name} (Copy)`,
                              true
                            );
                            toast.success('Collection duplicated');
                            // Reload collections
                            const filterOptions = collectionFilter === 'all' 
                              ? undefined 
                              : { isPublic: collectionFilter === 'public' };
                            const data = await collectionStorageService.getUserCollections(profile!.id, {
                              search: collectionSearch || undefined,
                              filter: filterOptions,
                              sortBy: collectionSortBy,
                              sortOrder: collectionSortOrder,
                            });
                            setCollections(data);
                          } catch (error) {
                            console.error('Failed to duplicate collection:', error);
                            toast.error('Failed to duplicate collection');
                          }
                        }}
                        onSetCover={() => router.push(`/vault/collections/${collection.id}`)}
                        onShare={() => {
                          if (collection.is_public) {
                            navigator.clipboard.writeText(`${window.location.origin}/vault/collections/${collection.id}`);
                            toast.success('Collection link copied to clipboard');
                          } else {
                            toast.error('Collection must be public to share');
                          }
                        }}
                        onExport={async () => {
                          try {
                            const data = await collectionStorageService.exportCollection(collection.id);
                            const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
                            const url = URL.createObjectURL(blob);
                            const a = document.createElement('a');
                            a.href = url;
                            a.download = `${collection.name.replace(/\s+/g, '_')}_export.json`;
                            document.body.appendChild(a);
                            a.click();
                            document.body.removeChild(a);
                            URL.revokeObjectURL(url);
                            toast.success('Collection exported');
                          } catch (error) {
                            console.error('Failed to export collection:', error);
                            toast.error('Failed to export collection');
                          }
                        }}
                      >
                        <></>
                      </CollectionQuickActions>
                    </div>
                    {collection.description && (
                      <p className="text-sm text-slate-400 mb-2 line-clamp-2">{collection.description}</p>
                    )}
                    {collection.tags && collection.tags.length > 0 && (
                      <div className="mb-3">
                        <CollectionTags tags={collection.tags} onTagsChange={() => {}} editable={false} />
                      </div>
                    )}
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span>Created {new Date(collection.created_at).toLocaleDateString()}</span>
                      {collection.is_public && (
                        <span className="px-2 py-0.5 bg-green-500/20 text-green-400 rounded-full">
                          Public
                        </span>
                      )}
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>

            {/* Create new collection card */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-surface-50 border border-dashed border-white/20 rounded-2xl p-8 hover:border-accent/40 transition-all group cursor-pointer"
              onClick={() => setShowCreateCollectionModal(true)}
            >
              <div className="w-20 h-20 mx-auto mb-4 rounded-2xl bg-accent/10 flex items-center justify-center group-hover:bg-accent/20 transition-colors">
                <span className="text-4xl">✨</span>
              </div>
              <h3 className="text-xl font-semibold text-white text-center mb-2">Create new collection</h3>
              <p className="text-slate-400 text-center">Organize your avatars into curated sets</p>
            </motion.div>
          </div>
        )
      ) : (
        /* Grid View */
        <>
          {isLoading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {[...Array(10)].map((_, i) => (
                <div key={i} className="aspect-square skeleton rounded-xl" />
              ))}
            </div>
          ) : filteredAvatars.length === 0 ? (
            <div className="text-center py-20 bg-surface-50 border border-dashed border-white/10 rounded-2xl">
              <div className="w-20 h-20 mx-auto mb-4 rounded-2xl bg-surface-100 flex items-center justify-center">
                <span className="text-4xl grayscale opacity-50">🖼️</span>
              </div>
              <h3 className="text-xl font-semibold text-white mb-2">
                {filter === 'all' ? 'Your vault is empty' : `No ${filter} avatars`}
              </h3>
              <p className="text-slate-500 mb-6">
                {filter === 'all'
                  ? 'Create your first avatar to get started!'
                  : `You don't have any ${filter} avatars yet`
                }
              </p>
              {filter === 'all' && (
                <Button onClick={() => router.push('/create')}>
                  Create Avatar
                </Button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {filteredAvatars.map((avatar, i) => {
                const isSelected = selectedIds.includes(avatar.id);

                return (
                  <motion.div
                    key={avatar.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.03 }}
                    onClick={() => toggleSelect(avatar.id)}
                    className={`
                      relative aspect-square rounded-xl overflow-hidden bg-surface-100
                      border cursor-pointer group transition-all duration-300
                      ${isSelected
                        ? 'border-accent ring-2 ring-accent/30'
                        : 'border-white/[0.06] hover:border-white/[0.12]'
                      }
                    `}
                  >
                    <img
                      src={avatar.image_url}
                      alt={avatar.prompt}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />

                    {/* Selection checkbox */}
                    {isMultiSelect && (
                      <div className={`
                        absolute top-3 left-3 w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-all
                        ${isSelected
                          ? 'bg-accent border-accent'
                          : 'bg-black/50 border-white/50'
                        }
                      `}>
                        {isSelected && (
                          <svg className="w-4 h-4 text-surface-DEFAULT" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                          </svg>
                        )}
                      </div>
                    )}

                    {/* Privacy badge */}
                    <div className="absolute top-3 right-3">
                      <span className={`
                        px-2 py-0.5 rounded text-[10px] font-medium backdrop-blur-sm
                        ${avatar.is_public
                          ? 'bg-green-500/20 text-green-400 border border-green-500/30'
                          : 'bg-slate-500/20 text-slate-400 border border-slate-500/30'
                        }
                      `}>
                        {avatar.is_public ? 'Public' : 'Private'}
                      </span>
                    </div>

                    {/* Hover overlay */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
                      <div className="absolute bottom-3 inset-x-3">
                        <p className="text-xs text-white line-clamp-2">{avatar.prompt}</p>
                        <div className="flex items-center gap-2 mt-2 text-xs text-slate-400">
                          <span className="flex items-center gap-1">
                            <svg className="w-3 h-3" viewBox="0 0 24 24" fill="currentColor">
                              <path d="M11.645 20.91l-.007-.003-.022-.012a15.247 15.247 0 01-.383-.218 25.18 25.18 0 01-4.244-3.17C4.688 15.36 2.25 12.174 2.25 8.25 2.25 5.322 4.714 3 7.688 3A5.5 5.5 0 0112 5.052 5.5 5.5 0 0116.313 3c2.973 0 5.437 2.322 5.437 5.25 0 3.925-2.438 7.111-4.739 9.256a25.175 25.175 0 01-4.244 3.17 15.247 15.247 0 01-.383.219l-.022.012-.007.004-.003.001a.752.752 0 01-.704 0l-.003-.001z" />
                            </svg>
                            {avatar.likes_count}
                          </span>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Selected preview panel */}
      {selectedIds.length === 1 && selectedAvatars[0] && (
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
      <Modal
        isOpen={showCreateCollectionModal}
        onClose={() => {
          setShowCreateCollectionModal(false);
          setNewCollectionName('');
          setNewCollectionDescription('');
          setNewCollectionTags([]);
        }}
        title="Create new collection"
      >
        <div className="space-y-6">
          <div>
            <label htmlFor="collection-name" className="block text-sm font-medium text-white mb-2">
              Collection name
            </label>
            <input
              id="collection-name"
              type="text"
              value={newCollectionName}
              onChange={(e) => setNewCollectionName(e.target.value)}
              placeholder="Enter collection name..."
              className="w-full px-4 py-3 bg-surface-100 border border-white/10 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-accent/50 focus:border-accent transition-all"
            />
          </div>

          <div>
            <label htmlFor="collection-description" className="block text-sm font-medium text-white mb-2">
              Description (optional)
            </label>
            <textarea
              id="collection-description"
              value={newCollectionDescription}
              onChange={(e) => setNewCollectionDescription(e.target.value)}
              placeholder="Describe this collection..."
              rows={3}
              className="w-full px-4 py-3 bg-surface-100 border border-white/10 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-accent/50 focus:border-accent transition-all resize-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-white mb-2">
              Tags (optional)
            </label>
            <CollectionTags
              tags={newCollectionTags}
              onTagsChange={setNewCollectionTags}
              editable={true}
            />
            <p className="text-xs text-slate-400 mt-2">
              Add tags to organize and categorize your collection
            </p>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
            <Button
              onClick={() => {
                setShowCreateCollectionModal(false);
                setNewCollectionName('');
                setNewCollectionDescription('');
              }}
              variant="ghost"
            >
              Cancel
            </Button>
            <Button
              onClick={handleCreateCollection}
              disabled={!newCollectionName.trim() || creatingCollection}
              isLoading={creatingCollection}
            >
              Create Collection
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
