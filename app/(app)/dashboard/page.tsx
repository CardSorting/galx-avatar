'use client';

import React, { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { useAuth } from '@/components/providers/AuthProvider';
import { UsageBar } from '@/components/ui/UsageBar';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { usageService } from '@/lib/supabase/usage';
import { avatarStorageService } from '@/lib/supabase/storage';
import { deduplicateRequest } from '@/lib/shared/request-deduplication';
import type { DBAvatar, AvatarWithCreator } from '@/types/database';

export default function DashboardPage() {
  const { user, profile, subscription } = useAuth();
  const [recentAvatars, setRecentAvatars] = useState<DBAvatar[]>([]);
  const [trendingAvatars, setTrendingAvatars] = useState<AvatarWithCreator[]>([]);
  const [usageStats, setUsageStats] = useState<{
    generations: { used: number; limit: number; percentage: number };
    edits: { used: number; limit: number; percentage: number };
  } | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadDashboardData = async () => {
      // Wait for user to be available (from session), profile can load later
      const userId = profile?.id || user?.id;
      if (!userId) return;

      setIsLoading(true);

      try {
        // Load all data in parallel for maximum performance with request deduplication
        const tier = subscription?.tier || 'free';
        
        const [userAvatarsResult, trendingResult, statsResult] = await Promise.allSettled([
          deduplicateRequest(
            `user-avatars-${userId}-6`,
            () => avatarStorageService.getUserAvatars(userId, { limit: 6 })
          ),
          deduplicateRequest(
            'trending-avatars',
            () => avatarStorageService.getPublicAvatars({
              limit: 8,
              orderBy: 'likes_count',
            })
          ),
          deduplicateRequest(
            `usage-stats-${userId}-${tier}`,
            () => usageService.getUsageStats(userId, tier)
          ),
        ]);

        // Handle results independently - don't fail all if one fails
        if (userAvatarsResult.status === 'fulfilled') {
          setRecentAvatars(userAvatarsResult.value.slice(0, 6));
        } else {
          console.error('Failed to load user avatars:', userAvatarsResult.reason);
        }

        if (trendingResult.status === 'fulfilled') {
          setTrendingAvatars(trendingResult.value);
        } else {
          console.error('Failed to load trending avatars:', trendingResult.reason);
        }

        if (statsResult.status === 'fulfilled') {
          setUsageStats(statsResult.value);
        } else {
          console.error('Failed to load usage stats:', statsResult.reason);
        }
      } catch (error) {
        console.error('Failed to load dashboard data:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadDashboardData();
  }, [profile?.id, user?.id, subscription?.tier]); // Use user.id as fallback if profile not loaded yet

  // Memoize greeting to avoid recalculation
  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  }, []); // Only calculate once per mount

  return (
    <div className="max-w-7xl mx-auto px-6 py-8">
      {/* Hero */}
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden mb-10 rounded-3xl border border-white/[0.08] glass-strong px-6 py-8 md:px-10 md:py-10"
        id="top"
      >
        <div className="absolute inset-0 bg-gradient-to-r from-accent/10 via-transparent to-magenta/10" />
        <div className="absolute -right-16 -top-16 w-64 h-64 bg-magenta/20 blur-3xl" />
        <div className="relative flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-white/[0.08] bg-white/[0.05] text-xs uppercase tracking-[0.08em] text-slate-300">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full rounded-full bg-accent opacity-75 animate-ping" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-accent" />
              </span>
              Dashboard
            </div>
            <div className="space-y-2">
              <h1 className="text-4xl md:text-5xl font-display font-bold text-white leading-tight">
                {greeting}, {profile?.display_name || profile?.username || user?.email?.split('@')[0] || 'Creator'}.
              </h1>
              <p className="text-lg text-slate-300 max-w-2xl">
                Everything you need to design, refine, and ship your next avatar drop.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-sm text-slate-200">
              <div className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-white/[0.06] border border-white/[0.08]">
                <span className="w-6 h-6 rounded-lg bg-gradient-to-br from-accent to-magenta text-center text-sm flex items-center justify-center text-white">
                  ⚡
                </span>
                <div className="flex flex-col leading-tight">
                  <span className="text-[11px] uppercase tracking-[0.12em] text-slate-400">Plan</span>
                  <span className="font-semibold text-white">
                    {(subscription?.tier || 'free').replace(/^\w/, (c) => c.toUpperCase())}
                  </span>
                </div>
              </div>
              <div className="inline-flex items-center gap-3 px-3 py-2 rounded-xl bg-white/[0.05] border border-white/[0.07]">
                <div className="flex items-center gap-2 text-slate-200">
                  <div className="w-8 h-8 rounded-lg bg-accent/15 border border-accent/40 flex items-center justify-center text-accent">
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6l3 3" />
                    </svg>
                  </div>
                  <div className="flex flex-col leading-tight">
                    <span className="text-[11px] uppercase tracking-[0.12em] text-slate-400">Generations</span>
                    <span className="font-semibold text-white">
                      {usageStats ? `${usageStats.generations.used}/${usageStats.generations.limit}` : 'Loading...'}
                    </span>
                  </div>
                </div>
              </div>
              <div className="inline-flex items-center gap-3 px-3 py-2 rounded-xl bg-white/[0.05] border border-white/[0.07]">
                <div className="flex items-center gap-2 text-slate-200">
                  <div className="w-8 h-8 rounded-lg bg-magenta/15 border border-magenta/40 flex items-center justify-center text-magenta">
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3 5h18M9 3v4m6-4v4M5 9h14v10a2 2 0 01-2 2H7a2 2 0 01-2-2V9z" />
                    </svg>
                  </div>
                  <div className="flex flex-col leading-tight">
                    <span className="text-[11px] uppercase tracking-[0.12em] text-slate-400">Vault</span>
                    <span className="font-semibold text-white">{recentAvatars.length} saved</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="md:max-w-sm w-full">
            <div className="p-5 rounded-2xl border border-white/[0.08] bg-white/[0.04] backdrop-blur">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-accent to-magenta flex items-center justify-center text-white shadow-lg shadow-magenta/20">
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14M12 5l7 7-7 7" />
                    </svg>
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-[0.14em] text-slate-400">Next up</p>
                    <p className="text-sm font-semibold text-white">Ship a new collection</p>
                  </div>
                </div>
                {subscription?.tier === 'free' && (
                  <Link
                    href="/pricing"
                    className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-gradient-to-r from-amber-500/20 to-orange-500/20 border border-amber-400/30 text-amber-200 text-xs font-semibold hover:from-amber-500/30 hover:to-orange-500/30 transition-all"
                  >
                    Upgrade
                  </Link>
                )}
              </div>
              <div className="space-y-3 text-sm text-slate-200">
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 text-accent">•</span>
                  <span>Start in Studio for prompts, styles, and revisions in one flow.</span>
                </div>
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 text-accent">•</span>
                  <span>Use Quick Create for a fast idea, then polish inside the editor.</span>
                </div>
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 text-accent">•</span>
                  <span>Share to the community to climb the trending board.</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </motion.section>

      <div className="h-px bg-white/5 mb-10" />

      {/* Section shortcuts */}
      <div className="mb-8 md:sticky md:top-6 md:z-10">
        <div className="flex flex-wrap gap-3">
          {[
            { href: '#create-flow', label: 'Create', icon: '🎨' },
            { href: '#monitor', label: 'Usage', icon: '📊' },
            { href: '#recent', label: 'Recent', icon: '🗂️' },
            { href: '#community', label: 'Community', icon: '🌐' },
          ].map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-white/[0.08] bg-white/[0.04] text-sm font-medium text-slate-200 hover:border-accent/50 hover:text-white hover:shadow-glow transition-all"
            >
              <span>{item.icon}</span>
              <span>{item.label}</span>
            </a>
          ))}
        </div>
      </div>

      {/* Quick Actions */}
      <section id="create-flow" className="mb-12">
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-1 h-5 bg-gradient-to-b from-accent to-magenta rounded-full" />
            <span className="text-xs uppercase tracking-[0.18em] text-slate-400">Creation</span>
          </div>
          <div className="space-y-3">
            <h2 className="text-3xl md:text-4xl font-display font-bold text-white">Choose your flow</h2>
            <p className="text-lg text-slate-300 max-w-2xl">Pick a path: deep Studio sessions, rapid drafts, or organize the vault.</p>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
        {/* Studio CTA - Primary Action */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.12 }}
          className="lg:col-span-2"
        >
          <Link
            href="/studio"
            className="group block h-full p-10 glass-strong rounded-2xl border-2 border-accent/50 hover:border-accent/70 hover:shadow-glow transition-all relative overflow-hidden"
          >
            <div className="absolute inset-0 bg-gradient-to-br from-accent/15 via-accent/8 to-magenta/16 opacity-90" />
            <div className="absolute -right-12 -bottom-16 w-48 h-48 bg-magenta/30 blur-3xl" />
            <div className="relative z-10">
              <div className="flex items-start justify-between mb-8">
                <div className="flex items-center gap-4">
                  <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-accent to-magenta flex items-center justify-center group-hover:scale-110 transition-transform shadow-xl shadow-accent/40">
                    <span className="text-4xl">🍌</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-sm uppercase tracking-[0.14em] text-accent font-bold">Primary flow</span>
                    <span className="text-base text-slate-200 font-medium">Full control, guided steps</span>
                  </div>
                </div>
                <div className="px-4 py-2 bg-accent/20 border border-accent/40 rounded-full text-sm font-bold text-white">
                  Studio
                </div>
              </div>
              <h3 className="text-3xl md:text-4xl font-display font-bold text-white mb-4 leading-tight">Open Studio</h3>
              <p className="text-slate-100 text-lg md:text-xl mb-8 leading-relaxed max-w-xl font-medium">
                Ideate, collect inspiration, generate, and polish without leaving the editor.
              </p>
              <div className="grid sm:grid-cols-3 gap-4 text-sm font-semibold text-white">
                {[
                  { step: '1', title: 'Prompt & references', hint: 'Mood, pose, vibe' },
                  { step: '2', title: 'Generate & edit', hint: 'Iterate with tools' },
                  { step: '3', title: 'Publish', hint: 'Share or stash' },
                ].map((item) => (
                  <div
                    key={item.step}
                    className="relative p-4 rounded-xl border border-white/20 bg-white/8 group-hover:border-white/40 transition-colors hover:bg-white/10"
                  >
                    <div className="flex items-center gap-3 mb-2">
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-accent/20 border border-accent/40 text-sm font-bold">
                        {item.step}
                      </span>
                      <span className="text-base font-semibold">{item.title}</span>
                    </div>
                    <p className="text-sm text-slate-200">{item.hint}</p>
                  </div>
                ))}
              </div>
            </div>
          </Link>
        </motion.div>

        {/* Quick Create */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.18 }}
        >
          <Link
            href="/create"
            className="group block h-full p-7 glass rounded-2xl border border-accent/30 hover:border-accent/60 hover:shadow-lg hover:shadow-accent/20 transition-all relative overflow-hidden"
          >
            <div className="absolute inset-0 opacity-0 group-hover:opacity-100 bg-gradient-to-br from-accent/10 to-magenta/10 transition-opacity" />
            <div className="relative">
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-3">
                  <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-accent to-magenta flex items-center justify-center group-hover:scale-110 transition-transform shadow-lg shadow-accent/25">
                    <svg className="w-7 h-7 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                    </svg>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-sm uppercase tracking-[0.14em] text-slate-400 font-semibold">Fast Track</span>
                    <span className="text-base text-slate-200 font-medium">One-shot idea</span>
                  </div>
                </div>
                <div className="px-3 py-1.5 text-sm font-bold rounded-full bg-accent/15 border border-accent/30 text-accent uppercase tracking-wide">
                  Quick Create
                </div>
              </div>
              <h3 className="text-2xl font-display font-bold text-white mb-3 leading-tight">Rapid generate</h3>
              <p className="text-slate-200 text-base leading-relaxed mb-5 font-medium">Ship an idea in seconds. Perfect for drafts and quick inspiration.</p>
              <div className="flex items-center justify-between">
                <div className="inline-flex items-center gap-2 text-base font-bold text-accent group-hover:translate-x-1 transition-transform">
                  <span>Generate now</span>
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </div>
                <div className="text-sm uppercase tracking-wide text-slate-400 font-semibold">~30s</div>
              </div>
            </div>
          </Link>
        </motion.div>

        {/* Vault */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.22 }}
        >
          <Link
            href="/vault"
            className="group block h-full p-7 glass rounded-2xl border border-accent/30 hover:border-magenta/60 hover:shadow-lg hover:shadow-magenta/20 transition-all relative overflow-hidden"
          >
            <div className="absolute inset-0 opacity-0 group-hover:opacity-100 bg-gradient-to-br from-magenta/10 to-accent/10 transition-opacity" />
            <div className="relative">
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-3">
                  <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-magenta to-purple-500 flex items-center justify-center group-hover:scale-110 transition-transform shadow-lg shadow-magenta/25">
                    <svg className="w-7 h-7 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 9.75V19.5A1.5 1.5 0 006 21h12a1.5 1.5 0 001.5-1.5V9.75m-15 0L12 3l7.5 6.75m-15 0H21" />
                    </svg>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-sm uppercase tracking-[0.14em] text-slate-400 font-semibold">Library</span>
                    <span className="text-base text-slate-200 font-medium">Archive & series</span>
                  </div>
                </div>
                <div className="px-3 py-1.5 text-sm font-bold rounded-full bg-magenta/15 border border-magenta/30 text-magenta uppercase tracking-wide">
                  Vault
                </div>
              </div>
              <h3 className="text-2xl font-display font-bold text-white mb-3 leading-tight">Organize your work</h3>
              <p className="text-slate-200 text-base leading-relaxed mb-5 font-medium">Revisit prompts, bundle collections, and keep the best sets together.</p>
              <div className="flex items-center justify-between">
                <div className="inline-flex items-center gap-2 text-base font-bold text-magenta group-hover:translate-x-1 transition-transform">
                  <span>Browse {recentAvatars.length ? `${recentAvatars.length} pieces` : 'collection'}</span>
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </div>
                <div className="text-sm uppercase tracking-wide text-slate-400 font-semibold">Save</div>
              </div>
            </div>
          </Link>
        </motion.div>
        </div>
      </section>

      {/* Stats Grid */}
      <section id="monitor" className="mb-12">
        <div className="flex flex-col gap-2 mb-4">
          <div className="flex items-center gap-2">
            <div className="w-1 h-5 bg-gradient-to-b from-accent to-magenta rounded-full" />
            <span className="text-xs uppercase tracking-[0.18em] text-slate-400">Monitor</span>
          </div>
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-2">
            <h2 className="text-2xl font-display font-bold text-white">Usage & reach</h2>
            <p className="text-sm text-slate-400">Stay within limits and watch your audience move.</p>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
        {/* Usage Stats */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          className="relative p-6 glass rounded-2xl overflow-hidden border border-white/[0.07]"
        >
          <div className="absolute -right-6 -top-10 w-32 h-32 bg-accent/10 blur-3xl" />
          <div className="relative flex items-start justify-between mb-6">
            <div className="flex items-center gap-2">
              <div className="w-1 h-5 bg-gradient-to-b from-accent to-magenta rounded-full" />
              <div>
                <h3 className="text-lg font-display font-bold text-white">This Month's Usage</h3>
                <p className="text-xs uppercase tracking-[0.18em] text-slate-400">Keep an eye on your runway</p>
              </div>
            </div>
            <div className="px-3 py-1.5 rounded-full bg-white/[0.06] border border-white/[0.08] text-xs font-semibold text-slate-200">
              {(subscription?.tier || 'Free').toString().replace(/^\w/, (c) => c.toUpperCase())}
            </div>
          </div>
          {isLoading ? (
            <div className="space-y-4">
              <div className="h-16 skeleton rounded-xl" />
              <div className="h-16 skeleton rounded-xl" />
            </div>
          ) : usageStats ? (
            <div className="space-y-5">
              <div>
                <UsageBar
                  used={usageStats.generations.used}
                  limit={usageStats.generations.limit}
                  label="Generations"
                  showUpgrade={subscription?.tier === 'free'}
                />
              </div>
              <div>
                <UsageBar
                  used={usageStats.edits.used}
                  limit={usageStats.edits.limit}
                  label="Edits"
                  showUpgrade={false}
                />
              </div>
            </div>
          ) : null}
        </motion.div>

        {/* Quick Stats */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="relative p-6 glass rounded-2xl overflow-hidden border border-white/[0.07]"
        >
          <div className="absolute -left-10 -bottom-12 w-36 h-36 bg-magenta/15 blur-3xl" />
          <div className="relative flex items-start justify-between mb-6">
            <div className="flex items-center gap-2">
              <div className="w-1 h-5 bg-gradient-to-b from-accent to-magenta rounded-full" />
              <div>
                <h3 className="text-lg font-display font-bold text-white">Your Stats</h3>
                <p className="text-xs uppercase tracking-[0.18em] text-slate-400">Community snapshot</p>
              </div>
            </div>
            <div className="px-3 py-1.5 rounded-full bg-white/[0.06] border border-white/[0.08] text-xs font-semibold text-slate-200">
              Live
            </div>
          </div>
          <div className="relative grid grid-cols-2 gap-4">
            {[
              { label: 'Avatars', value: recentAvatars.length, icon: '🎨', color: 'from-accent to-cyan-500' },
              { label: 'Likes', value: profile?.total_likes || 0, icon: '❤️', color: 'from-magenta to-pink-500' },
              { label: 'Followers', value: profile?.followers_count || 0, icon: '👥', color: 'from-violet to-purple-500' },
              { label: 'Following', value: profile?.following_count || 0, icon: '👤', color: 'from-amber-500 to-orange-500' },
            ].map((stat) => (
              <div key={stat.label} className="text-center p-4 glass rounded-xl hover:border-accent/20 transition-all group">
                <div className={`w-12 h-12 mx-auto mb-3 rounded-xl bg-gradient-to-br ${stat.color} flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform`}>
                  <span className="text-2xl">{stat.icon}</span>
                </div>
                <div className="text-3xl font-display font-bold text-white mb-1">{stat.value.toLocaleString()}</div>
                <div className="text-xs font-medium text-slate-400 uppercase tracking-wider">{stat.label}</div>
              </div>
            ))}
          </div>
        </motion.div>
        </div>
      </section>

      <div className="h-px bg-white/5 mb-10" />

      <div className="grid xl:grid-cols-2 gap-8 mb-4">
        {/* Recent Creations */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="h-full"
          id="recent"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-1 h-6 bg-gradient-to-b from-accent to-magenta rounded-full" />
              <div>
                <div className="flex items-center gap-3">
                  <h2 className="text-2xl font-display font-bold text-white">Recent Creations</h2>
                  {recentAvatars.length > 0 && (
                    <span className="px-2.5 py-0.5 bg-surface-100 border border-white/[0.06] rounded-full text-xs font-mono text-slate-400">
                      {recentAvatars.length}
                    </span>
                  )}
                </div>
                <p className="text-sm text-slate-400">Your freshest outputs, right where you left them.</p>
              </div>
            </div>
            <Link
              href="/vault"
              className="flex items-center gap-2 text-sm font-medium text-accent hover:text-accent-400 transition-colors group"
            >
              <span>View All</span>
              <svg className="w-4 h-4 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </Link>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-3 gap-4">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="aspect-square skeleton rounded-xl" />
              ))}
            </div>
          ) : recentAvatars.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-3 gap-4">
              {recentAvatars.map((avatar, index) => {
                // Memoize date formatting to avoid recalculation on every render
                const formattedDate = useMemo(
                  () => new Date(avatar.created_at || Date.now()).toLocaleDateString(),
                  [avatar.created_at]
                );

                return (
                  <motion.div
                    key={avatar.id}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.4 + index * 0.05 }}
                  >
                    <Link
                    href={`/studio`}
                    onClick={() => {
                      // Store the avatar ID to select it when studio loads
                      sessionStorage.setItem('studioSelectedAvatarId', avatar.id);
                    }}
                    className="avatar-card group relative overflow-hidden"
                  >
                    <Image
                      src={avatar.image_url}
                      alt={avatar.prompt}
                      fill
                      sizes="(max-width: 768px) 50vw, (max-width: 1024px) 33vw, 25vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-110"
                      loading="lazy"
                      placeholder="blur"
                      blurDataURL="data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAAIAAoDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAhEAACAQMDBQAAAAAAAAAAAAABAgMABAUGIWGRkqGx0f/EABUBAQEAAAAAAAAAAAAAAAAAAAMF/8QAGhEAAgIDAAAAAAAAAAAAAAAAAAECEgMRkf/aAAwDAQACEQADAD8AltJagyeH0AthI5xdrLcNM91BF5pX2HaH9bcfaSXWGaRmknyJckliyjqTzSlT54b6bk+h0R//2Q=="
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                    <div className="absolute inset-0 border-2 border-accent/0 group-hover:border-accent/50 transition-all duration-300 rounded-xl" />
                    <div className="absolute bottom-0 left-0 right-0 p-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300 transform translate-y-2 group-hover:translate-y-0">
                      <p className="text-xs font-medium text-white truncate drop-shadow-lg mb-1">{avatar.prompt.slice(0, 35)}...</p>
                      <div className="flex items-center gap-2 text-[10px] text-slate-300">
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        {formattedDate}
                      </div>
                    </div>
                    <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                      <div className="w-6 h-6 rounded-full bg-accent/90 backdrop-blur-sm flex items-center justify-center border border-white/20">
                        <svg className="w-3.5 h-3.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                        </svg>
                      </div>
                    </div>
                  </Link>
                </motion.div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-16 glass rounded-2xl border border-dashed border-white/[0.06]">
              <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-accent/10 to-magenta/10 flex items-center justify-center border border-accent/20">
                <span className="text-4xl">🎨</span>
              </div>
              <h3 className="text-xl font-display font-bold text-white mb-2">No avatars yet</h3>
              <p className="text-slate-400 mb-6 max-w-md mx-auto">Create your first avatar to get started! Use Studio for the full workflow or Quick Create for a fast generation.</p>
              <div className="flex items-center justify-center gap-3">
                <Link
                  href="/studio"
                  className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-accent to-magenta text-white rounded-lg font-semibold hover:from-accent-400 hover:to-magenta-400 transition-all shadow-lg shadow-accent/20 hover:shadow-glow"
                >
                  <span>🍌</span>
                  Open Studio
                </Link>
                <Link
                  href="/create"
                  className="inline-flex items-center gap-2 px-6 py-3 glass border border-white/[0.06] text-white rounded-lg font-medium hover:border-accent/30 transition-all"
                >
                  <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                  </svg>
                  Quick Create
                </Link>
              </div>
            </div>
          )}
        </motion.section>

        {/* Trending from Community */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          id="community"
          className="h-full"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-1 h-6 bg-gradient-to-b from-accent to-magenta rounded-full" />
              <div>
                <div className="flex items-center gap-3">
                  <h2 className="text-2xl font-display font-bold text-white">Trending in Community</h2>
                  {trendingAvatars.length > 0 && (
                    <span className="px-2.5 py-0.5 bg-surface-100 border border-white/[0.06] rounded-full text-xs font-mono text-slate-400">
                      {trendingAvatars.length}
                    </span>
                  )}
                </div>
                <p className="text-sm text-slate-400">See what other makers are generating right now.</p>
              </div>
            </div>
            <Link
              href="/explore"
              className="flex items-center gap-2 text-sm font-medium text-accent hover:text-accent-400 transition-colors group"
            >
              <span>Explore All</span>
              <svg className="w-4 h-4 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </Link>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-2 md:grid-cols-2 xl:grid-cols-2 gap-4">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="aspect-square skeleton rounded-xl" />
              ))}
            </div>
          ) : trendingAvatars.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-2 xl:grid-cols-2 gap-4">
              {trendingAvatars.slice(0, 4).map((avatar, index) => (
                <motion.div
                  key={avatar.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.5 + index * 0.1 }}
                >
                  <Link
                    href={`/explore?avatar=${avatar.id}`}
                    className="avatar-card group relative overflow-hidden"
                  >
                    <Image
                      src={avatar.image_url}
                      alt={avatar.prompt}
                      fill
                      sizes="(max-width: 768px) 50vw, (max-width: 1024px) 50vw, 50vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-110"
                      loading="lazy"
                      placeholder="blur"
                      blurDataURL="data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAAIAAoDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAhEAACAQMDBQAAAAAAAAAAAAABAgMABAUGIWGRkqGx0f/EABUBAQEAAAAAAAAAAAAAAAAAAAMF/8QAGhEAAgIDAAAAAAAAAAAAAAAAAAECEgMRkf/aAAwDAQACEQADAD8AltJagyeH0AthI5xdrLcNM91BF5pX2HaH9bcfaSXWGaRmknyJckliyjqTzSlT54b6bk+h0R//2Q=="
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                    <div className="absolute inset-0 border-2 border-magenta/0 group-hover:border-magenta/50 transition-all duration-300 rounded-xl" />
                    <div className="absolute top-2 left-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                      <div className="px-2 py-1 bg-magenta/90 backdrop-blur-sm rounded-full border border-white/20">
                        <span className="text-[10px] font-bold text-white uppercase tracking-wider">Trending</span>
                      </div>
                    </div>
                    <div className="absolute bottom-0 inset-x-0 p-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300 transform translate-y-2 group-hover:translate-y-0">
                      <div className="flex items-center gap-2 mb-2">
                        <UserAvatar
                          src={avatar.creator?.avatar_url}
                          username={avatar.creator?.username}
                          size="xs"
                        />
                        <span className="text-xs font-medium text-white truncate">
                          @{avatar.creator?.username}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 text-xs">
                        <span className="flex items-center gap-1.5 text-white font-medium">
                          <svg className="w-4 h-4 text-magenta" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M11.645 20.91l-.007-.003-.022-.012a15.247 15.247 0 01-.383-.218 25.18 25.18 0 01-4.244-3.17C4.688 15.36 2.25 12.174 2.25 8.25 2.25 5.322 4.714 3 7.688 3A5.5 5.5 0 0112 5.052 5.5 5.5 0 0116.313 3c2.973 0 5.437 2.322 5.437 5.25 0 3.925-2.438 7.111-4.739 9.256a25.175 25.175 0 01-4.244 3.17 15.247 15.247 0 01-.383.219l-.022.012-.007.004-.003.001a.752.752 0 01-.704 0l-.003-.001z" />
                          </svg>
                          {avatar.likes_count.toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </Link>
                </motion.div>
              ))}
            </div>
          ) : (
            <div className="text-center py-16 glass rounded-2xl border border-dashed border-white/[0.06]">
              <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-accent/10 to-magenta/10 flex items-center justify-center border border-accent/20">
                <span className="text-3xl">🌐</span>
              </div>
              <p className="text-slate-400">No trending avatars yet</p>
              <Link
                href="/explore"
                className="inline-block mt-4 text-sm text-accent hover:text-accent-400 font-medium transition-colors"
              >
                Be the first to share →
              </Link>
            </div>
          )}
        </motion.section>
      </div>
    </div>
  );
}
