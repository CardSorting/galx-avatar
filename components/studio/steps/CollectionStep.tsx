'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import type { Avatar } from '@/types/avatar';
import { Button } from '@/components/ui/Button';
import { AvatarDetailsModal } from '@/components/avatar/AvatarDetailsModal';
import { Pagination } from '@/components/ui/Pagination';
import { GalleryGrid } from '@/components/avatar/GalleryGrid';
import { InspectorPanel } from '@/components/avatar/InspectorPanel';
import { ImportFromVaultPanel } from '@/components/studio/ImportFromVaultPanel';

interface CollectionStepProps {
  avatars: Avatar[];
  selectedAvatarId: string | null;
  onSelect: (id: string) => void;
  onDeleteAll: () => void;
  onNavigateToEditor: () => void;
  onDeleteAvatar?: (id: string) => void;
  onReloadAvatars?: () => Promise<void>;
  onImportAvatars?: (avatarIds: string[]) => Promise<unknown>;
  onImportAll?: () => Promise<unknown>;
  isImporting?: boolean;
}

const ITEMS_PER_PAGE = 12;

export const CollectionStep: React.FC<CollectionStepProps> = ({ 
  avatars, 
  selectedAvatarId, 
  onSelect, 
  onDeleteAll,
  onNavigateToEditor,
  onDeleteAvatar,
  onReloadAvatars,
  onImportAvatars,
  onImportAll,
  isImporting = false,
}) => {
  // State
  const [currentPage, setCurrentPage] = useState(1);
  const [isMultiSelectMode, setIsMultiSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);

  // Sync prop selection with internal batch selection
  useEffect(() => {
    if (selectedAvatarId && !isMultiSelectMode) {
      setSelectedIds([selectedAvatarId]);
    } else if (!selectedAvatarId && !isMultiSelectMode) {
      setSelectedIds([]);
    }
  }, [selectedAvatarId, isMultiSelectMode]);

  // Derived State: Pagination
  const totalPages = Math.ceil(avatars.length / ITEMS_PER_PAGE);
  const paginatedAvatars = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return avatars.slice(start, start + ITEMS_PER_PAGE);
  }, [avatars, currentPage]);

  // Derived State: Selected Objects
  const selectedAvatars = useMemo(() => {
    return avatars.filter(a => selectedIds.includes(a.id));
  }, [avatars, selectedIds]);

  // Memoized handlers to prevent unnecessary re-renders
  const handleToggleSelect = useCallback((id: string) => {
    if (isMultiSelectMode) {
      setSelectedIds(prev => {
        if (prev.includes(id)) {
          const updated = prev.filter(item => item !== id);
          // If we deselect the last item, switch parent context too
          if (updated.length === 0) onSelect(''); 
          return updated;
        } else {
          return [...prev, id];
        }
      });
    } else {
      // Single select mode: simply notify parent
      onSelect(id);
    }
  }, [isMultiSelectMode, onSelect]);

  const handleModeToggle = useCallback(() => {
    const newMode = !isMultiSelectMode;
    setIsMultiSelectMode(newMode);
    // If turning on, keep current selection. If turning off, keep only the first selection
    if (!newMode && selectedIds.length > 0) {
      onSelect(selectedIds[0]);
    }
  }, [isMultiSelectMode, selectedIds, onSelect]);

  const handleBatchDownload = useCallback((targets: Avatar[]) => {
    // Simple staggered download loop
    targets.forEach((avatar, index) => {
      setTimeout(() => {
        const link = document.createElement('a');
        link.href = avatar.imageData;
        link.download = `nano-banana-${avatar.id.slice(0, 6)}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }, index * 500); // 500ms delay to prevent browser throttling
    });
  }, []);

  const handleBatchDelete = useCallback((ids: string[]) => {
    // If we are deleting everything, use the optimized deleteAll
    if (ids.length === avatars.length) {
      onDeleteAll();
      setSelectedIds([]);
      return;
    }
    
    // Otherwise delete individually
    if (onDeleteAvatar) {
      ids.forEach(id => onDeleteAvatar(id));
    }
    setSelectedIds([]);
    onSelect(''); // Clear parent selection
  }, [avatars.length, onDeleteAll, onDeleteAvatar, onSelect]);

  const activeAvatarForModal = selectedAvatars.length === 1 ? selectedAvatars[0] : null;

  const handleImport = useCallback(async (avatarIds: string[]) => {
    try {
      if (avatarIds.length === 0) {
        // Empty array means import all
        if (onImportAll) {
          await onImportAll();
        }
      } else if (onImportAvatars) {
        await onImportAvatars(avatarIds);
      }
    } catch (error) {
      console.error('Import failed:', error);
    }
  }, [onImportAll, onImportAvatars]);

  return (
    <div className="flex flex-col-reverse lg:flex-row gap-8 items-start animate-fade-in pb-12 w-full">
      
      {/* LEFT COLUMN: Library Grid */}
      <div className="flex-1 w-full flex flex-col">
        {/* Toolbar */}
        <div className="flex items-center justify-between mb-6 px-1 bg-surface-50 p-2 rounded-xl border border-white/[0.06]">
          <div className="flex items-center gap-4 pl-2">
            <h2 className="text-lg font-display font-bold text-white tracking-tight">Library</h2>
            <span className="text-xs font-mono text-slate-400">{avatars.length} Items</span>
          </div>
          
          <div className="flex items-center gap-2">
            <Button 
              variant={isMultiSelectMode ? 'primary' : 'secondary'} 
              onClick={handleModeToggle}
              className="text-xs px-3 py-1.5"
            >
              {isMultiSelectMode ? 'Done Selecting' : 'Select Multiple'}
            </Button>
          </div>
        </div>

        {/* Grid */}
        <GalleryGrid 
          avatars={paginatedAvatars}
          selectedIds={selectedIds}
          isMultiSelectMode={isMultiSelectMode}
          onToggleSelect={handleToggleSelect}
        />

        {/* Pagination */}
        <Pagination 
          currentPage={currentPage} 
          totalPages={totalPages} 
          onPageChange={setCurrentPage} 
        />
      </div>

      {/* RIGHT COLUMN: Inspector Panel & Import Panel (Sticky) */}
      <div className="w-full lg:w-[380px] lg:sticky lg:top-24 shrink-0 flex flex-col gap-4">
        <InspectorPanel 
          selectedAvatars={selectedAvatars}
          onClose={() => {
            setSelectedIds([]);
            onSelect('');
          }}
          onNavigateToEditor={onNavigateToEditor}
          onDelete={handleBatchDelete}
          onDownload={handleBatchDownload}
          onViewDetails={(a) => {
            // Ensure selection matches specific item clicked in inspector before opening
            if (!selectedIds.includes(a.id)) onSelect(a.id);
            setIsDetailsOpen(true);
          }}
          onReloadAvatars={onReloadAvatars}
        />
        
        {(onImportAvatars || onImportAll) && (
          <ImportFromVaultPanel
            onImport={handleImport}
            isImporting={isImporting}
          />
        )}
      </div>

      <AvatarDetailsModal 
        isOpen={isDetailsOpen} 
        onClose={() => setIsDetailsOpen(false)} 
        avatar={activeAvatarForModal} 
      />
    </div>
  );
};

