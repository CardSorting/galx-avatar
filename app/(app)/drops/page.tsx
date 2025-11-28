'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/components/providers/AuthProvider';
import { DropList } from '@/components/drops/DropList';
import { candyMachineService } from '@/lib/nft/candy-machine-service';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import type { NFTDrop } from '@/types/drops';

export default function DropsPage() {
  const { profile } = useAuth();
  const [drops, setDrops] = useState<NFTDrop[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDrops = async () => {
    if (!profile?.id) {
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      setError(null);
      const data = await candyMachineService.getUserDrops(profile.id);
      setDrops(data);
    } catch (err) {
      console.error('Failed to fetch drops:', err);
      setError(err instanceof Error ? err.message : 'Failed to load drops');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDrops();
  }, [profile?.id]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <LoadingSpinner />
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <p className="text-red-400 mb-4">{error}</p>
        <button
          onClick={fetchDrops}
          className="px-4 py-2 bg-slate-700 text-white rounded-lg hover:bg-slate-600 transition-colors"
        >
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-7xl">
      <DropList
        drops={drops}
        onRefresh={fetchDrops}
        showCreateButton={true}
        showActions={true}
      />
    </div>
  );
}

