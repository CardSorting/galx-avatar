'use client';

import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '@/components/providers/AuthProvider';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { LikeButton } from '@/components/ui/LikeButton';
import { avatarStorageService } from '@/lib/supabase/storage';
import { getSupabaseClient } from '@/lib/supabase/client';
import { track } from '@/lib/analytics';
import type { AvatarWithCreator, Database } from '@/types/database';
import type { SupabaseClient } from '@supabase/supabase-js';

type FilterTab = 'trending' | 'new' | 'following' | 'search';

export default function ExplorePage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { profile } = useAuth();
  const supabase = getSupabaseClient() as SupabaseClient<Database>;
  
  const [activeTab, setActiveTab] = useState<FilterTab>('trending');
  const [avatars, setAvatars] = useState<AvatarWithCreator[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasMore, setHasMore] = useState(true);
  const [selectedAvatar, setSelectedAvatar] = useState<AvatarWithCreator | null>(null);
  const [likedAvatars, setLikedAvatars] = useState<Set<string>>(new Set());
  const [following, setFollowing] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  
  const loaderRef = useRef<HTMLDivElement>(null);
  const pageRef = useRef(0);
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Load user's likes and following list
  useEffect(() => {
    const loadUserData = async () => {
      if (!profile?.id) return;

      try {
        // Get likes
        const { data: likes } = await supabase
          .from('likes')
          .select('avatar_id')
          .eq('user_id', profile.id) as { data: { avatar_id: string }[] | null };
        
        if (likes) {
          setLikedAvatars(new Set(likes.map(l => l.avatar_id)));
        }

        // Get following
        const { data: follows } = await supabase
          .from('follows')
          .select('following_id')
          .eq('follower_id', profile.id) as { data: { following_id: string }[] | null };
        
        if (follows) {
          setFollowing(follows.map(f => f.following_id));
        }
      } catch (error) {
        console.error('Failed to load user data:', error);
      }
    };

    loadUserData();
  }, [profile?.id, supabase]);

  // Search result type
  type SearchResult = {
    id: string;
    user_id: string;
    image_url: string;
    prompt: string;
    is_public: boolean;
    likes_count: number;
    comments_count: number;
    created_at: string;
    rank: number;
  };

  // Search avatars function
  const searchAvatars = useCallback(async (query: string, reset = false) => {
    if (!query.trim()) return;
    
    const offset = reset ? 0 : pageRef.current * 20;
    setIsSearching(true);

    try {
      // Format query for PostgreSQL tsquery (replace spaces with &)
      const formattedQuery = query.trim().split(/\s+/).join(' & ');
      
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data, error } = await (supabase.rpc as any)('search_avatars', {
        search_query: formattedQuery,
        result_limit: 20,
        result_offset: offset,
      }) as { data: SearchResult[] | null; error: Error | null };

      if (error) {
        // Fallback to simple ILIKE search if RPC fails
        const { data: fallbackData } = await supabase
          .from('avatars')
          .select(`
            *,
            creator:profiles!user_id (
              id,
              username,
              display_name,
              avatar_url
            )
          `)
          .eq('is_public', true)
          .ilike('prompt', `%${query}%`)
          .order('likes_count', { ascending: false })
          .range(offset, offset + 19);

        if (fallbackData) {
          if (reset) {
            setAvatars(fallbackData as unknown as AvatarWithCreator[]);
            pageRef.current = 1;
          } else {
            setAvatars(prev => [...prev, ...(fallbackData as unknown as AvatarWithCreator[])]);
            pageRef.current += 1;
          }
          setHasMore((fallbackData as unknown[]).length === 20);
        }
      } else if (data && data.length > 0) {
        // Fetch full avatar data with creator for search results
        const avatarIds = data.map((r) => r.id);
        
        const { data: fullAvatars } = await supabase
          .from('avatars')
          .select(`
            *,
            creator:profiles!user_id (
              id,
              username,
              display_name,
              avatar_url
            )
          `)
          .in('id', avatarIds);

        if (fullAvatars) {
          // Sort by original search order
          const fullAvatarsTyped = fullAvatars as unknown as AvatarWithCreator[];
          const sortedAvatars = avatarIds.map(
            (id: string) => fullAvatarsTyped.find(a => a.id === id)
          ).filter(Boolean) as AvatarWithCreator[];

          if (reset) {
            setAvatars(sortedAvatars);
            pageRef.current = 1;
          } else {
            setAvatars(prev => [...prev, ...sortedAvatars]);
            pageRef.current += 1;
          }
          setHasMore(data.length === 20);
        }
      } else {
        if (reset) setAvatars([]);
        setHasMore(false);
      }

      // Track search
      track('search_performed', { 
        query, 
        results_count: reset ? avatars.length : avatars.length 
      });
    } catch (error) {
      console.error('Search failed:', error);
    } finally {
      setIsSearching(false);
    }
  }, [supabase, avatars.length]);

  // Load avatars based on active tab
  const loadAvatars = useCallback(async (reset = false) => {
    if (!hasMore && !reset) return;

    // If in search mode, use search function
    if (activeTab === 'search' && searchQuery) {
      await searchAvatars(searchQuery, reset);
      return;
    }

    const offset = reset ? 0 : pageRef.current * 20;
    setIsLoading(true);

    try {
      const options: Parameters<typeof avatarStorageService.getPublicAvatars>[0] = {
        limit: 20,
        offset,
        orderBy: activeTab === 'trending' ? 'likes_count' : 'created_at',
      };

      if (activeTab === 'following' && following.length > 0) {
        options.following = following;
      }

      const newAvatars = await avatarStorageService.getPublicAvatars(options);
      
      if (reset) {
        setAvatars(newAvatars);
        pageRef.current = 1;
      } else {
        setAvatars(prev => [...prev, ...newAvatars]);
        pageRef.current += 1;
      }

      setHasMore(newAvatars.length === 20);
    } catch (error) {
      console.error('Failed to load avatars:', error);
    } finally {
      setIsLoading(false);
    }
  }, [activeTab, following, hasMore, searchQuery, searchAvatars]);

  // Handle search input with debounce
  const handleSearchInput = useCallback((value: string) => {
    setSearchInput(value);
    
    // Clear previous timeout
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    // Debounce search
    if (value.trim()) {
      searchTimeoutRef.current = setTimeout(() => {
        setSearchQuery(value);
        setActiveTab('search');
        pageRef.current = 0;
        setHasMore(true);
      }, 300);
    } else {
      setSearchQuery('');
      if (activeTab === 'search') {
        setActiveTab('trending');
      }
    }
  }, [activeTab]);

  // Handle search form submit
  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchInput.trim()) {
      setSearchQuery(searchInput);
      setActiveTab('search');
      pageRef.current = 0;
      setHasMore(true);
    }
  };

  // Clear search
  const clearSearch = () => {
    setSearchInput('');
    setSearchQuery('');
    setActiveTab('trending');
    pageRef.current = 0;
    setHasMore(true);
  };

  // Reset and reload when tab or search query changes
  useEffect(() => {
    pageRef.current = 0;
    setHasMore(true);
    loadAvatars(true);
  }, [activeTab, searchQuery]);

  // Cleanup search timeout on unmount
  useEffect(() => {
    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, []);

  // Infinite scroll
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !isLoading && hasMore) {
          loadAvatars();
        }
      },
      { threshold: 0.1 }
    );

    if (loaderRef.current) {
      observer.observe(loaderRef.current);
    }

    return () => observer.disconnect();
  }, [loadAvatars, isLoading, hasMore]);

  // Handle avatar detail modal from URL
  useEffect(() => {
    const avatarId = searchParams.get('avatar');
    if (avatarId) {
      const avatar = avatars.find(a => a.id === avatarId);
      if (avatar) {
        setSelectedAvatar(avatar);
      }
    }
  }, [searchParams, avatars]);

  // Handle like toggle
  const handleLikeToggle = async (avatarId: string) => {
    if (!profile) return;

    const isLiked = likedAvatars.has(avatarId);
    
    // Optimistic update
    setLikedAvatars(prev => {
      const next = new Set(prev);
      if (isLiked) {
        next.delete(avatarId);
      } else {
        next.add(avatarId);
      }
      return next;
    });

    // Update avatar likes count optimistically
    setAvatars(prev => prev.map(a => {
      if (a.id === avatarId) {
        return { ...a, likes_count: a.likes_count + (isLiked ? -1 : 1) };
      }
      return a;
    }));

    try {
      if (isLiked) {
        await supabase.from('likes').delete()
          .eq('user_id', profile.id)
          .eq('avatar_id', avatarId);
      } else {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        await (supabase.from('likes') as any).insert({
          user_id: profile.id,
          avatar_id: avatarId,
        });
      }
    } catch (error) {
      console.error('Failed to toggle like:', error);
      // Revert on error
      setLikedAvatars(prev => {
        const next = new Set(prev);
        if (isLiked) {
          next.add(avatarId);
        } else {
          next.delete(avatarId);
        }
        return next;
      });
    }
  };

  const tabs: { id: FilterTab; label: string; icon: React.ReactNode }[] = [
    {
      id: 'trending',
      label: 'Trending',
      icon: <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15.362 5.214A8.252 8.252 0 0112 21 8.25 8.25 0 016.038 7.048 8.287 8.287 0 009 9.6a8.983 8.983 0 013.361-6.867 8.21 8.21 0 003 2.48z" /><path strokeLinecap="round" strokeLinejoin="round" d="M12 18a3.75 3.75 0 00.495-7.467 5.99 5.99 0 00-1.925 3.546 5.974 5.974 0 01-2.133-1A3.75 3.75 0 0012 18z" /></svg>
    },
    {
      id: 'new',
      label: 'New',
      icon: <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
    },
    {
      id: 'following',
      label: 'Following',
      icon: <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" /></svg>
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-6 py-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <h1 className="text-3xl font-display font-bold text-white mb-2">
          Explore
        </h1>
        <p className="text-slate-400">
          Discover amazing avatars from our community
        </p>
      </motion.div>

      {/* Search Bar */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="mb-6"
      >
        <form onSubmit={handleSearchSubmit} className="relative">
          <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none">
            {isSearching ? (
              <svg className="w-5 h-5 text-slate-400 animate-spin" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
            ) : (
              <svg className="w-5 h-5 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
              </svg>
            )}
          </div>
          <input
            type="text"
            value={searchInput}
            onChange={(e) => handleSearchInput(e.target.value)}
            placeholder="Search avatars by prompt keywords..."
            className="w-full h-12 pl-12 pr-12 bg-surface-100 border border-white/[0.06] rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-accent/50 focus:border-accent/50 transition-all"
          />
          {searchInput && (
            <button
              type="button"
              onClick={clearSearch}
              className="absolute inset-y-0 right-4 flex items-center text-slate-400 hover:text-white transition-colors"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </form>
      </motion.div>

      {/* Filter Tabs (hidden when in search mode) */}
      {activeTab !== 'search' && (
        <div className="flex items-center gap-2 mb-8 overflow-x-auto pb-2">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`
                flex items-center gap-2 px-4 py-2 rounded-full font-medium text-sm
                transition-all duration-200 whitespace-nowrap
                ${activeTab === tab.id
                  ? 'bg-accent text-surface-DEFAULT'
                  : 'bg-surface-100 text-slate-400 hover:bg-surface-200 hover:text-white'
                }
              `}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>
      )}

      {/* Search Results Header */}
      {activeTab === 'search' && searchQuery && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between mb-6"
        >
          <div>
            <h2 className="text-lg font-semibold text-white">
              Search results for "{searchQuery}"
            </h2>
            <p className="text-sm text-slate-500">
              {avatars.length} avatar{avatars.length !== 1 ? 's' : ''} found
            </p>
          </div>
          <button
            onClick={clearSearch}
            className="flex items-center gap-2 px-3 py-1.5 text-sm text-slate-400 hover:text-white bg-surface-100 rounded-lg transition-colors"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
            Clear search
          </button>
        </motion.div>
      )}

      {/* Masonry Grid */}
      {(isLoading || isSearching) && avatars.length === 0 ? (
        <div className="masonry-grid">
          {[...Array(12)].map((_, i) => (
            <div
              key={i}
              className="masonry-item skeleton rounded-xl"
              style={{ height: `${200 + Math.random() * 150}px` }}
            />
          ))}
        </div>
      ) : avatars.length === 0 ? (
        <div className="text-center py-20">
          <div className="w-20 h-20 mx-auto mb-4 rounded-2xl bg-surface-100 flex items-center justify-center">
            <span className="text-4xl grayscale opacity-50">
              {activeTab === 'search' ? '🔍' : '🖼️'}
            </span>
          </div>
          <h3 className="text-xl font-semibold text-white mb-2">
            {activeTab === 'search' 
              ? 'No results found' 
              : activeTab === 'following' 
                ? 'No avatars from people you follow' 
                : 'No avatars found'}
          </h3>
          <p className="text-slate-500">
            {activeTab === 'search'
              ? 'Try different keywords or browse trending avatars'
              : activeTab === 'following' 
                ? 'Start following creators to see their work here' 
                : 'Be the first to share your creation!'
            }
          </p>
          {activeTab === 'search' && (
            <button
              onClick={clearSearch}
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-surface-100 text-white rounded-lg hover:bg-surface-200 transition-colors"
            >
              Browse Trending
            </button>
          )}
        </div>
      ) : (
        <div className="masonry-grid">
          {avatars.map((avatar, index) => {
            // Memoize expensive computations
            const isLiked = likedAvatars.has(avatar.id);
            const handleLike = () => handleLikeToggle(avatar.id);
            const handleClick = () => setSelectedAvatar(avatar);
            
            return (
            <motion.div
              key={avatar.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(index * 0.05, 0.5) }} // Cap delay at 0.5s
              className="masonry-item"
            >
              <div
                onClick={handleClick}
                className="group relative rounded-xl overflow-hidden bg-surface-100 border border-white/[0.06] cursor-pointer hover:border-accent/30 hover:shadow-glow-sm transition-all duration-300"
              >
                <img
                  src={avatar.image_url}
                  alt={avatar.prompt}
                  className="w-full h-auto object-cover"
                  loading="lazy"
                />
                
                {/* Overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                  {/* Top actions */}
                  <div className="absolute top-3 right-3" onClick={e => e.stopPropagation()}>
                    <LikeButton
                      isLiked={isLiked}
                      count={avatar.likes_count}
                      onToggle={handleLike}
                      size="sm"
                    />
                  </div>

                  {/* Bottom info */}
                  <div className="absolute bottom-0 inset-x-0 p-4">
                    <a
                      href={`/profile/${avatar.creator?.username}`}
                      onClick={e => e.stopPropagation()}
                      className="flex items-center gap-2 hover:opacity-80 transition-opacity"
                    >
                      <UserAvatar
                        src={avatar.creator?.avatar_url}
                        username={avatar.creator?.username}
                        size="sm"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-white truncate">
                          {avatar.creator?.display_name || avatar.creator?.username}
                        </p>
                        <p className="text-xs text-slate-400">@{avatar.creator?.username}</p>
                      </div>
                    </a>
                  </div>
                </div>
              </div>
            </motion.div>
            );
          })}
        </div>
      )}

      {/* Load more trigger */}
      <div ref={loaderRef} className="h-20 flex items-center justify-center">
        {(isLoading || isSearching) && avatars.length > 0 && (
          <div className="flex items-center gap-3 text-slate-400">
            <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
            Loading more...
          </div>
        )}
      </div>

      {/* Avatar Detail Modal */}
      <AnimatePresence>
        {selectedAvatar && (
          <AvatarDetailModal
            avatar={selectedAvatar}
            isLiked={likedAvatars.has(selectedAvatar.id)}
            onLikeToggle={() => handleLikeToggle(selectedAvatar.id)}
            onClose={() => setSelectedAvatar(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

// Avatar Detail Modal Component
function AvatarDetailModal({
  avatar,
  isLiked,
  onLikeToggle,
  onClose,
}: {
  avatar: AvatarWithCreator;
  isLiked: boolean;
  onLikeToggle: () => void;
  onClose: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        onClick={e => e.stopPropagation()}
        className="relative max-w-4xl w-full max-h-[90vh] bg-surface-50 border border-white/10 rounded-2xl overflow-hidden flex flex-col md:flex-row"
      >
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-10 p-2 bg-black/50 hover:bg-black/70 rounded-full text-white transition-colors"
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        {/* Image */}
        <div className="flex-1 bg-surface-100">
          <img
            src={avatar.image_url}
            alt={avatar.prompt}
            className="w-full h-full object-contain"
          />
        </div>

        {/* Details */}
        <div className="w-full md:w-80 p-6 flex flex-col">
          {/* Creator */}
          <a
            href={`/profile/${avatar.creator?.username}`}
            className="flex items-center gap-3 mb-6 hover:opacity-80 transition-opacity"
          >
            <UserAvatar
              src={avatar.creator?.avatar_url}
              username={avatar.creator?.username}
              size="md"
            />
            <div>
              <p className="font-medium text-white">
                {avatar.creator?.display_name || avatar.creator?.username}
              </p>
              <p className="text-sm text-slate-400">@{avatar.creator?.username}</p>
            </div>
          </a>

          {/* Prompt */}
          <div className="flex-1 mb-6">
            <h4 className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-2">
              Prompt
            </h4>
            <p className="text-sm text-slate-300 leading-relaxed">
              {avatar.prompt}
            </p>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-3 pt-4 border-t border-white/10">
            <LikeButton
              isLiked={isLiked}
              count={avatar.likes_count}
              onToggle={onLikeToggle}
              size="lg"
            />
            
            <button className="flex-1 py-2.5 bg-surface-100 border border-white/10 rounded-xl text-sm font-medium text-slate-300 hover:bg-surface-200 transition-colors">
              Share
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

