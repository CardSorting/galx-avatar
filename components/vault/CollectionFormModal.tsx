'use client';

import React, { useState, useEffect } from 'react';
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

  useEffect(() => {
    if (initialData) {
      setName(initialData.name);
      setDescription(initialData.description || '');
      setTags(initialData.tags || []);
      setIsPublic(initialData.is_public);
    } else {
      setName('');
      setDescription('');
      setTags([]);
      setIsPublic(false);
    }
  }, [initialData, isOpen]);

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
    
    await onSubmit({
      name: name.trim(),
      description: description.trim(),
      tags,
      isPublic,
    });
    
    if (!initialData) {
      handleClose();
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

