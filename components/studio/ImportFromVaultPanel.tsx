'use client';

import React, { useState } from 'react';
import { useAuth } from '@/components/providers/AuthProvider';
import { useCollections } from '@/hooks/use-collections';
import { collectionStorageService } from '@/lib/supabase/storage';
import { useToast } from '@/lib/stores/ui-store';
import { Button } from '@/components/ui/Button';

interface ImportFromVaultPanelProps {
  onImport: (avatarIds: string[]) => Promise<unknown>;
  isImporting?: boolean;
}

/**
 * Panel for importing avatars from vault/collections into studio
 */
export const ImportFromVaultPanel: React.FC<ImportFromVaultPanelProps> = ({
  onImport,
  isImporting = false,
}) => {
  const { user } = useAuth();
  const toast = useToast();
  const { collections, isLoading: collectionsLoading } = useCollections({
    userId: user?.id,
    enabled: !!user?.id,
  });
  
  const [selectedCollectionId, setSelectedCollectionId] = useState<string>('');
  const [isLoadingAvatars, setIsLoadingAvatars] = useState(false);

  const handleImportFromCollection = async () => {
    if (!selectedCollectionId || !user?.id) return;

    setIsLoadingAvatars(true);
    try {
      const { avatars } = await collectionStorageService.getCollectionAvatars(selectedCollectionId);
      if (avatars.length === 0) {
        toast.error('Collection is empty');
        return;
      }

      const avatarIds = avatars.map(a => a.id);
      await onImport(avatarIds);
      toast.success(`Imported ${avatarIds.length} avatar(s) from collection`);
      setSelectedCollectionId('');
    } catch (error) {
      console.error('Failed to import from collection:', error);
      toast.error('Failed to import avatars from collection');
    } finally {
      setIsLoadingAvatars(false);
    }
  };

  const handleImportAll = async () => {
    if (!user?.id) return;

    try {
      // Empty array signals "import all" - parent should handle this
      await onImport([]);
      // Success toast will be shown by parent
    } catch (error) {
      console.error('Failed to import all avatars:', error);
      toast.error('Failed to import avatars');
    }
  };

  if (!user) {
    return (
      <div className="bg-slate-800/60 backdrop-blur-md border border-slate-700/60 rounded-2xl p-6 text-center">
        <p className="text-sm text-slate-400 mb-3">Sign in to import avatars from vault</p>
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
    <div className="bg-slate-800/60 backdrop-blur-md border border-slate-700/60 rounded-2xl p-6 space-y-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-bold text-white uppercase tracking-wider">Import from Vault</h3>
      </div>

      {collectionsLoading ? (
        <div className="text-center py-4">
          <p className="text-xs text-slate-400">Loading collections...</p>
        </div>
      ) : (
        <>
          <div className="space-y-2">
            <label className="block text-xs font-medium text-slate-300 mb-2">
              Import from Collection
            </label>
            <select
              value={selectedCollectionId}
              onChange={(e) => setSelectedCollectionId(e.target.value)}
              className="w-full px-3 py-2 bg-slate-900/50 border border-slate-700/50 rounded-lg text-sm text-white focus:outline-none focus:ring-2 focus:ring-accent/50 focus:border-accent"
              disabled={isImporting || isLoadingAvatars}
            >
              <option value="">Choose a collection...</option>
              {collections.map((collection) => (
                <option key={collection.id} value={collection.id}>
                  {collection.name} ({collection.avatar_count} avatars)
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-2">
            <Button
              variant="primary"
              onClick={handleImportFromCollection}
              disabled={!selectedCollectionId || isImporting || isLoadingAvatars}
              isLoading={isLoadingAvatars}
              className="w-full text-xs"
            >
              {isLoadingAvatars ? 'Loading...' : 'Import Collection'}
            </Button>
            <Button
              variant="secondary"
              onClick={handleImportAll}
              disabled={isImporting}
              isLoading={isImporting}
              className="w-full text-xs"
            >
              Import All from Vault
            </Button>
          </div>
        </>
      )}
    </div>
  );
};

