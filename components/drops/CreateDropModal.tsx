'use client';

import React, { useState, useEffect } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { useDropsCreation } from '@/hooks/use-drops-creation';
import { useCollections } from '@/hooks/use-collections';
import { useAuth } from '@/components/providers/AuthProvider';
import { useToast } from '@/lib/stores/ui-store';
import { DropCreationProgress } from './DropCreationProgress';
import { TransactionStatusDisplay } from './TransactionStatus';
import type { Collection } from '@/types/database';
import type { CreateDropParams } from '@/types/drops';

interface CreateDropModalProps {
  isOpen: boolean;
  onClose: () => void;
  collectionId?: string; // Pre-select a collection
  onSuccess?: () => void;
}

export const CreateDropModal: React.FC<CreateDropModalProps> = ({
  isOpen,
  onClose,
  collectionId: initialCollectionId,
  onSuccess,
}) => {
  const { profile } = useAuth();
  const toast = useToast();
  const { createDrop, isCreating, creationProgress, transactionStatus } = useDropsCreation();
  const { collections } = useCollections({
    userId: profile?.id,
    enabled: !!profile?.id,
  });

  const [selectedCollectionId, setSelectedCollectionId] = useState(initialCollectionId || '');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [supply, setSupply] = useState(10);
  const [priceSol, setPriceSol] = useState(0);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Reset form when modal opens/closes
  useEffect(() => {
    if (isOpen) {
      setSelectedCollectionId(initialCollectionId || '');
      setName('');
      setDescription('');
      setSupply(10);
      setPriceSol(0);
      setStartDate('');
      setEndDate('');
      setErrors({});
    }
  }, [isOpen, initialCollectionId]);

  // Get selected collection
  const selectedCollection = collections.find(c => c.id === selectedCollectionId);

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!selectedCollectionId) {
      newErrors.collection = 'Please select a collection';
    }

    if (!name.trim()) {
      newErrors.name = 'Drop name is required';
    }

    if (supply < 1) {
      newErrors.supply = 'Supply must be at least 1';
    }

    if (selectedCollection && supply > selectedCollection.avatar_count) {
      newErrors.supply = `Supply cannot exceed collection size (${selectedCollection.avatar_count} avatars)`;
    }

    if (priceSol < 0) {
      newErrors.price = 'Price cannot be negative';
    }

    if (startDate && endDate && new Date(endDate) <= new Date(startDate)) {
      newErrors.dates = 'End date must be after start date';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate() || isCreating) return;

    try {
      const params: CreateDropParams = {
        collectionId: selectedCollectionId,
        name: name.trim(),
        description: description.trim() || undefined,
        supply,
        priceSol,
        startDate: startDate ? new Date(startDate) : undefined,
        endDate: endDate ? new Date(endDate) : undefined,
        imageUrl: selectedCollection?.cover_url || undefined,
      };

      const result = await createDrop(params);

      if (result.success) {
        // Wait a moment to show the completion state
        setTimeout(() => {
          toast.success('Drop created successfully!');
          onSuccess?.();
          onClose();
        }, 1500);
      } else {
        toast.error(result.error || 'Failed to create drop');
      }
    } catch (error) {
      console.error('Error creating drop:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to create drop');
    }
  };

  const handleClose = () => {
    if (!isCreating) {
      onClose();
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Create NFT Drop">
      <div className="p-6 space-y-6">
        {/* Progress Display */}
        {creationProgress && (
          <DropCreationProgress progress={creationProgress} />
        )}

        {/* Transaction Status */}
        {transactionStatus && (
          <TransactionStatusDisplay
            status={transactionStatus}
            network={(process.env.NEXT_PUBLIC_SOLANA_NETWORK || 'devnet') as 'devnet' | 'mainnet-beta'}
          />
        )}

        {/* Collection Selection */}
        <div>
          <label htmlFor="collection" className="block text-sm font-medium text-white mb-2">
            Collection *
          </label>
          <select
            id="collection"
            value={selectedCollectionId}
            onChange={(e) => setSelectedCollectionId(e.target.value)}
            className="w-full px-4 py-3 bg-surface-100 border border-white/10 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-accent/50 focus:border-accent transition-all"
            disabled={isCreating || !!initialCollectionId}
          >
            <option value="">Select a collection...</option>
            {collections
              .filter(c => c.avatar_count > 0)
              .map((collection) => (
                <option key={collection.id} value={collection.id}>
                  {collection.name} ({collection.avatar_count} avatars)
                </option>
              ))}
          </select>
          {errors.collection && (
            <p className="mt-1 text-sm text-red-400">{errors.collection}</p>
          )}
          {selectedCollection && (
            <p className="mt-1 text-xs text-slate-400">
              {selectedCollection.avatar_count} avatars available
            </p>
          )}
        </div>

        {/* Drop Name */}
        <div>
          <label htmlFor="name" className="block text-sm font-medium text-white mb-2">
            Drop Name *
          </label>
          <input
            id="name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="My Awesome Drop"
            className="w-full px-4 py-3 bg-surface-100 border border-white/10 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-accent/50 focus:border-accent transition-all"
            disabled={isCreating}
          />
          {errors.name && (
            <p className="mt-1 text-sm text-red-400">{errors.name}</p>
          )}
        </div>

        {/* Description */}
        <div>
          <label htmlFor="description" className="block text-sm font-medium text-white mb-2">
            Description (optional)
          </label>
          <textarea
            id="description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe your drop..."
            rows={3}
            className="w-full px-4 py-3 bg-surface-100 border border-white/10 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-accent/50 focus:border-accent transition-all resize-none"
            disabled={isCreating}
          />
        </div>

        {/* Supply and Price */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="supply" className="block text-sm font-medium text-white mb-2">
              Supply *
            </label>
            <input
              id="supply"
              type="number"
              min="1"
              max={selectedCollection?.avatar_count || 1000}
              value={supply}
              onChange={(e) => setSupply(parseInt(e.target.value) || 1)}
              className="w-full px-4 py-3 bg-surface-100 border border-white/10 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-accent/50 focus:border-accent transition-all"
              disabled={isCreating}
            />
            {errors.supply && (
              <p className="mt-1 text-sm text-red-400">{errors.supply}</p>
            )}
          </div>

          <div>
            <label htmlFor="price" className="block text-sm font-medium text-white mb-2">
              Price (SOL) *
            </label>
            <input
              id="price"
              type="number"
              min="0"
              step="0.01"
              value={priceSol}
              onChange={(e) => setPriceSol(parseFloat(e.target.value) || 0)}
              placeholder="0.00"
              className="w-full px-4 py-3 bg-surface-100 border border-white/10 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-accent/50 focus:border-accent transition-all"
              disabled={isCreating}
            />
            {errors.price && (
              <p className="mt-1 text-sm text-red-400">{errors.price}</p>
            )}
          </div>
        </div>

        {/* Dates */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="start-date" className="block text-sm font-medium text-white mb-2">
              Start Date (optional)
            </label>
            <input
              id="start-date"
              type="datetime-local"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-4 py-3 bg-surface-100 border border-white/10 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-accent/50 focus:border-accent transition-all"
              disabled={isCreating}
            />
          </div>

          <div>
            <label htmlFor="end-date" className="block text-sm font-medium text-white mb-2">
              End Date (optional)
            </label>
            <input
              id="end-date"
              type="datetime-local"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-4 py-3 bg-surface-100 border border-white/10 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-accent/50 focus:border-accent transition-all"
              disabled={isCreating}
            />
          </div>
        </div>
        {errors.dates && (
          <p className="text-sm text-red-400">{errors.dates}</p>
        )}

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
          <Button
            onClick={handleClose}
            variant="secondary"
            disabled={isCreating}
          >
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={isCreating || !selectedCollectionId || !name.trim()}
            className="bg-gradient-to-r from-[#9945FF] to-[#14F195] hover:from-[#7A35CC] hover:to-[#11C177]"
          >
            {isCreating ? 'Creating...' : 'Create Drop'}
          </Button>
        </div>
      </div>
    </Modal>
  );
};

