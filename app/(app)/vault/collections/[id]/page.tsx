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
import type { DBAvatar, Collection } from '@/types/database';

export default function CollectionDetailPage() {
  const router = useRouter();
  const params = useParams();
  const { profile } = useAuth();
  const toast = useToast();
  
  const collectionId = params.id as string;
  
  const [collection, setCollection] = useState<Collection | null>(null);
  const [avatars, setAvatars] = useState<DBAvatar[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isMultiSelect, setIsMultiSelect] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteAvatars, setDeleteAvatars] = useState(false);
  
  // Edit form state
  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editIsPublic, setEditIsPublic] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const loadCollection = async () => {
      if (!profile || !collectionId) return;

      try {
        const data = await collectionStorageService.getCollectionWithAvatars(collectionId);
        if (!data) {
          toast.error('Collection not found');
          router.push('/vault');
          return;
        }

        // Check if user owns this collection
        if (data.collection.user_id !== profile.id) {
          toast.error('You do not have permission to view this collection');
          router.push('/vault');
          return;
        }

        setCollection(data.collection);
        setAvatars(data.avatars);
        setEditName(data.collection.name);
        setEditDescription(data.collection.description || '');
        setEditIsPublic(data.collection.is_public);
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

  const handleEdit = async () => {
    if (!collection || !editName.trim()) return;

    setIsSaving(true);
    try {
      const updated = await collectionStorageService.updateCollection(collection.id, {
        name: editName.trim(),
        description: editDescription.trim() || null,
        is_public: editIsPublic,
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

    try {
      for (const avatarId of selectedIds) {
        await collectionStorageService.removeAvatarFromCollection(collectionId, avatarId);
      }
      setAvatars(prev => prev.filter(a => !selectedIds.includes(a.id)));
      setSelectedIds([]);
      setIsMultiSelect(false);
      toast.success(`Removed ${selectedIds.length} avatar(s) from collection`);
      
      // Refresh collection to update count
      const data = await collectionStorageService.getCollectionWithAvatars(collectionId);
      if (data) {
        setCollection(data.collection);
        setAvatars(data.avatars);
      }
    } catch (error) {
      console.error('Failed to remove avatars:', error);
      toast.error('Failed to remove avatars from collection');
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

      {/* Toolbar */}
      <div className="flex items-center justify-between mb-6 p-4 bg-surface-50 border border-white/[0.06] rounded-xl">
        <div className="flex items-center gap-3">
          <h2 className="text-lg font-semibold text-white">Avatars in Collection</h2>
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
            >
              Remove ({selectedIds.length})
            </Button>
          )}
        </div>
      </div>

      {/* Avatars Grid */}
      {avatars.length === 0 ? (
        <div className="text-center py-20 bg-surface-50 border border-dashed border-white/10 rounded-2xl">
          <div className="w-20 h-20 mx-auto mb-4 rounded-2xl bg-surface-100 flex items-center justify-center">
            <span className="text-4xl">🖼️</span>
          </div>
          <h3 className="text-xl font-semibold text-white mb-2">No avatars in this collection</h3>
          <p className="text-slate-500 mb-6">
            Add avatars from your vault to get started.
          </p>
          <Button onClick={() => router.push('/vault')}>
            Go to Vault
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {avatars.map((avatar, i) => {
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

                {/* Hover overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
                  <div className="absolute bottom-3 inset-x-3">
                    <p className="text-xs text-white line-clamp-2">{avatar.prompt}</p>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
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
    </div>
  );
}

