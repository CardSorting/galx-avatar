'use client';

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { useAuth } from '@/components/providers/AuthProvider';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { FollowButton } from '@/components/ui/FollowButton';
import { LikeButton } from '@/components/ui/LikeButton';
import { getSupabaseClient } from '@/lib/supabase/client';
import type { Profile, DBAvatar, Collection } from '@/types/database';

type ProfileTab = 'creations' | 'collections' | 'liked';

export default function ProfilePage() {
  const params = useParams();
  const username = params.username as string;
  const { profile: currentUser } = useAuth();
  const supabase = getSupabaseClient();

  const [profileUser, setProfileUser] = useState<Profile | null>(null);
  const [avatars, setAvatars] = useState<DBAvatar[]>([]);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [likedAvatars, setLikedAvatars] = useState<DBAvatar[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isFollowing, setIsFollowing] = useState(false);
  const [isFollowedBy, setIsFollowedBy] = useState(false);
  const [activeTab, setActiveTab] = useState<ProfileTab>('creations');
  const [userLikes, setUserLikes] = useState<Set<string>>(new Set());

  const isOwnProfile = currentUser?.username === username;

  // Load profile data
  useEffect(() => {
    const loadProfile = async () => {
      setIsLoading(true);
      
      try {
        // Get profile first (needed for subsequent queries)
        // Select only needed columns to reduce payload size
        const { data: profile, error } = await supabase
          .from('profiles')
          .select('id, username, display_name, avatar_url, bio, followers_count, following_count, total_likes, created_at')
          .eq('username', username)
          .single();

        if (error) throw error;
        // Type assertion: we selected only needed columns, but state expects full Profile type
        // This is safe because we only use the selected fields in the UI
        setProfileUser(profile as typeof profileUser);

        // Parallelize all independent queries
        // Select only needed columns to reduce payload size
        const [avatarsResult, collectionsResult, followResult, likesResult] = await Promise.all([
          // Get avatars - only public fields needed for display
          supabase
            .from('avatars')
            .select('id, image_url, prompt, likes_count, comments_count, created_at')
            .eq('user_id', profile.id)
            .eq('is_public', true)
            .order('created_at', { ascending: false }),
          
          // Get collections - only public fields needed
          supabase
            .from('collections')
            .select('id, name, description, cover_url, avatar_count, is_public, created_at')
            .eq('user_id', profile.id)
            .eq('is_public', true)
            .order('created_at', { ascending: false }),
          
          // Check follow status if logged in
          currentUser && currentUser.id !== profile.id
            ? supabase
                .from('follows')
                .select('follower_id, following_id')
                .or(`and(follower_id.eq.${currentUser.id},following_id.eq.${profile.id}),and(follower_id.eq.${profile.id},following_id.eq.${currentUser.id})`)
            : Promise.resolve({ data: null, error: null }),
          
          // Get current user's likes
          currentUser
            ? supabase
                .from('likes')
                .select('avatar_id')
                .eq('user_id', currentUser.id)
            : Promise.resolve({ data: null, error: null }),
        ]);

        // Type assertions: we selected only needed columns, but state expects full types
        // This is safe because we only use the selected fields in the UI
        setAvatars((avatarsResult.data || []) as typeof avatars);
        setCollections((collectionsResult.data || []) as typeof collections);

        // Process follow status
        if (followResult.data) {
          setIsFollowing(followResult.data.some(f => f.follower_id === currentUser?.id));
          setIsFollowedBy(followResult.data.some(f => f.following_id === currentUser?.id));
        }

        // Process likes
        if (likesResult.data) {
          setUserLikes(new Set(likesResult.data.map(l => l.avatar_id)));
        }
      } catch (error) {
        console.error('Failed to load profile:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadProfile();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [username, currentUser?.id]); // Only depend on username and user ID, not entire objects

  // Load liked avatars when tab changes
  useEffect(() => {
    const loadLikedAvatars = async () => {
      if (activeTab !== 'liked' || !profileUser) return;

      const { data } = await supabase
        .from('likes')
        .select(`
          avatar:avatars (*)
        `)
        .eq('user_id', profileUser.id)
        .order('created_at', { ascending: false });

      if (data) {
        setLikedAvatars(data.map(d => d.avatar as unknown as DBAvatar).filter(Boolean));
      }
    };

    loadLikedAvatars();
  }, [activeTab, profileUser]); // supabase is a singleton, no need to include in dependencies

  // Handle follow toggle
  const handleFollowToggle = async () => {
    if (!currentUser || !profileUser) return;

    const wasFollowing = isFollowing;
    setIsFollowing(!isFollowing);

    try {
      if (wasFollowing) {
        await supabase.from('follows').delete()
          .eq('follower_id', currentUser.id)
          .eq('following_id', profileUser.id);
      } else {
        await supabase.from('follows').insert({
          follower_id: currentUser.id,
          following_id: profileUser.id,
        });
      }
    } catch (error) {
      console.error('Failed to toggle follow:', error);
      setIsFollowing(wasFollowing);
    }
  };

  // Handle like toggle
  const handleLikeToggle = async (avatarId: string) => {
    if (!currentUser) return;

    const isLiked = userLikes.has(avatarId);
    
    setUserLikes(prev => {
      const next = new Set(prev);
      if (isLiked) {
        next.delete(avatarId);
      } else {
        next.add(avatarId);
      }
      return next;
    });

    setAvatars(prev => prev.map(a => {
      if (a.id === avatarId) {
        return { ...a, likes_count: a.likes_count + (isLiked ? -1 : 1) };
      }
      return a;
    }));

    try {
      if (isLiked) {
        await supabase.from('likes').delete()
          .eq('user_id', currentUser.id)
          .eq('avatar_id', avatarId);
      } else {
        await supabase.from('likes').insert({
          user_id: currentUser.id,
          avatar_id: avatarId,
        });
      }
    } catch (error) {
      console.error('Failed to toggle like:', error);
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-5xl mx-auto px-6 py-8">
        <div className="animate-pulse">
          <div className="h-48 bg-surface-100 rounded-2xl mb-6" />
          <div className="flex items-end gap-6 -mt-16 px-6">
            <div className="w-32 h-32 rounded-full bg-surface-200 border-4 border-surface" />
            <div className="flex-1 pb-4">
              <div className="h-8 w-48 bg-surface-200 rounded mb-2" />
              <div className="h-4 w-32 bg-surface-200 rounded" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!profileUser) {
    return (
      <div className="max-w-5xl mx-auto px-6 py-20 text-center">
        <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-surface-100 flex items-center justify-center">
          <span className="text-4xl">👤</span>
        </div>
        <h1 className="text-2xl font-bold text-white mb-2">User not found</h1>
        <p className="text-slate-400">@{username} doesn't exist</p>
      </div>
    );
  }

  const tabs: { id: ProfileTab; label: string; count: number }[] = [
    { id: 'creations', label: 'Creations', count: avatars.length },
    { id: 'collections', label: 'Collections', count: collections.length },
    { id: 'liked', label: 'Liked', count: profileUser.total_likes },
  ];

  return (
    <div className="max-w-5xl mx-auto px-6 py-8">
      {/* Cover Image */}
      <div className="relative h-48 md:h-64 rounded-2xl overflow-hidden bg-gradient-to-br from-accent/20 via-surface-100 to-magenta/20">
        {profileUser.cover_url && (
          <img
            src={profileUser.cover_url}
            alt="Cover"
            className="w-full h-full object-cover"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-surface via-transparent to-transparent" />
      </div>

      {/* Profile Info */}
      <div className="relative px-6 -mt-16">
        <div className="flex flex-col md:flex-row md:items-end gap-6">
          {/* Avatar */}
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="relative"
          >
            <div className="w-32 h-32 rounded-full border-4 border-surface overflow-hidden bg-surface-100 shadow-xl">
              <UserAvatar
                src={profileUser.avatar_url}
                username={profileUser.username}
                displayName={profileUser.display_name}
                size="xl"
                isPro={profileUser.tier !== 'free'}
              />
            </div>
          </motion.div>

          {/* Info */}
          <div className="flex-1 pb-4">
            <div className="flex flex-col md:flex-row md:items-center gap-4">
              <div>
                <h1 className="text-2xl font-bold text-white">
                  {profileUser.display_name || profileUser.username}
                </h1>
                <p className="text-slate-400">@{profileUser.username}</p>
              </div>

              {!isOwnProfile && currentUser && (
                <FollowButton
                  isFollowing={isFollowing}
                  isFollowedBy={isFollowedBy}
                  onToggle={handleFollowToggle}
                  size="md"
                />
              )}

              {isOwnProfile && (
                <a
                  href="/settings"
                  className="px-4 py-2 bg-surface-100 border border-white/10 rounded-full text-sm font-medium text-slate-300 hover:bg-surface-200 transition-colors"
                >
                  Edit Profile
                </a>
              )}
            </div>

            {profileUser.bio && (
              <p className="mt-4 text-slate-300 max-w-lg">{profileUser.bio}</p>
            )}

            {/* Stats */}
            <div className="flex items-center gap-6 mt-4">
              <div className="text-center">
                <span className="text-xl font-bold text-white">{avatars.length}</span>
                <span className="text-sm text-slate-500 ml-1">creations</span>
              </div>
              <div className="text-center">
                <span className="text-xl font-bold text-white">{profileUser.followers_count}</span>
                <span className="text-sm text-slate-500 ml-1">followers</span>
              </div>
              <div className="text-center">
                <span className="text-xl font-bold text-white">{profileUser.following_count}</span>
                <span className="text-sm text-slate-500 ml-1">following</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 mt-8 mb-6 border-b border-white/[0.06] overflow-x-auto">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`
              px-4 py-3 text-sm font-medium whitespace-nowrap
              transition-colors relative
              ${activeTab === tab.id ? 'text-white' : 'text-slate-400 hover:text-slate-200'}
            `}
          >
            {tab.label}
            <span className="ml-2 text-xs text-slate-500">({tab.count})</span>
            {activeTab === tab.id && (
              <motion.div
                layoutId="profileTab"
                className="absolute bottom-0 inset-x-0 h-0.5 bg-accent"
              />
            )}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {activeTab === 'creations' && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {avatars.map((avatar) => (
            <motion.div
              key={avatar.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="avatar-card group"
            >
              <img
                src={avatar.image_url}
                alt={avatar.prompt}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
                <div className="absolute bottom-3 inset-x-3 flex items-center justify-between">
                  <LikeButton
                    isLiked={userLikes.has(avatar.id)}
                    count={avatar.likes_count}
                    onToggle={() => handleLikeToggle(avatar.id)}
                    size="sm"
                  />
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {activeTab === 'collections' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {collections.length === 0 ? (
            <div className="col-span-2 text-center py-12">
              <p className="text-slate-500">No public collections yet</p>
            </div>
          ) : (
            collections.map((collection) => (
              <a
                key={collection.id}
                href={`/collections/${collection.id}`}
                className="flex gap-4 p-4 bg-surface-50 border border-white/[0.06] rounded-xl hover:border-white/[0.12] transition-colors"
              >
                <div className="w-20 h-20 rounded-lg bg-surface-200 overflow-hidden flex-shrink-0">
                  {collection.cover_url && (
                    <img
                      src={collection.cover_url}
                      alt={collection.name}
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>
                <div>
                  <h3 className="font-semibold text-white">{collection.name}</h3>
                  {collection.description && (
                    <p className="text-sm text-slate-400 line-clamp-2 mt-1">
                      {collection.description}
                    </p>
                  )}
                  <p className="text-xs text-slate-500 mt-2">
                    {collection.avatar_count} avatars
                  </p>
                </div>
              </a>
            ))
          )}
        </div>
      )}

      {activeTab === 'liked' && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {likedAvatars.length === 0 ? (
            <div className="col-span-4 text-center py-12">
              <p className="text-slate-500">No liked avatars yet</p>
            </div>
          ) : (
            likedAvatars.map((avatar) => (
              <div key={avatar.id} className="avatar-card">
                <img
                  src={avatar.image_url}
                  alt={avatar.prompt}
                  className="w-full h-full object-cover"
                />
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

