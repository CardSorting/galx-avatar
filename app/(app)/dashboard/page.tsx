'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { useAuth } from '@/components/providers/AuthProvider';
import { UsageBar } from '@/components/ui/UsageBar';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { usageService } from '@/lib/supabase/usage';
import { avatarStorageService } from '@/lib/supabase/storage';
import type { DBAvatar, AvatarWithCreator } from '@/types/database';

export default function DashboardPage() {
  const { profile, subscription } = useAuth();
  const [recentAvatars, setRecentAvatars] = useState<DBAvatar[]>([]);
  const [trendingAvatars, setTrendingAvatars] = useState<AvatarWithCreator[]>([]);
  const [usageStats, setUsageStats] = useState<{
    generations: { used: number; limit: number; percentage: number };
    edits: { used: number; limit: number; percentage: number };
  } | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadDashboardData = async () => {
      if (!profile) return;

      try {
        // Load recent user avatars
        const userAvatars = await avatarStorageService.getUserAvatars(profile.id);
        setRecentAvatars(userAvatars.slice(0, 6));

        // Load trending from community
        const trending = await avatarStorageService.getPublicAvatars({
          limit: 8,
          orderBy: 'likes_count',
        });
        setTrendingAvatars(trending);

        // Load usage stats
        const tier = subscription?.tier || 'free';
        const stats = await usageService.getUsageStats(profile.id, tier);
        setUsageStats(stats);
      } catch (error) {
        console.error('Failed to load dashboard data:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadDashboardData();
  }, [profile, subscription]);

  const greeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <h1 className="text-3xl font-display font-bold text-white mb-2">
          {greeting()}, {profile?.display_name || profile?.username || 'Creator'}!
        </h1>
        <p className="text-slate-400">
          Ready to create something amazing?
        </p>
      </motion.div>

      {/* Quick Actions Grid */}
      <div className="grid md:grid-cols-3 gap-6 mb-12">
        {/* Create CTA */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <Link
            href="/create"
            className="group block h-full p-6 bg-gradient-to-br from-accent/20 via-surface-100 to-magenta/20 border border-accent/20 rounded-2xl hover:border-accent/40 transition-all"
          >
            <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-accent to-magenta flex items-center justify-center mb-4 group-hover:scale-110 transition-transform shadow-lg shadow-accent/20">
              <svg className="w-7 h-7 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
              </svg>
            </div>
            <h3 className="text-xl font-semibold text-white mb-2">Create New Avatar</h3>
            <p className="text-slate-400">Generate a unique AI avatar from your description</p>
          </Link>
        </motion.div>

        {/* Usage Stats */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="p-6 bg-surface-50 border border-white/[0.06] rounded-2xl"
        >
          <h3 className="text-lg font-semibold text-white mb-4">This Month's Usage</h3>
          {isLoading ? (
            <div className="space-y-4">
              <div className="h-16 skeleton rounded-xl" />
              <div className="h-16 skeleton rounded-xl" />
            </div>
          ) : usageStats ? (
            <div className="space-y-4">
              <UsageBar
                used={usageStats.generations.used}
                limit={usageStats.generations.limit}
                label="Generations"
                showUpgrade={subscription?.tier === 'free'}
              />
              <UsageBar
                used={usageStats.edits.used}
                limit={usageStats.edits.limit}
                label="Edits"
                showUpgrade={false}
              />
            </div>
          ) : null}
        </motion.div>

        {/* Quick Stats */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="p-6 bg-surface-50 border border-white/[0.06] rounded-2xl"
        >
          <h3 className="text-lg font-semibold text-white mb-4">Your Stats</h3>
          <div className="grid grid-cols-2 gap-4">
            {[
              { label: 'Avatars', value: recentAvatars.length, icon: '🎨' },
              { label: 'Likes', value: profile?.total_likes || 0, icon: '❤️' },
              { label: 'Followers', value: profile?.followers_count || 0, icon: '👥' },
              { label: 'Following', value: profile?.following_count || 0, icon: '👤' },
            ].map((stat) => (
              <div key={stat.label} className="text-center p-3 bg-surface-100 rounded-xl">
                <span className="text-2xl">{stat.icon}</span>
                <div className="text-2xl font-bold text-white mt-1">{stat.value}</div>
                <div className="text-xs text-slate-500">{stat.label}</div>
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* Recent Creations */}
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="mb-12"
      >
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold text-white">Recent Creations</h2>
          <Link href="/vault" className="text-sm text-accent hover:text-accent-400 transition-colors">
            View All →
          </Link>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="aspect-square skeleton rounded-xl" />
            ))}
          </div>
        ) : recentAvatars.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {recentAvatars.map((avatar) => (
              <Link
                key={avatar.id}
                href={`/studio?id=${avatar.id}`}
                className="avatar-card"
              >
                <img
                  src={avatar.image_url}
                  alt={avatar.prompt}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
              </Link>
            ))}
          </div>
        ) : (
          <div className="text-center py-12 bg-surface-50 border border-dashed border-white/10 rounded-2xl">
            <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-surface-100 flex items-center justify-center">
              <span className="text-3xl grayscale opacity-50">🎨</span>
            </div>
            <h3 className="text-lg font-semibold text-white mb-2">No avatars yet</h3>
            <p className="text-slate-500 mb-4">Create your first avatar to get started!</p>
            <Link
              href="/create"
              className="inline-flex items-center gap-2 px-4 py-2 bg-accent text-surface-DEFAULT rounded-lg font-medium hover:bg-accent-400 transition-colors"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
              </svg>
              Create Avatar
            </Link>
          </div>
        )}
      </motion.section>

      {/* Trending from Community */}
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
      >
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold text-white">Trending in Community</h2>
          <Link href="/explore" className="text-sm text-accent hover:text-accent-400 transition-colors">
            Explore All →
          </Link>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="aspect-square skeleton rounded-xl" />
            ))}
          </div>
        ) : trendingAvatars.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {trendingAvatars.slice(0, 4).map((avatar) => (
              <Link
                key={avatar.id}
                href={`/explore?avatar=${avatar.id}`}
                className="avatar-card group"
              >
                <img
                  src={avatar.image_url}
                  alt={avatar.prompt}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                <div className="absolute bottom-0 inset-x-0 p-3 opacity-0 group-hover:opacity-100 transition-opacity">
                  <div className="flex items-center gap-2">
                    <UserAvatar
                      src={avatar.creator?.avatar_url}
                      username={avatar.creator?.username}
                      size="xs"
                    />
                    <span className="text-xs text-white truncate">
                      @{avatar.creator?.username}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 mt-2 text-xs text-slate-300">
                    <span className="flex items-center gap-1">
                      <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M11.645 20.91l-.007-.003-.022-.012a15.247 15.247 0 01-.383-.218 25.18 25.18 0 01-4.244-3.17C4.688 15.36 2.25 12.174 2.25 8.25 2.25 5.322 4.714 3 7.688 3A5.5 5.5 0 0112 5.052 5.5 5.5 0 0116.313 3c2.973 0 5.437 2.322 5.437 5.25 0 3.925-2.438 7.111-4.739 9.256a25.175 25.175 0 01-4.244 3.17 15.247 15.247 0 01-.383.219l-.022.012-.007.004-.003.001a.752.752 0 01-.704 0l-.003-.001z" />
                      </svg>
                      {avatar.likes_count}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="text-center py-12 bg-surface-50 border border-dashed border-white/10 rounded-2xl">
            <p className="text-slate-500">No trending avatars yet</p>
          </div>
        )}
      </motion.section>
    </div>
  );
}

