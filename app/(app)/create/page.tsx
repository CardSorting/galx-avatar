'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '@/components/providers/AuthProvider';
import { Button } from '@/components/ui/Button';
import { UsageBar } from '@/components/ui/UsageBar';
import { UpgradeModal, UsageWarningBanner } from '@/components/ui/UpgradeModal';
import { PresetTemplates } from '@/components/prompts';
import { ImageUploadStep } from '@/components/studio/steps/ImageUploadStep';
import { avatarStorageService } from '@/lib/supabase/storage';
import { usageService } from '@/lib/supabase/usage';
import { apiClient } from '@/lib/client/api';
import { track } from '@/lib/analytics';
import { deduplicateRequest } from '@/lib/shared/request-deduplication';

export default function CreatePage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { profile, subscription } = useAuth();
  
  const [prompt, setPrompt] = useState(searchParams.get('prompt') || '');
  const [activeTab, setActiveTab] = useState<'prompt' | 'upload'>('prompt');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isTransforming, setIsTransforming] = useState(false);
  const [error, setError] = useState('');
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [warningDismissed, setWarningDismissed] = useState(false);
  const [usageStats, setUsageStats] = useState<{
    used: number;
    limit: number;
    remaining: number;
    canGenerate: boolean;
  } | null>(null);

  // Memoize handlers to prevent unnecessary re-renders
  const handleGenerate = useCallback(async () => {
    if (!profile || !prompt.trim() || isGenerating) return;

    // If can't generate, show upgrade modal instead of error
    if (usageStats && !usageStats.canGenerate) {
      setShowUpgradeModal(true);
      track('upgrade_modal_shown', { reason: 'limit_reached', tier: subscription?.tier });
      return;
    }

    setIsGenerating(true);
    setError('');

    const startTime = Date.now();
    
    try {
      // Generate avatar using Gemini API
      const { imageData } = await apiClient.generateAvatar(prompt);

      // Save to Supabase
      const avatar = await avatarStorageService.createAvatar(
        imageData,
        prompt,
        profile.id,
        true // isPublic
      );

      // Increment usage
      await usageService.incrementGenerationCount(profile.id);

      // Track successful generation
      const duration = Date.now() - startTime;
      track('avatar_created', {
        prompt_length: prompt.length,
        generation_time_ms: duration,
        is_first: usageStats?.used === 0,
        tier: subscription?.tier,
      });

      // Update local usage stats
      if (usageStats) {
        setUsageStats({
          ...usageStats,
          used: usageStats.used + 1,
          remaining: Math.max(0, usageStats.remaining - 1),
          canGenerate: usageStats.remaining > 1,
        });
      }

      // Redirect to editor
      router.push(`/studio?id=${avatar.id}`);
    } catch (err) {
      console.error('Generation failed:', err);
      setError(err instanceof Error ? err.message : 'Generation failed. Please try again.');
      track('avatar_generation_failed', { error: err instanceof Error ? err.message : 'unknown' });
    } finally {
      setIsGenerating(false);
    }
  }, [profile, prompt, isGenerating, usageStats, subscription?.tier, router]);

  const handleTransform = useCallback(async (imageData: string, stylePrompt: string) => {
    if (!profile || isTransforming) return;

    // If can't generate, show upgrade modal instead of error
    if (usageStats && !usageStats.canGenerate) {
      setShowUpgradeModal(true);
      track('upgrade_modal_shown', { reason: 'limit_reached', tier: subscription?.tier });
      return;
    }

    setIsTransforming(true);
    setError('');

    const startTime = Date.now();
    
    try {
      // Transform image using Gemini API
      const { imageData: transformedImageData } = await apiClient.editAvatar(imageData, stylePrompt);

      // Save to Supabase
      const avatar = await avatarStorageService.createAvatar(
        transformedImageData,
        stylePrompt,
        profile.id,
        true // isPublic
      );

      // Increment usage
      await usageService.incrementGenerationCount(profile.id);

      // Track successful transformation
      const duration = Date.now() - startTime;
      track('avatar_created', {
        prompt_length: stylePrompt.length,
        generation_time_ms: duration,
        is_first: usageStats?.used === 0,
        tier: subscription?.tier,
        method: 'image_upload',
      });

      // Update local usage stats
      if (usageStats) {
        setUsageStats({
          ...usageStats,
          used: usageStats.used + 1,
          remaining: Math.max(0, usageStats.remaining - 1),
          canGenerate: usageStats.remaining > 1,
        });
      }

      // Redirect to editor
      router.push(`/studio?id=${avatar.id}`);
    } catch (err) {
      console.error('Transformation failed:', err);
      setError(err instanceof Error ? err.message : 'Transformation failed. Please try again.');
      track('avatar_generation_failed', { error: err instanceof Error ? err.message : 'unknown', method: 'image_upload' });
    } finally {
      setIsTransforming(false);
    }
  }, [profile, isTransforming, usageStats, subscription?.tier, router]);

  // Load usage stats - only reload when profile ID or subscription tier changes
  // Use request deduplication to prevent duplicate requests
  useEffect(() => {
    const loadUsage = async () => {
      if (!profile?.id || !subscription?.tier) return;
      
      const result = await deduplicateRequest(
        `usage-stats-${profile.id}-${subscription.tier}`,
        () => usageService.canGenerate(profile.id, subscription.tier)
      );
      
      setUsageStats({
        used: result.used,
        limit: result.limit,
        remaining: result.remaining,
        canGenerate: result.allowed,
      });
    };

    loadUsage();
  }, [profile?.id, subscription?.tier]); // Only depend on IDs/tier, not entire objects


  return (
    <div className="max-w-4xl mx-auto px-6 py-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center mb-12"
      >
        <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-accent to-magenta flex items-center justify-center shadow-glow">
          <span className="text-4xl">✨</span>
        </div>
        <h1 className="text-4xl font-display font-bold text-white mb-3">
          Create Your Avatar
        </h1>
        <p className="text-xl text-slate-400">
          Describe your vision and our AI will bring it to life
        </p>
      </motion.div>

      {/* Usage warning banner (shows when low on generations) */}
      <AnimatePresence>
        {usageStats && subscription?.tier === 'free' && usageStats.remaining <= 5 && !warningDismissed && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ delay: 0.1 }}
            className="max-w-xl mx-auto mb-6"
          >
            <UsageWarningBanner
              remaining={usageStats.remaining}
              onUpgrade={() => setShowUpgradeModal(true)}
              onDismiss={() => setWarningDismissed(true)}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Usage indicator */}
      {usageStats && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="max-w-xl mx-auto mb-8"
        >
          <UsageBar
            used={usageStats.used}
            limit={usageStats.limit}
            label="Monthly Generations"
            showUpgrade={subscription?.tier === 'free'}
            onUpgrade={() => setShowUpgradeModal(true)}
          />
        </motion.div>
      )}

      {/* Main input */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="max-w-2xl mx-auto"
      >
        {/* Tabs */}
        <div className="mb-6 flex items-center gap-2 bg-surface-100 rounded-xl p-1">
          <button
            onClick={() => setActiveTab('prompt')}
            disabled={isGenerating || isTransforming}
            className={`flex-1 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              activeTab === 'prompt'
                ? 'bg-accent/20 text-accent border border-accent/30'
                : 'text-slate-400 hover:text-white hover:bg-surface-200'
            } disabled:opacity-50 disabled:cursor-not-allowed`}
          >
            💡 Prompt
          </button>
          <button
            onClick={() => setActiveTab('upload')}
            disabled={isGenerating || isTransforming}
            className={`flex-1 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              activeTab === 'upload'
                ? 'bg-accent/20 text-accent border border-accent/30'
                : 'text-slate-400 hover:text-white hover:bg-surface-200'
            } disabled:opacity-50 disabled:cursor-not-allowed`}
          >
            📤 Upload Image
          </button>
        </div>

        {/* Tab Content */}
        {activeTab === 'prompt' && (
          <>
            <div className="glass rounded-2xl p-8">
              {/* Prompt textarea */}
              <div className="relative mb-6">
                <label className="block text-sm font-medium text-slate-400 mb-2">
                  Your Avatar Description
                </label>
                <textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="Describe your avatar in detail... (e.g., 'A mystical guardian with flowing cosmic robes and eyes that contain galaxies')"
                  disabled={isGenerating}
                  className="w-full h-40 input resize-none text-lg"
                />
                <div className="absolute bottom-4 right-4 text-xs font-mono text-slate-500 bg-surface/80 px-2 py-1 rounded">
                  {prompt.length} chars
                </div>
              </div>

              {/* Error message */}
              {error && (
                <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-sm">
                  {error}
                </div>
              )}

              {/* Generate button */}
              <Button
                onClick={handleGenerate}
                disabled={!prompt.trim() || isGenerating || (usageStats ? !usageStats.canGenerate : false)}
                isLoading={isGenerating}
                variant="gradient"
                size="lg"
                className="w-full"
              >
                {isGenerating ? 'Generating your avatar...' : 'Generate Avatar'}
              </Button>

              {/* Powered by */}
              <p className="text-center text-xs text-slate-500 mt-4">
                Powered by <span className="text-accent font-mono">Gemini 2.5 Flash</span>
              </p>
            </div>

            {/* Preset Templates - Inline */}
            <div className="mt-6">
              <PresetTemplates
                onSelectTemplate={(templatePrompt) => setPrompt(templatePrompt)}
                disabled={isGenerating}
                variant="expanded"
              />
            </div>
          </>
        )}

        {activeTab === 'upload' && (
          <div>
            {error && (
              <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-sm">
                {error}
              </div>
            )}
            <ImageUploadStep
              onTransform={handleTransform}
              isTransforming={isTransforming}
            />
          </div>
        )}
      </motion.div>

      {/* Upgrade Modal */}
      <UpgradeModal
        isOpen={showUpgradeModal}
        onClose={() => setShowUpgradeModal(false)}
        reason={usageStats?.canGenerate === false ? 'limit_reached' : 'general'}
        remaining={usageStats?.remaining || 0}
        currentTier={subscription?.tier || 'free'}
      />
    </div>
  );
}

