'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '@/components/providers/AuthProvider';
import { Button } from '@/components/ui/Button';
import { UsageBar } from '@/components/ui/UsageBar';
import { UpgradeModal, UsageWarningBanner } from '@/components/ui/UpgradeModal';
import { PresetTemplates } from '@/components/prompts';
import { avatarStorageService } from '@/lib/supabase/storage';
import { usageService } from '@/lib/supabase/usage';
import { apiClient } from '@/lib/client/api';
import { track } from '@/lib/analytics';

const EXAMPLE_PROMPTS = [
  'A cyberpunk samurai with glowing neon katana and chrome implants',
  'An ethereal forest spirit with antlers made of moonlight',
  'A steampunk airship captain with brass goggles and mechanical arm',
  'A cosmic being made of galaxies and stardust',
  'A post-apocalyptic survivor with makeshift armor and a friendly robot companion',
];

export default function CreatePage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { profile, subscription } = useAuth();
  
  const [prompt, setPrompt] = useState(searchParams.get('prompt') || '');
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState('');
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [warningDismissed, setWarningDismissed] = useState(false);
  const [usageStats, setUsageStats] = useState<{
    used: number;
    limit: number;
    remaining: number;
    canGenerate: boolean;
  } | null>(null);

  // Load usage stats
  useEffect(() => {
    const loadUsage = async () => {
      if (!profile || !subscription) return;
      
      const result = await usageService.canGenerate(profile.id, subscription.tier);
      setUsageStats({
        used: result.used,
        limit: result.limit,
        remaining: result.remaining,
        canGenerate: result.allowed,
      });
    };

    loadUsage();
  }, [profile, subscription]);

  const handleGenerate = async () => {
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
  };

  const useExamplePrompt = (examplePrompt: string) => {
    setPrompt(examplePrompt);
  };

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
        <div className="glass rounded-2xl p-8">
          {/* Prompt textarea with preset templates button */}
          <div className="relative mb-6">
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-medium text-slate-400">Your Avatar Description</label>
              <PresetTemplates
                onSelectTemplate={(templatePrompt) => setPrompt(templatePrompt)}
                disabled={isGenerating}
              />
            </div>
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

        {/* Example prompts */}
        <div className="mt-8">
          <h3 className="text-sm font-medium text-slate-400 mb-4 text-center">
            Need inspiration? Try one of these:
          </h3>
          <div className="flex flex-wrap gap-2 justify-center">
            {EXAMPLE_PROMPTS.map((examplePrompt, i) => (
              <button
                key={i}
                onClick={() => useExamplePrompt(examplePrompt)}
                className="px-3 py-1.5 text-xs bg-surface-100 border border-white/[0.06] rounded-full text-slate-400 hover:bg-surface-200 hover:text-white hover:border-white/[0.12] transition-all"
              >
                {examplePrompt.slice(0, 40)}...
              </button>
            ))}
          </div>
        </div>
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

