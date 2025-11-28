'use client';

import React from 'react';
import Link from 'next/link';
import { candyMachineService } from '@/lib/nft/candy-machine-service';
import type { NFTDrop, DropStatus } from '@/types/drops';

interface DropCardProps {
  drop: NFTDrop;
  onDelete?: (dropId: string) => void;
  showActions?: boolean;
}

export const DropCard: React.FC<DropCardProps> = ({
  drop,
  onDelete,
  showActions = false,
}) => {
  const status = candyMachineService.getDropStatus(drop);
  const progress = drop.supply > 0 ? (drop.minted_count / drop.supply) * 100 : 0;

  const getStatusBadge = (status: DropStatus) => {
    const badges = {
      upcoming: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
      active: 'bg-green-500/20 text-green-400 border-green-500/30',
      ended: 'bg-slate-500/20 text-slate-400 border-slate-500/30',
      sold_out: 'bg-purple-500/20 text-purple-400 border-purple-500/30',
    };

    const labels = {
      upcoming: 'Upcoming',
      active: 'Active',
      ended: 'Ended',
      sold_out: 'Sold Out',
    };

    return (
      <span
        className={`px-3 py-1 rounded-full text-xs font-medium border ${badges[status]}`}
      >
        {labels[status]}
      </span>
    );
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return null;
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="bg-slate-800/60 backdrop-blur-md border border-slate-700/60 rounded-2xl overflow-hidden hover:border-slate-600/60 transition-all">
      {/* Cover Image */}
      {drop.image_url && (
        <div className="relative h-48 bg-slate-700/50">
          <img
            src={drop.image_url}
            alt={drop.name}
            className="w-full h-full object-cover"
          />
          <div className="absolute top-3 right-3">
            {getStatusBadge(status.status)}
          </div>
        </div>
      )}

      {/* Content */}
      <div className="p-6">
        <div className="flex items-start justify-between mb-3">
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-white mb-1 line-clamp-1">
              {drop.name}
            </h3>
            {drop.description && (
              <p className="text-sm text-slate-400 line-clamp-2 mb-3">
                {drop.description}
              </p>
            )}
          </div>
          {!drop.image_url && (
            <div className="ml-3">
              {getStatusBadge(status.status)}
            </div>
          )}
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div>
            <p className="text-xs text-slate-500 mb-1">Supply</p>
            <p className="text-sm font-medium text-white">
              {drop.minted_count} / {drop.supply}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 mb-1">Price</p>
            <p className="text-sm font-medium text-white">
              {drop.price_sol === 0 ? 'Free' : `${drop.price_sol} SOL`}
            </p>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mb-4">
          <div className="flex justify-between text-xs text-slate-400 mb-1">
            <span>Progress</span>
            <span>{Math.round(progress)}%</span>
          </div>
          <div className="w-full h-2 bg-slate-700/50 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#9945FF] to-[#14F195] transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Dates */}
        <div className="space-y-1 mb-4 text-xs text-slate-500">
          {drop.start_date && (
            <p>
              Starts: <span className="text-slate-400">{formatDate(drop.start_date)}</span>
            </p>
          )}
          {drop.end_date && (
            <p>
              Ends: <span className="text-slate-400">{formatDate(drop.end_date)}</span>
            </p>
          )}
        </div>

        {/* Actions */}
        <div className="flex gap-2">
          <Link
            href={`/drops/${drop.id}`}
            className="flex-1 px-4 py-2 bg-gradient-to-r from-[#9945FF] to-[#14F195] text-white rounded-lg font-medium hover:from-[#7A35CC] hover:to-[#11C177] transition-all text-center text-sm"
          >
            {status.status === 'active' ? 'Mint' : 'View'}
          </Link>
          {showActions && (
            <>
              <Link
                href={`/drops/${drop.id}/edit`}
                className="px-4 py-2 bg-slate-700/50 text-white rounded-lg font-medium hover:bg-slate-700 transition-all text-sm"
              >
                Edit
              </Link>
              {onDelete && (
                <button
                  onClick={() => onDelete(drop.id)}
                  className="px-4 py-2 bg-red-500/20 text-red-400 rounded-lg font-medium hover:bg-red-500/30 transition-all text-sm"
                >
                  Delete
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

