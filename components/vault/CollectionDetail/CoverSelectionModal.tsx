'use client';

import React, { useCallback } from 'react';
import { Modal } from '@/components/ui/Modal';
import { collectionStorageService } from '@/lib/supabase/storage';
import { useToast } from '@/lib/stores/ui-store';
import type { DBAvatar, Collection } from '@/types/database';

interface CoverSelectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  collection: Collection;
  avatars: DBAvatar[];
  onCoverUpdated: () => Promise<void>;
}

/**
 * Modal for selecting a cover image for a collection
 */
const CoverSelectionModalComponent: React.FC<CoverSelectionModalProps> = ({
  isOpen,
  onClose,
  collection,
  avatars,
  onCoverUpdated,
}) => {
  const toast = useToast();

  const handleSetCover = useCallback(async (avatarId: string) => {
    try {
      await collectionStorageService.setCollectionCover(collection.id, avatarId);
      await onCoverUpdated();
      onClose();
      toast.success('Cover image updated');
    } catch (error) {
      console.error('Failed to set cover:', error);
      toast.error('Failed to set cover image');
    }
  }, [collection.id, onCoverUpdated, onClose, toast]);

  const handleClearCover = useCallback(async () => {
    try {
      await collectionStorageService.clearCollectionCover(collection.id);
      await onCoverUpdated();
      toast.success('Cover image cleared');
    } catch (error) {
      console.error('Failed to clear cover:', error);
      toast.error('Failed to clear cover image');
    }
  }, [collection.id, onCoverUpdated, toast]);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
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
              onClick={handleClearCover}
              className="text-sm text-red-400 hover:text-red-300"
            >
              Clear cover image (use auto-generated)
            </button>
          </div>
        )}
      </div>
    </Modal>
  );
};

export const CoverSelectionModal = React.memo(CoverSelectionModalComponent);

