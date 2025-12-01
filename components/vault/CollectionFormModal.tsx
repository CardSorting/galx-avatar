'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { CollectionTags } from '@/components/avatar/CollectionTags';
import type { Collection } from '@/types/database';

interface CollectionFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: {
    name: string;
    description: string;
    tags: string[];
    isPublic?: boolean;
  }) => Promise<void>;
  initialData?: Collection | null;
  title?: string;
  isLoading?: boolean;
}

/**
 * Reusable modal for creating/editing collections
 */
export const CollectionFormModal: React.FC<CollectionFormModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  initialData,
  title = 'Create new collection',
  isLoading = false,
}) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [isPublic, setIsPublic] = useState(false);
  
  // Track last initialized collection ID to prevent unnecessary resets
  const lastCollectionIdRef = useRef<string | null>(null);
  // Track if we're currently submitting to prevent form resets during save
  const isSubmittingRef = useRef(false);

  // Initialize form only when modal opens with new/updated collection data
  useEffect(() => {
    // Only reset when modal opens (not when initialData changes during edit)
    if (!isOpen) {
      lastCollectionIdRef.current = null;
      return;
    }

    // If creating new collection, reset form
    if (!initialData) {
      setName('');
      setDescription('');
      setTags([]);
      setIsPublic(false);
      lastCollectionIdRef.current = null;
      return;
    }

    // If editing existing collection, only update if it's a different collection
    // or if we haven't initialized yet (prevents resetting while user is typing)
    if (initialData.id !== lastCollectionIdRef.current && !isSubmittingRef.current) {
      setName(initialData.name);
      setDescription(initialData.description || '');
      setTags(initialData.tags || []);
      setIsPublic(initialData.is_public);
      lastCollectionIdRef.current = initialData.id;
    }
  }, [isOpen, initialData?.id]); // Only depend on isOpen and collection ID, not entire initialData object

  const handleClose = () => {
    if (!isLoading) {
      setName('');
      setDescription('');
      setTags([]);
      setIsPublic(false);
      onClose();
    }
  };

  const handleSubmit = async () => {
    if (!name.trim() || isLoading) return;
    
    isSubmittingRef.current = true;
    try {
      await onSubmit({
        name: name.trim(),
        description: description.trim(),
        tags,
        isPublic,
      });
      
      if (!initialData) {
        handleClose();
      }
    } finally {
      // Reset the submitting flag after a short delay
      setTimeout(() => {
        isSubmittingRef.current = false;
      }, 100);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title={title}>
      <div className="space-y-6">
        <div>
          <label htmlFor="collection-name" className="block text-sm font-medium text-white mb-2">
            Collection name
          </label>
          <input
            id="collection-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Enter collection name..."
            className="w-full px-4 py-3 bg-surface-100 border border-white/10 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-accent/50 focus:border-accent transition-all"
            disabled={isLoading}
          />
        </div>

        <div>
          <label htmlFor="collection-description" className="block text-sm font-medium text-white mb-2">
            Description (optional)
          </label>
          <textarea
            id="collection-description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe this collection..."
            rows={3}
            className="w-full px-4 py-3 bg-surface-100 border border-white/10 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-accent/50 focus:border-accent transition-all resize-none"
            disabled={isLoading}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-white mb-2">
            Tags (optional)
          </label>
          <CollectionTags
            tags={tags}
            onTagsChange={setTags}
            editable={true}
          />
          <p className="text-xs text-slate-400 mt-2">
            Add tags to organize and categorize your collection
          </p>
        </div>

        {initialData && (
          <div>
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={isPublic}
                onChange={(e) => setIsPublic(e.target.checked)}
                className="w-5 h-5 rounded border-white/20 bg-surface-100 text-accent focus:ring-2 focus:ring-accent/50"
                disabled={isLoading}
              />
              <div>
                <span className="text-sm font-medium text-white">Make collection public</span>
                <p className="text-xs text-slate-400">Others can view this collection</p>
              </div>
            </label>
          </div>
        )}

        <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
          <Button onClick={handleClose} variant="ghost" disabled={isLoading}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={!name.trim() || isLoading}
            isLoading={isLoading}
          >
            {initialData ? 'Save Changes' : 'Create Collection'}
          </Button>
        </div>
      </div>
    </Modal>
  );
};

