'use client';

import React, { useState } from 'react';
import { DropCard } from './DropCard';
import { CreateDropModal } from './CreateDropModal';
import { Button } from '@/components/ui/Button';
import { candyMachineService } from '@/lib/nft/candy-machine-service';
import { useToast } from '@/lib/stores/ui-store';
import type { NFTDrop, DropStatus } from '@/types/drops';

interface DropListProps {
  drops: NFTDrop[];
  onRefresh?: () => void;
  showCreateButton?: boolean;
  showActions?: boolean;
}

type FilterStatus = 'all' | DropStatus;

export const DropList: React.FC<DropListProps> = ({
  drops,
  onRefresh,
  showCreateButton = true,
  showActions = false,
}) => {
  const toast = useToast();
  const [filter, setFilter] = useState<FilterStatus>('all');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const filteredDrops = drops.filter((drop) => {
    if (filter === 'all') return true;
    const status = candyMachineService.getDropStatus(drop);
    return status.status === filter;
  });

  const handleDelete = async (dropId: string) => {
    if (!confirm('Are you sure you want to delete this drop? This action cannot be undone.')) {
      return;
    }

    try {
      setDeletingId(dropId);
      await candyMachineService.deleteDrop(dropId);
      toast.success('Drop deleted successfully');
      onRefresh?.();
    } catch (error) {
      console.error('Error deleting drop:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to delete drop');
    } finally {
      setDeletingId(null);
    }
  };

  const statusCounts = {
    all: drops.length,
    upcoming: drops.filter(d => candyMachineService.getDropStatus(d).status === 'upcoming').length,
    active: drops.filter(d => candyMachineService.getDropStatus(d).status === 'active').length,
    ended: drops.filter(d => candyMachineService.getDropStatus(d).status === 'ended').length,
    sold_out: drops.filter(d => candyMachineService.getDropStatus(d).status === 'sold_out').length,
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">NFT Drops</h2>
          <p className="text-sm text-slate-400 mt-1">
            {filteredDrops.length} drop{filteredDrops.length !== 1 ? 's' : ''}
          </p>
        </div>
        {showCreateButton && (
          <Button
            onClick={() => setShowCreateModal(true)}
            className="bg-gradient-to-r from-[#9945FF] to-[#14F195] hover:from-[#7A35CC] hover:to-[#11C177]"
          >
            Create Drop
          </Button>
        )}
      </div>

      {/* Filters */}
      <div className="flex gap-2 flex-wrap">
        {(['all', 'upcoming', 'active', 'ended', 'sold_out'] as FilterStatus[]).map((status) => (
          <button
            key={status}
            onClick={() => setFilter(status)}
            className={`px-4 py-2 rounded-lg font-medium text-sm transition-all ${
              filter === status
                ? 'bg-gradient-to-r from-[#9945FF] to-[#14F195] text-white'
                : 'bg-slate-800/50 text-slate-400 hover:bg-slate-800 hover:text-white'
            }`}
          >
            {status === 'all' ? 'All' : status.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
            {statusCounts[status] > 0 && (
              <span className="ml-2 opacity-75">({statusCounts[status]})</span>
            )}
          </button>
        ))}
      </div>

      {/* Drop Grid */}
      {filteredDrops.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-slate-400 mb-4">
            {filter === 'all' ? 'No drops yet' : `No ${filter.replace('_', ' ')} drops`}
          </p>
          {showCreateButton && filter === 'all' && (
            <Button
              onClick={() => setShowCreateModal(true)}
              variant="secondary"
            >
              Create Your First Drop
            </Button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredDrops.map((drop) => (
            <DropCard
              key={drop.id}
              drop={drop}
              onDelete={showActions ? handleDelete : undefined}
              showActions={showActions}
            />
          ))}
        </div>
      )}

      {/* Create Modal */}
      {showCreateButton && (
        <CreateDropModal
          isOpen={showCreateModal}
          onClose={() => setShowCreateModal(false)}
          onSuccess={() => {
            setShowCreateModal(false);
            onRefresh?.();
          }}
        />
      )}
    </div>
  );
};

