'use client';

import React, { useMemo, useState, useEffect } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/Button';
import { CollectionTags } from '@/components/avatar/CollectionTags';
import { CreateDropModal } from '@/components/drops/CreateDropModal';
import { candyMachineService } from '@/lib/nft/candy-machine-service';
import type { Collection } from '@/types/database';
import type { NFTDrop } from '@/types/drops';

interface CollectionHeaderProps {
  collection: Collection;
  onEditClick: () => void;
  onDeleteClick: () => void;
  onSetCoverClick: () => void;
}

/**
 * Collection header component displaying breadcrumb, title, metadata, and action buttons
 */
const CollectionHeaderComponent: React.FC<CollectionHeaderProps> = ({
  collection,
  onEditClick,
  onDeleteClick,
  onSetCoverClick,
}) => {
  const [existingDrop, setExistingDrop] = useState<NFTDrop | null>(null);
  const [showCreateDropModal, setShowCreateDropModal] = useState(false);
  const [isCheckingDrop, setIsCheckingDrop] = useState(true);

  const createdDate = useMemo(
    () => new Date(collection.created_at).toLocaleDateString(),
    [collection.created_at]
  );

  // Check if collection already has a drop
  useEffect(() => {
    const checkExistingDrop = async () => {
      try {
        setIsCheckingDrop(true);
        const drops = await candyMachineService.getUserDrops(collection.user_id);
        const drop = drops.find(d => d.collection_id === collection.id);
        setExistingDrop(drop || null);
      } catch (error) {
        console.error('Failed to check for existing drop:', error);
      } finally {
        setIsCheckingDrop(false);
      }
    };

    if (collection.id && collection.user_id) {
      checkExistingDrop();
    }
  }, [collection.id, collection.user_id]);

  return (
    <div className="mb-8">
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
      <div className="bg-gradient-to-r from-surface-50 to-surface-100 border border-white/[0.06] rounded-2xl p-6">
        <div className="flex items-start justify-between mb-4">
          <div className="flex-1">
            <h1 className="text-3xl font-display font-bold text-white mb-2">{collection.name}</h1>
            {collection.description && (
              <p className="text-slate-300 mb-4">{collection.description}</p>
            )}
            {collection.tags && collection.tags.length > 0 && (
              <div className="mb-4">
                <CollectionTags tags={collection.tags} onTagsChange={() => {}} editable={false} />
              </div>
            )}
            <div className="flex items-center gap-4 text-sm text-slate-400">
              <span>{collection.avatar_count} avatars</span>
              <span>•</span>
              <span>Created {createdDate}</span>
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
            {collection.avatar_count > 0 && (
              <>
                {existingDrop ? (
                  <Link
                    href={`/drops/${existingDrop.id}`}
                    className="px-4 py-2 bg-gradient-to-r from-[#9945FF] to-[#14F195] text-white rounded-lg font-medium hover:from-[#7A35CC] hover:to-[#11C177] transition-all text-sm"
                  >
                    View Drop
                  </Link>
                ) : (
                  <Button
                    onClick={() => setShowCreateDropModal(true)}
                    className="bg-gradient-to-r from-[#9945FF] to-[#14F195] hover:from-[#7A35CC] hover:to-[#11C177] text-sm"
                    disabled={isCheckingDrop}
                  >
                    Create Drop
                  </Button>
                )}
              </>
            )}
            <Button
              onClick={onSetCoverClick}
              variant="secondary"
              size="sm"
            >
              Set Cover
            </Button>
            <Button
              onClick={onEditClick}
              variant="secondary"
              size="sm"
            >
              Edit
            </Button>
            <Button
              onClick={onDeleteClick}
              variant="danger"
              size="sm"
            >
              Delete
            </Button>
          </div>
        </div>
      </div>

      {/* Create Drop Modal */}
      <CreateDropModal
        isOpen={showCreateDropModal}
        onClose={() => setShowCreateDropModal(false)}
        collectionId={collection.id}
        onSuccess={() => {
          setShowCreateDropModal(false);
          // Refresh to show the new drop
          window.location.reload();
        }}
      />
    </div>
  );
};

export const CollectionHeader = React.memo(CollectionHeaderComponent);

