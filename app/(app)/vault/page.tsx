'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { useAuth } from '@/components/providers/AuthProvider';
import { Button } from '@/components/ui/Button';
import { avatarStorageService } from '@/lib/supabase/storage';
import type { DBAvatar } from '@/types/database';

export default function VaultPage() {
  const router = useRouter();
  const { profile } = useAuth();
  
  const [avatars, setAvatars] = useState<DBAvatar[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isMultiSelect, setIsMultiSelect] = useState(false);
  const [filter, setFilter] = useState<'all' | 'public' | 'private'>('all');

  useEffect(() => {
    const loadAvatars = async () => {
      if (!profile) return;
      
      try {
        const data = await avatarStorageService.getUserAvatars(profile.id);
        setAvatars(data);
      } catch (error) {
        console.error('Failed to load avatars:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadAvatars();
  }, [profile]);

  const filteredAvatars = useMemo(() => {
    if (filter === 'all') return avatars;
    return avatars.filter(a => filter === 'public' ? a.is_public : !a.is_public);
  }, [avatars, filter]);

  const toggleSelect = (id: string) => {
    if (isMultiSelect) {
      setSelectedIds(prev => 
        prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
      );
    } else {
      setSelectedIds([id]);
    }
  };

  const handleDelete = async () => {
    if (selectedIds.length === 0) return;
    
    if (!confirm(`Delete ${selectedIds.length} avatar(s)? This cannot be undone.`)) {
      return;
    }

    try {
      await avatarStorageService.deleteAvatars(selectedIds);
      setAvatars(prev => prev.filter(a => !selectedIds.includes(a.id)));
      setSelectedIds([]);
    } catch (error) {
      console.error('Failed to delete:', error);
    }
  };

  const handleEdit = () => {
    if (selectedIds.length === 1) {
      router.push(`/studio?id=${selectedIds[0]}`);
    }
  };

  const selectedAvatars = useMemo(() => 
    avatars.filter(a => selectedIds.includes(a.id)),
    [avatars, selectedIds]
  );

  return (
    <div className="max-w-7xl mx-auto px-6 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-display font-bold text-white">Your Vault</h1>
          <p className="text-slate-400 mt-1">{avatars.length} avatars</p>
        </div>
        
        <div className="flex items-center gap-3">
          <Button
            onClick={() => router.push('/create')}
            variant="primary"
            leftIcon={
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
              </svg>
            }
          >
            Create New
          </Button>
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex items-center justify-between mb-6 p-3 bg-surface-50 border border-white/[0.06] rounded-xl">
        {/* Filters */}
        <div className="flex items-center gap-2">
          {(['all', 'public', 'private'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`
                px-3 py-1.5 rounded-lg text-sm font-medium transition-colors
                ${filter === f 
                  ? 'bg-accent text-surface-DEFAULT' 
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
                }
              `}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2">
          <Button
            onClick={() => {
              setIsMultiSelect(!isMultiSelect);
              if (isMultiSelect) setSelectedIds([]);
            }}
            variant={isMultiSelect ? 'primary' : 'secondary'}
            size="sm"
          >
            {isMultiSelect ? 'Done' : 'Select'}
          </Button>

          {selectedIds.length > 0 && (
            <>
              <Button onClick={handleEdit} variant="secondary" size="sm" disabled={selectedIds.length !== 1}>
                Edit
              </Button>
              <Button onClick={handleDelete} variant="danger" size="sm">
                Delete ({selectedIds.length})
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Grid */}
      {isLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {[...Array(10)].map((_, i) => (
            <div key={i} className="aspect-square skeleton rounded-xl" />
          ))}
        </div>
      ) : filteredAvatars.length === 0 ? (
        <div className="text-center py-20 bg-surface-50 border border-dashed border-white/10 rounded-2xl">
          <div className="w-20 h-20 mx-auto mb-4 rounded-2xl bg-surface-100 flex items-center justify-center">
            <span className="text-4xl grayscale opacity-50">🖼️</span>
          </div>
          <h3 className="text-xl font-semibold text-white mb-2">
            {filter === 'all' ? 'Your vault is empty' : `No ${filter} avatars`}
          </h3>
          <p className="text-slate-500 mb-6">
            {filter === 'all' 
              ? 'Create your first avatar to get started!' 
              : `You don't have any ${filter} avatars yet`
            }
          </p>
          {filter === 'all' && (
            <Button onClick={() => router.push('/create')}>
              Create Avatar
            </Button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {filteredAvatars.map((avatar, i) => {
            const isSelected = selectedIds.includes(avatar.id);
            
            return (
              <motion.div
                key={avatar.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.03 }}
                onClick={() => toggleSelect(avatar.id)}
                className={`
                  relative aspect-square rounded-xl overflow-hidden bg-surface-100 
                  border cursor-pointer group transition-all duration-300
                  ${isSelected 
                    ? 'border-accent ring-2 ring-accent/30' 
                    : 'border-white/[0.06] hover:border-white/[0.12]'
                  }
                `}
              >
                <img
                  src={avatar.image_url}
                  alt={avatar.prompt}
                  className="w-full h-full object-cover"
                  loading="lazy"
                />

                {/* Selection checkbox */}
                {isMultiSelect && (
                  <div className={`
                    absolute top-3 left-3 w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-all
                    ${isSelected 
                      ? 'bg-accent border-accent' 
                      : 'bg-black/50 border-white/50'
                    }
                  `}>
                    {isSelected && (
                      <svg className="w-4 h-4 text-surface-DEFAULT" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                    )}
                  </div>
                )}

                {/* Privacy badge */}
                <div className="absolute top-3 right-3">
                  <span className={`
                    px-2 py-0.5 rounded text-[10px] font-medium backdrop-blur-sm
                    ${avatar.is_public 
                      ? 'bg-green-500/20 text-green-400 border border-green-500/30' 
                      : 'bg-slate-500/20 text-slate-400 border border-slate-500/30'
                    }
                  `}>
                    {avatar.is_public ? 'Public' : 'Private'}
                  </span>
                </div>

                {/* Hover overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
                  <div className="absolute bottom-3 inset-x-3">
                    <p className="text-xs text-white line-clamp-2">{avatar.prompt}</p>
                    <div className="flex items-center gap-2 mt-2 text-xs text-slate-400">
                      <span className="flex items-center gap-1">
                        <svg className="w-3 h-3" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M11.645 20.91l-.007-.003-.022-.012a15.247 15.247 0 01-.383-.218 25.18 25.18 0 01-4.244-3.17C4.688 15.36 2.25 12.174 2.25 8.25 2.25 5.322 4.714 3 7.688 3A5.5 5.5 0 0112 5.052 5.5 5.5 0 0116.313 3c2.973 0 5.437 2.322 5.437 5.25 0 3.925-2.438 7.111-4.739 9.256a25.175 25.175 0 01-4.244 3.17 15.247 15.247 0 01-.383.219l-.022.012-.007.004-.003.001a.752.752 0 01-.704 0l-.003-.001z" />
                        </svg>
                        {avatar.likes_count}
                      </span>
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Selected preview panel */}
      {selectedIds.length === 1 && selectedAvatars[0] && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="fixed bottom-6 left-1/2 -translate-x-1/2 p-4 bg-surface-50 border border-white/10 rounded-2xl shadow-2xl flex items-center gap-4 max-w-lg"
        >
          <img
            src={selectedAvatars[0].image_url}
            alt={selectedAvatars[0].prompt}
            className="w-16 h-16 rounded-lg object-cover"
          />
          <div className="flex-1 min-w-0">
            <p className="text-sm text-white truncate">{selectedAvatars[0].prompt}</p>
            <p className="text-xs text-slate-500 mt-1">
              {selectedAvatars[0].is_public ? 'Public' : 'Private'} • {selectedAvatars[0].likes_count} likes
            </p>
          </div>
          <Button onClick={handleEdit} size="sm">
            Edit
          </Button>
        </motion.div>
      )}
    </div>
  );
}

