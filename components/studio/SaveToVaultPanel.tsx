'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/components/providers/AuthProvider';
import { useCollections } from '@/hooks/use-collections';
import { collectionStorageService, avatarStorageService } from '@/lib/supabase/storage';
import { useToast } from '@/lib/stores/ui-store';
import { CollectionFormModal } from '@/components/vault/CollectionFormModal';
import { Button } from '@/components/ui/Button';
import type { Avatar } from '@/types/avatar';
import type { Collection } from '@/types/database';

interface SaveToVaultPanelProps {
  avatars: Avatar[];
  onSuccess?: () => void;
  onReloadAvatars?: () => Promise<void>;
}

/**
 * Panel for saving studio avatars to collections in the vault
 */
export const SaveToVaultPanel: React.FC<SaveToVaultPanelProps> = ({
  avatars,
  onSuccess,
  onReloadAvatars,
}) => {
  const { user } = useAuth();
  const toast = useToast();
  const { collections, isLoading: collectionsLoading, refetch: refetchCollections } = useCollections({
    userId: user?.id,
    enabled: !!user?.id,
  });
  
  const [selectedCollectionId, setSelectedCollectionId] = useState<string>('');
  const [isSaving, setIsSaving] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [isCreatingCollection, setIsCreatingCollection] = useState(false);

  // Ensure avatars are saved to database before adding to collection
  const ensureAvatarsInDatabase = async (avatars: Avatar[]): Promise<string[]> => {
    if (!user?.id) {
      throw new Error('User must be authenticated to save to vault');
    }

    if (avatars.length === 0) {
      return [];
    }

    const dbAvatarIds: string[] = [];

    try {
      // Fetch all user avatars once for matching
      const userAvatars = await avatarStorageService.getUserAvatars(user.id);
      
      // Create a map for quick lookup by prompt and approximate timestamp
      const avatarMap = new Map<string, string>();
      userAvatars.forEach((dbAvatar) => {
        const key = `${dbAvatar.prompt}:${Math.floor(new Date(dbAvatar.created_at).getTime() / 60000)}`; // Round to minute
        if (!avatarMap.has(key)) {
          avatarMap.set(key, dbAvatar.id);
        }
      });

      // Process each avatar
      for (const avatar of avatars) {
        try {
          const key = `${avatar.prompt}:${Math.floor(avatar.createdAt / 60000)}`; // Round to minute
          const existingId = avatarMap.get(key);

          if (existingId) {
            dbAvatarIds.push(existingId);
          } else {
            // Create new avatar in database
            const dbAvatar = await avatarStorageService.createAvatar(
              avatar.imageData,
              avatar.prompt,
              user.id,
              true, // isPublic
              avatar.parentId
            );
            dbAvatarIds.push(dbAvatar.id);
            // Add to map for potential future matches in this batch
            avatarMap.set(key, dbAvatar.id);
          }
        } catch (error) {
          console.error(`Failed to save avatar ${avatar.id} to database:`, error);
          // Continue with other avatars even if one fails
        }
      }
    } catch (error) {
      console.error('Failed to fetch user avatars:', error);
      // Fallback: try to create all avatars
      for (const avatar of avatars) {
        try {
          const dbAvatar = await avatarStorageService.createAvatar(
            avatar.imageData,
            avatar.prompt,
            user.id,
            true,
            avatar.parentId
          );
          dbAvatarIds.push(dbAvatar.id);
        } catch (err) {
          console.error(`Failed to create avatar ${avatar.id}:`, err);
        }
      }
    }

    return dbAvatarIds;
  };

  const handleSaveToCollection = async () => {
    if (!selectedCollectionId || avatars.length === 0 || !user?.id) {
      return;
    }

    setIsSaving(true);
    try {
      // First ensure all avatars are in the database
      const dbAvatarIds = await ensureAvatarsInDatabase(avatars);
      
      if (dbAvatarIds.length === 0) {
        throw new Error('Failed to save avatars to database');
      }

      // Add avatars to collection
      await collectionStorageService.addAvatarsToCollection(selectedCollectionId, dbAvatarIds);
      
      toast.success(`Added ${dbAvatarIds.length} avatar(s) to collection`);
      await refetchCollections();
      // Reload avatars to ensure state is in sync
      if (onReloadAvatars) {
        await onReloadAvatars();
      }
      onSuccess?.();
    } catch (error) {
      console.error('Failed to save avatars to collection:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to save avatars to collection');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCreateCollection = async (data: {
    name: string;
    description: string;
    tags: string[];
    isPublic?: boolean;
  }) => {
    if (!user?.id) return;

    setIsCreatingCollection(true);
    try {
      const newCollection = await collectionStorageService.createCollection({
        user_id: user.id,
        name: data.name,
        description: data.description || null,
        is_public: data.isPublic ?? false,
        tags: data.tags.length > 0 ? data.tags : undefined,
      });

      // Add avatars to the new collection
      if (avatars.length > 0) {
        const dbAvatarIds = await ensureAvatarsInDatabase(avatars);
        if (dbAvatarIds.length > 0) {
          await collectionStorageService.addAvatarsToCollection(newCollection.id, dbAvatarIds);
        }
      }

      await refetchCollections();
      setSelectedCollectionId(newCollection.id);
      setShowCreateModal(false);
      toast.success('Collection created and avatars added');
      // Reload avatars to ensure state is in sync
      if (onReloadAvatars) {
        await onReloadAvatars();
      }
      onSuccess?.();
    } catch (error) {
      console.error('Failed to create collection:', error);
      toast.error('Failed to create collection');
      throw error;
    } finally {
      setIsCreatingCollection(false);
    }
  };

  if (!user) {
    return (
      <div className="bg-slate-800/60 backdrop-blur-md border border-slate-700/60 rounded-2xl p-6 text-center">
        <p className="text-sm text-slate-400 mb-3">Sign in to save avatars to your vault</p>
        <Button 
          variant="secondary" 
          onClick={() => window.location.href = '/login'}
          className="text-xs"
        >
          Sign In
        </Button>
      </div>
    );
  }

  return (
    <>
      <div className="bg-slate-800/60 backdrop-blur-md border border-slate-700/60 rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider">Save to Vault</h3>
          <span className="text-xs text-slate-400">{avatars.length} selected</span>
        </div>

        {collectionsLoading ? (
          <div className="text-center py-4">
            <p className="text-xs text-slate-400">Loading collections...</p>
          </div>
        ) : collections.length === 0 ? (
          <div className="text-center py-4 space-y-3">
            <p className="text-xs text-slate-400">No collections yet</p>
            <Button
              variant="secondary"
              onClick={() => setShowCreateModal(true)}
              className="text-xs w-full"
            >
              Create Collection
            </Button>
          </div>
        ) : (
          <>
            <div className="space-y-2">
              <label className="block text-xs font-medium text-slate-300 mb-2">
                Select Collection
              </label>
              <select
                value={selectedCollectionId}
                onChange={(e) => setSelectedCollectionId(e.target.value)}
                className="w-full px-3 py-2 bg-slate-900/50 border border-slate-700/50 rounded-lg text-sm text-white focus:outline-none focus:ring-2 focus:ring-accent/50 focus:border-accent"
                disabled={isSaving}
              >
                <option value="">Choose a collection...</option>
                {collections.map((collection) => (
                  <option key={collection.id} value={collection.id}>
                    {collection.name} ({collection.avatar_count} avatars)
                  </option>
                ))}
              </select>
            </div>

            <div className="flex gap-2">
              <Button
                variant="primary"
                onClick={handleSaveToCollection}
                disabled={!selectedCollectionId || isSaving || avatars.length === 0}
                isLoading={isSaving}
                className="flex-1 text-xs"
              >
                Save to Collection
              </Button>
              <Button
                variant="secondary"
                onClick={() => setShowCreateModal(true)}
                disabled={isSaving}
                className="text-xs px-3"
                title="Create new collection"
              >
                +
              </Button>
            </div>
          </>
        )}
      </div>

      <CollectionFormModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSubmit={handleCreateCollection}
        isLoading={isCreatingCollection}
        title="Create Collection & Save Avatars"
      />
    </>
  );
};

