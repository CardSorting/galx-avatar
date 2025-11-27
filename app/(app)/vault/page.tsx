'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { useAuth } from '@/components/providers/AuthProvider';
import { Button } from '@/components/ui/Button';
import { avatarStorageService, collectionStorageService } from '@/lib/supabase/storage';
import { Modal } from '@/components/ui/Modal';
import { CollectionThumbnail } from '@/components/avatar/CollectionThumbnail';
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
  const [showSaveToCollectionMenu, setShowSaveToCollectionMenu] = useState(false);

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
        const data = await collectionStorageService.getUserCollections(profile.id);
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
  }, [profile, viewMode]);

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

    try {
      await avatarStorageService.deleteAvatars(selectedIds);
      setAvatars(prev => prev.filter(a => !selectedIds.includes(a.id)));
      setSelectedIds([]);
      toast.success(`Deleted ${selectedIds.length} avatar(s)`);
    } catch (error) {
      console.error('Failed to delete:', error);
      toast.error('Failed to delete avatars');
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
      });

      // If avatars are selected, add them to the new collection
      if (selectedIds.length > 0) {
        await collectionStorageService.addAvatarsToCollection(newCollection.id, selectedIds);
        setSelectedIds([]);
        setIsMultiSelect(false);
      }

      // Refresh collections to get updated thumbnail
      const data = await collectionStorageService.getUserCollections(profile.id);
      setCollections(data);
      setShowCreateCollectionModal(false);
      setNewCollectionName('');
      setNewCollectionDescription('');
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

    try {
      await collectionStorageService.addAvatarsToCollection(collectionId, selectedIds);
      setSelectedIds([]);
      setIsMultiSelect(false);
      setShowSaveToCollectionMenu(false);
      // Refresh collections to update counts and thumbnails
      const data = await collectionStorageService.getUserCollections(profile!.id);
      setCollections(data);
      toast.success(`Added ${selectedIds.length} avatar(s) to collection`);
    } catch (error) {
      console.error('Failed to add avatars to collection:', error);
      toast.error('Failed to add avatars to collection');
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
      <div className="flex items-center justify-between mb-6 p-4 bg-surface-50 border border-white/[0.06] rounded-xl">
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

          {/* Privacy filters */}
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
                  className="px-3 py-1.5 bg-surface-100 hover:bg-surface-200 border border-white/10 rounded-lg text-sm font-medium text-white transition-colors"
                >
                  Save to Collection ({selectedIds.length})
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
              <Button onClick={handleDelete} variant="danger" size="sm">
                Delete ({selectedIds.length})
              </Button>
            </>
          )}

          <Button onClick={() => setShowCreateCollectionModal(true)} variant="secondary" size="sm">
            + New Collection
          </Button>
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
                    <h3 className="font-semibold text-white mb-1">{collection.name}</h3>
                    {collection.description && (
                      <p className="text-sm text-slate-400 mb-3 line-clamp-2">{collection.description}</p>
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
