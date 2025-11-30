'use client';

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import { STRIPE_PLANS } from '@/lib/stripe/constants';

type UpgradeReason = 
  | 'limit_reached' 
  | 'private_limit' 
  | 'hd_export' 
  | 'api_access'
  | 'general';

interface UpgradeModalProps {
  isOpen: boolean;
  onClose: () => void;
  reason?: UpgradeReason;
  remaining?: number;
  currentTier?: 'free' | 'pro' | 'studio';
}

const UPGRADE_CONTENT: Record<UpgradeReason, {
  title: string;
  description: string;
  icon: string;
}> = {
  limit_reached: {
    title: "You've reached your limit",
    description: "Upgrade to Pro for 200 generations per month, or go Studio for unlimited creativity.",
    icon: '⚡',
  },
  private_limit: {
    title: "Unlock unlimited private avatars",
    description: "Pro members can save unlimited private avatars. Keep your best work safe and hidden.",
    icon: '🔒',
  },
  hd_export: {
    title: "HD exports are a Pro feature",
    description: "Download your avatars in stunning high resolution with a Pro subscription.",
    icon: '✨',
  },
  api_access: {
    title: "API access is Studio-only",
    description: "Build amazing integrations with our API. Upgrade to Studio for full API access.",
    icon: '🔧',
  },
  general: {
    title: "Unlock your full creative potential",
    description: "Get more generations, unlimited private avatars, and exclusive features.",
    icon: '🚀',
  },
};

export function UpgradeModal({ 
  isOpen, 
  onClose, 
  reason = 'general',
  remaining = 0,
  currentTier = 'free' 
}: UpgradeModalProps) {
  const [isLoading, setIsLoading] = React.useState<'pro' | 'studio' | null>(null);
  const content = UPGRADE_CONTENT[reason];

  const handleUpgrade = async (plan: 'pro' | 'studio') => {
    setIsLoading(plan);
    try {
      const priceId = STRIPE_PLANS[plan].priceId;
      const response = await fetch('/api/stripe/create-checkout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ priceId }),
      });
      
      if (!response.ok) {
        throw new Error('Failed to create checkout session');
      }
      
      const data = await response.json();
      if (data.url) {
        window.location.href = data.url;
      }
    } catch (error) {
      console.error('Upgrade failed:', error);
    } finally {
      setIsLoading(null);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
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
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-lg bg-surface-50 border border-white/10 rounded-2xl overflow-hidden"
          >
            {/* Gradient background */}
            <div className="absolute inset-0 bg-gradient-to-br from-accent/10 via-transparent to-magenta/10 pointer-events-none" />
            
            {/* Close button */}
            <button
              onClick={onClose}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-white transition-colors"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>

            {/* Content */}
            <div className="relative p-8 text-center">
              {/* Icon */}
              <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-accent to-magenta flex items-center justify-center shadow-lg shadow-accent/30">
                <span className="text-4xl">{content.icon}</span>
              </div>

              {/* Title & Description */}
              <h2 className="text-2xl font-display font-bold text-white mb-3">
                {content.title}
              </h2>
              <p className="text-slate-400 mb-8 max-w-sm mx-auto">
                {content.description}
              </p>

              {/* Plans comparison */}
              <div className="grid grid-cols-2 gap-4 mb-6">
                {/* Pro Plan */}
                <div className="p-4 bg-surface-100 border border-white/10 rounded-xl text-left">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-sm font-semibold text-accent">Pro</span>
                    <span className="text-white font-bold">$9<span className="text-slate-500 text-sm font-normal">/mo</span></span>
                  </div>
                  <ul className="space-y-2 text-sm text-slate-400 mb-4">
                    <li className="flex items-center gap-2">
                      <svg className="w-4 h-4 text-accent" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                      200 generations/mo
                    </li>
                    <li className="flex items-center gap-2">
                      <svg className="w-4 h-4 text-accent" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                      Unlimited private
                    </li>
                    <li className="flex items-center gap-2">
                      <svg className="w-4 h-4 text-accent" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                      HD exports
                    </li>
                  </ul>
                  <button
                    onClick={() => handleUpgrade('pro')}
                    disabled={isLoading !== null || currentTier === 'pro'}
                    className="w-full py-2.5 bg-accent text-surface-DEFAULT rounded-lg font-semibold text-sm hover:bg-accent/90 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                  >
                    {isLoading === 'pro' ? (
                      <span className="flex items-center justify-center gap-2">
                        <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                        </svg>
                        Processing
                      </span>
                    ) : currentTier === 'pro' ? (
                      'Current Plan'
                    ) : (
                      'Get Pro'
                    )}
                  </button>
                </div>

                {/* Studio Plan */}
                <div className="p-4 bg-gradient-to-br from-surface-100 to-surface-50 border border-accent/30 rounded-xl text-left relative">
                  <div className="absolute -top-2.5 left-1/2 -translate-x-1/2">
                    <span className="px-2.5 py-0.5 bg-accent text-surface-DEFAULT text-xs font-semibold rounded-full">
                      Best Value
                    </span>
                  </div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-sm font-semibold text-white">Studio</span>
                    <span className="text-white font-bold">$29<span className="text-slate-500 text-sm font-normal">/mo</span></span>
                  </div>
                  <ul className="space-y-2 text-sm text-slate-400 mb-4">
                    <li className="flex items-center gap-2">
                      <svg className="w-4 h-4 text-accent" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                      <span className="font-medium text-white">Unlimited</span> generations
                    </li>
                    <li className="flex items-center gap-2">
                      <svg className="w-4 h-4 text-accent" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                      API access
                    </li>
                    <li className="flex items-center gap-2">
                      <svg className="w-4 h-4 text-accent" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                      Priority support
                    </li>
                  </ul>
                  <button
                    onClick={() => handleUpgrade('studio')}
                    disabled={isLoading !== null || currentTier === 'studio'}
                    className="w-full py-2.5 bg-gradient-to-r from-accent to-magenta text-white rounded-lg font-semibold text-sm hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                  >
                    {isLoading === 'studio' ? (
                      <span className="flex items-center justify-center gap-2">
                        <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                        </svg>
                        Processing
                      </span>
                    ) : currentTier === 'studio' ? (
                      'Current Plan'
                    ) : (
                      'Get Studio'
                    )}
                  </button>
                </div>
              </div>

              {/* See all plans link */}
              <Link
                href="/pricing"
                onClick={onClose}
                className="text-sm text-slate-500 hover:text-white transition-colors"
              >
                Compare all plans →
              </Link>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/**
 * Low usage warning banner component
 */
interface UsageWarningBannerProps {
  remaining: number;
  onUpgrade: () => void;
  onDismiss?: () => void;
}

export function UsageWarningBanner({ remaining, onUpgrade, onDismiss }: UsageWarningBannerProps) {
  if (remaining > 5) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className="relative bg-gradient-to-r from-amber-500/20 to-orange-500/20 border border-amber-500/30 rounded-xl p-4"
    >
      <div className="flex items-center gap-4">
        <div className="flex-shrink-0">
          <span className="text-2xl">⚡</span>
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-amber-400">
            {remaining === 0 
              ? "You've used all your generations this month" 
              : `Only ${remaining} generation${remaining === 1 ? '' : 's'} left this month`
            }
          </p>
          <p className="text-xs text-amber-400/70 mt-0.5">
            Upgrade to Pro for 200 generations/month
          </p>
        </div>
        <button
          onClick={onUpgrade}
          className="flex-shrink-0 px-4 py-2 bg-amber-500/20 border border-amber-500/40 text-amber-400 text-sm font-semibold rounded-lg hover:bg-amber-500/30 transition-colors"
        >
          Upgrade
        </button>
        {onDismiss && (
          <button
            onClick={onDismiss}
            className="flex-shrink-0 p-1.5 text-amber-400/50 hover:text-amber-400 transition-colors"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>
    </motion.div>
  );
}

