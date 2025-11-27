'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { CollectionCard } from './CollectionCard';
import type { Collection, DBAvatar } from '@/types/database';

interface CollectionGridProps {
  collections: Collection[];
  collectionAvatarsMap?: Record<string, DBAvatar[]>;
  onRefetch?: () => Promise<void>;
  onCreateNew?: () => void;
  className?: string;
}

/**
 * Reusable collection grid component
 */
export const CollectionGrid: React.FC<CollectionGridProps> = ({
  collections,
  collectionAvatarsMap = {},
  onRefetch,
  onCreateNew,
  className = '',
}) => {
  return (
    <div className={`space-y-6 ${className}`}>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {collections.map((collection, i) => (
          <CollectionCard
            key={collection.id}
            collection={collection}
            avatars={collectionAvatarsMap[collection.id]}
            index={i}
            onRefetch={onRefetch}
          />
        ))}
      </div>

      {/* Create new collection card */}
      {onCreateNew && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-surface-50 border border-dashed border-white/20 rounded-2xl p-8 hover:border-accent/40 transition-all group cursor-pointer"
          onClick={onCreateNew}
        >
          <div className="w-20 h-20 mx-auto mb-4 rounded-2xl bg-accent/10 flex items-center justify-center group-hover:bg-accent/20 transition-colors">
            <span className="text-4xl">✨</span>
          </div>
          <h3 className="text-xl font-semibold text-white text-center mb-2">Create new collection</h3>
          <p className="text-slate-400 text-center">Organize your avatars into curated sets</p>
        </motion.div>
      )}
    </div>
  );
};

