'use client';

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/Button';
import type { Collection } from '@/types/database';
import { BulkOperationState } from '@/hooks/use-bulk-operations';

interface BulkActionsBarProps {
  selectedCount: number;
  bulkState: BulkOperationState;
  collections?: Collection[];
  onEdit?: () => void;
  onDelete?: () => void;
  onSaveToCollection?: (collectionId: string) => void;
  onCreateCollection?: () => void;
  onRemoveFromCollection?: () => void;
  showRemoveAction?: boolean;
  className?: string;
}

/**
 * Reusable bulk actions bar component
 * Displays bulk action buttons with progress tracking
 */
export const BulkActionsBar: React.FC<BulkActionsBarProps> = ({
  selectedCount,
  bulkState,
  collections = [],
  onEdit,
  onDelete,
  onSaveToCollection,
  onCreateCollection,
  onRemoveFromCollection,
  showRemoveAction = false,
  className = '',
}) => {
  const [showSaveToCollectionMenu, setShowSaveToCollectionMenu] = useState(false);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (showSaveToCollectionMenu && !target.closest('.save-to-collection-menu')) {
        setShowSaveToCollectionMenu(false);
      }
    };

    if (showSaveToCollectionMenu) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [showSaveToCollectionMenu]);

  if (selectedCount === 0) return null;

  const isSaving = bulkState.isRunning && bulkState.operationType === 'save-to-collection';
  const isDeleting = bulkState.isRunning && bulkState.operationType === 'delete';
  const isRemoving = bulkState.isRunning && bulkState.operationType === 'remove';

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      {/* Save to Collection Dropdown */}
      {onSaveToCollection && (
        <div className="relative save-to-collection-menu">
          <button
            onClick={() => setShowSaveToCollectionMenu(!showSaveToCollectionMenu)}
            disabled={isSaving}
            className="px-3 py-1.5 bg-surface-100 hover:bg-surface-200 border border-white/10 rounded-lg text-sm font-medium text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSaving
              ? `Saving... (${bulkState.progress.current}/${bulkState.progress.total})`
              : `Save to Collection (${selectedCount})`
            }
          </button>
          {showSaveToCollectionMenu && (
            <div className="absolute top-full mt-2 right-0 z-20 bg-surface-100 border border-white/10 rounded-lg shadow-xl min-w-48 max-h-64 overflow-y-auto">
              <div className="p-2">
                {collections.length === 0 ? (
                  <div className="px-3 py-2 text-sm text-slate-400">
                    No collections yet
                  </div>
                ) : (
                  collections.map(collection => (
                    <button
                      key={collection.id}
                      onClick={() => {
                        onSaveToCollection(collection.id);
                        setShowSaveToCollectionMenu(false);
                      }}
                      className="w-full text-left px-3 py-2 text-sm text-white hover:bg-surface-200 rounded-md transition-colors"
                    >
                      {collection.name} ({collection.avatar_count} items)
                    </button>
                  ))
                )}
                <div className="border-t border-white/10 mt-2 pt-2">
                  <button
                    onClick={() => {
                      setShowSaveToCollectionMenu(false);
                      onCreateCollection?.();
                    }}
                    className="w-full text-left px-3 py-2 text-sm text-accent hover:bg-surface-200 rounded-md transition-colors font-medium"
                  >
                    + Create New Collection
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Edit Button */}
      {onEdit && (
        <Button
          onClick={onEdit}
          variant="secondary"
          size="sm"
          disabled={selectedCount !== 1}
        >
          Edit
        </Button>
      )}

      {/* Remove from Collection */}
      {showRemoveAction && onRemoveFromCollection && (
        <Button
          onClick={onRemoveFromCollection}
          variant="danger"
          size="sm"
          disabled={isRemoving}
          isLoading={isRemoving}
        >
          {isRemoving
            ? `Removing... (${bulkState.progress.current}/${bulkState.progress.total})`
            : `Remove (${selectedCount})`
          }
        </Button>
      )}

      {/* Delete Button */}
      {onDelete && (
        <Button
          onClick={onDelete}
          variant="danger"
          size="sm"
          disabled={isDeleting}
          isLoading={isDeleting}
        >
          {isDeleting
            ? `Deleting... (${bulkState.progress.current}/${bulkState.progress.total})`
            : `Delete (${selectedCount})`
          }
        </Button>
      )}
    </div>
  );
};

