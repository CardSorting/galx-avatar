'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { CollectionThumbnail } from '@/components/avatar/CollectionThumbnail';
import { CollectionTags } from '@/components/avatar/CollectionTags';
import { CollectionQuickActions } from '@/components/avatar/CollectionQuickActions';
import { collectionStorageService } from '@/lib/supabase/storage';
import { useToast } from '@/lib/stores/ui-store';
import type { Collection, DBAvatar } from '@/types/database';

interface CollectionCardProps {
  collection: Collection;
  avatars?: DBAvatar[];
  index?: number;
  onRefetch?: () => Promise<void>;
}

/**
 * Reusable collection card component
 * Extracted from vault page for better reusability
 */
export const CollectionCard: React.FC<CollectionCardProps> = ({
  collection,
  avatars,
  index = 0,
  onRefetch,
}) => {
  const router = useRouter();
  const toast = useToast();

  const handleDelete = async () => {
    if (confirm(`Delete collection "${collection.name}"?`)) {
      try {
        await collectionStorageService.deleteCollection(collection.id);
        toast.success('Collection deleted');
        await onRefetch?.();
      } catch (error) {
        console.error('Failed to delete collection:', error);
        toast.error('Failed to delete collection');
      }
    }
  };

  const handleDuplicate = async () => {
    try {
      await collectionStorageService.duplicateCollection(
        collection.id,
        `${collection.name} (Copy)`,
        true
      );
      toast.success('Collection duplicated');
      await onRefetch?.();
    } catch (error) {
      console.error('Failed to duplicate collection:', error);
      toast.error('Failed to duplicate collection');
    }
  };

  const handleShare = () => {
    if (collection.is_public) {
      navigator.clipboard.writeText(`${window.location.origin}/vault/collections/${collection.id}`);
      toast.success('Collection link copied to clipboard');
    } else {
      toast.error('Collection must be public to share');
    }
  };

  const handleExport = async () => {
    try {
      const data = await collectionStorageService.exportCollection(collection.id);
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${collection.name.replace(/\s+/g, '_')}_export.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success('Collection exported');
    } catch (error) {
      console.error('Failed to export collection:', error);
      toast.error('Failed to export collection');
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      className="bg-surface-50 border border-white/[0.06] rounded-2xl overflow-hidden hover:border-white/20 transition-all group cursor-pointer"
      onClick={() => router.push(`/vault/collections/${collection.id}`)}
    >
      <div className="relative">
        {avatars && avatars.length > 0 ? (
          <CollectionThumbnail avatars={avatars} className="rounded-t-2xl" />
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
        <div className="flex items-start justify-between mb-2">
          <h3 className="font-semibold text-white flex-1">{collection.name}</h3>
          <CollectionQuickActions
            collection={collection}
            onEdit={() => router.push(`/vault/collections/${collection.id}`)}
            onDelete={handleDelete}
            onDuplicate={handleDuplicate}
            onSetCover={() => router.push(`/vault/collections/${collection.id}`)}
            onShare={handleShare}
            onExport={handleExport}
          >
            <></>
          </CollectionQuickActions>
        </div>
        {collection.description && (
          <p className="text-sm text-slate-400 mb-2 line-clamp-2">{collection.description}</p>
        )}
        {collection.tags && collection.tags.length > 0 && (
          <div className="mb-3">
            <CollectionTags tags={collection.tags} onTagsChange={() => {}} editable={false} />
          </div>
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
  );
};

