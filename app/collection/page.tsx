'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Stepper } from '@/components/ui/Stepper';
import { Button } from '@/components/ui/Button';
import { Pagination } from '@/components/ui/Pagination';
import { PageSuspense } from '@/components/ui/PageSuspense';
import { PageLoading } from '@/components/ui/LoadingSpinner';
import { GalleryGrid } from '@/components/avatar/GalleryGrid';
import { InspectorPanel } from '@/components/avatar/InspectorPanel';
import { AvatarDetailsModal } from '@/components/avatar/AvatarDetailsModal';
import { ErrorToast } from '@/components/layout/ErrorToast';
import { avatarStorage } from '@/lib/client/storage';
import { downloadAvatars } from '@/lib/client/avatar';
import { PAGINATION } from '@/lib/constants/app';
import type { Avatar } from '@/types/avatar';

const ITEMS_PER_PAGE = PAGINATION.ITEMS_PER_PAGE;

function CollectionContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  // State
  const [avatars, setAvatars] = useState<Avatar[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [isMultiSelectMode, setIsMultiSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load avatars on mount
  useEffect(() => {
    const loadAvatars = async () => {
      try {
        const savedAvatars = await avatarStorage.getAllAvatars();
        setAvatars(savedAvatars);
        
        // Check for pre-selected avatar from URL
        const selectedId = searchParams.get('selected');
        if (selectedId && savedAvatars.some(a => a.id === selectedId)) {
          setSelectedIds([selectedId]);
        }
      } catch (err) {
        console.error('Failed to load avatars:', err);
        setError('Failed to load your collection');
      } finally {
        setIsLoading(false);
      }
    };
    
    loadAvatars();
  }, [searchParams]);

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

  // Handlers
  const handleToggleSelect = (id: string) => {
    if (isMultiSelectMode) {
      setSelectedIds(prev => {
        if (prev.includes(id)) {
          return prev.filter(item => item !== id);
        } else {
          return [...prev, id];
        }
      });
    } else {
      setSelectedIds([id]);
    }
  };

  const handleModeToggle = () => {
    const newMode = !isMultiSelectMode;
    setIsMultiSelectMode(newMode);
    if (!newMode && selectedIds.length > 1) {
      setSelectedIds([selectedIds[0]]);
    }
  };

  const handleBatchDownload = (targets: Avatar[]) => {
    downloadAvatars(targets);
  };

  const handleBatchDelete = async (ids: string[]) => {
    try {
      if (ids.length === avatars.length) {
        await avatarStorage.clearStore();
        setAvatars([]);
      } else {
        for (const id of ids) {
          await avatarStorage.deleteAvatar(id);
        }
        setAvatars(prev => prev.filter(a => !ids.includes(a.id)));
      }
      setSelectedIds([]);
    } catch (err) {
      console.error('Failed to delete:', err);
      setError('Failed to delete selected items');
    }
  };

  const handleNavigateToEditor = () => {
    if (selectedIds.length === 1) {
      router.push(`/editor?id=${selectedIds[0]}`);
    }
  };

  const activeAvatarForModal = selectedAvatars.length === 1 ? selectedAvatars[0] : null;

  if (isLoading) {
    return (
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col items-center">
        <Stepper />
        <PageLoading message="Loading your collection..." />
      </main>
    );
  }

  return (
    <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col items-center">
      <Stepper />

      <div className="w-full mt-8">
        <div className="flex flex-col-reverse lg:flex-row gap-8 items-start animate-fade-in pb-12 w-full">
          {/* LEFT COLUMN: Library Grid */}
          <div className="flex-1 w-full flex flex-col">
            {/* Toolbar */}
            <div className="flex items-center justify-between mb-6 px-1 bg-slate-900/50 p-2 rounded-xl border border-slate-800/50">
              <div className="flex items-center gap-4 pl-2">
                <h2 className="text-lg font-bold text-white tracking-tight">Library</h2>
                <span className="text-xs font-mono text-slate-500">{avatars.length} Items</span>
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

          {/* RIGHT COLUMN: Inspector Panel (Sticky) */}
          <div className="w-full lg:w-[380px] lg:sticky lg:top-24 shrink-0 flex flex-col gap-4">
            <InspectorPanel 
              selectedAvatars={selectedAvatars}
              onClose={() => setSelectedIds([])}
              onNavigateToEditor={handleNavigateToEditor}
              onDelete={handleBatchDelete}
              onDownload={handleBatchDownload}
              onViewDetails={(a) => {
                if (!selectedIds.includes(a.id)) setSelectedIds([a.id]);
                setIsDetailsOpen(true);
              }}
            />
          </div>

          <AvatarDetailsModal 
            isOpen={isDetailsOpen} 
            onClose={() => setIsDetailsOpen(false)} 
            avatar={activeAvatarForModal} 
          />
        </div>
      </div>

      {error && <ErrorToast message={error} onDismiss={() => setError(null)} />}
    </main>
  );
}

/**
 * Server Component - Collection Page Wrapper
 * Uses Suspense for loading states and wraps client component for interactivity
 */
export default function CollectionPage() {
  return (
    <PageSuspense fallbackMessage="Loading your collection...">
      <CollectionContent />
    </PageSuspense>
  );
}

