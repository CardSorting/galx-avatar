'use client';

import React, { useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';

interface DeleteCollectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;
  collectionName: string;
}

/**
 * Modal for confirming collection deletion
 */
export const DeleteCollectionModal: React.FC<DeleteCollectionModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  collectionName,
}) => {
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteAvatars, setDeleteAvatars] = useState(false);

  const handleConfirm = async () => {
    setIsDeleting(true);
    try {
      await onConfirm();
    } catch (error) {
      // Error handling is done in the parent component
    } finally {
      setIsDeleting(false);
      setDeleteAvatars(false);
      onClose();
    }
  };

  const handleClose = () => {
    if (!isDeleting) {
      setDeleteAvatars(false);
      onClose();
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Delete Collection"
    >
      <div className="p-6 space-y-6">
        <p className="text-slate-300">
          Are you sure you want to delete <strong className="text-white">{collectionName}</strong>? This action cannot be undone.
        </p>

        <div>
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={deleteAvatars}
              onChange={(e) => setDeleteAvatars(e.target.checked)}
              disabled={isDeleting}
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
            onClick={handleClose}
            variant="ghost"
            disabled={isDeleting}
          >
            Cancel
          </Button>
          <Button
            onClick={handleConfirm}
            variant="danger"
            disabled={isDeleting}
            isLoading={isDeleting}
          >
            Delete Collection
          </Button>
        </div>
      </div>
    </Modal>
  );
};

