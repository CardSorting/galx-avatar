'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '@/components/providers/AuthProvider';
import { Button } from '@/components/ui/Button';
import { getSupabaseClient } from '@/lib/supabase/client';
import { useUserStore } from '@/lib/stores/user-store';

type Step = 'welcome' | 'username' | 'profile' | 'first-avatar';

const PROMPT_SUGGESTIONS = [
  'A cyberpunk hacker with neon implants and holographic hair',
  'A mystical forest guardian with antlers made of crystals',
  'A steampunk inventor with brass goggles and clockwork arms',
  'A cosmic explorer with a spacesuit covered in constellations',
  'A zen warrior monk with flowing robes and cherry blossom petals',
];

export default function OnboardingPage() {
  const router = useRouter();
  const { profile, refreshProfile } = useAuth();
  const { updateProfile } = useUserStore();
  const supabase = getSupabaseClient();
  
  const [currentStep, setCurrentStep] = useState<Step>('welcome');
  const [username, setUsername] = useState(profile?.username || '');
  const [displayName, setDisplayName] = useState(profile?.display_name || '');
  const [bio, setBio] = useState('');
  const [usernameError, setUsernameError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isCheckingUsername, setIsCheckingUsername] = useState(false);
  const [selectedPrompt, setSelectedPrompt] = useState('');
  const [isChecking, setIsChecking] = useState(true);
  
  // Track username check abort controller
  const usernameCheckAbortRef = useRef<AbortController | null>(null);

  // Check if user has already completed onboarding (has created avatars)
  useEffect(() => {
    async function checkOnboardingStatus() {
      if (!profile?.id) {
        setIsChecking(false);
        return;
      }

      try {
        const { count } = await supabase
          .from('avatars')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', profile.id);

        // If user has created avatars, they've completed onboarding - redirect to dashboard
        if (count && count > 0) {
          router.replace('/dashboard');
          return;
        }
      } catch (error) {
        console.error('Failed to check onboarding status:', error);
      } finally {
        setIsChecking(false);
      }
    }

    checkOnboardingStatus();
  }, [profile?.id, router]); // supabase is a singleton, no need to include in dependencies

  const validateUsername = (value: string) => {
    if (value.length < 3) return 'Username must be at least 3 characters';
    if (value.length > 30) return 'Username must be less than 30 characters';
    if (!/^[a-zA-Z0-9_]+$/.test(value)) return 'Only letters, numbers, and underscores allowed';
    return '';
  };

  // Debounced username availability check
  useEffect(() => {
    // Cancel previous check
    if (usernameCheckAbortRef.current) {
      usernameCheckAbortRef.current.abort();
    }

    // Skip if username is empty
    if (!username.trim()) {
      setUsernameError('');
      setIsCheckingUsername(false);
      return;
    }

    // Validate format first
    const formatError = validateUsername(username);
    if (formatError) {
      setUsernameError(formatError);
      setIsCheckingUsername(false);
      return;
    }

    // Debounce the availability check
    const timeoutId = setTimeout(async () => {
      if (!profile?.id) return;
      
      const abortController = new AbortController();
      usernameCheckAbortRef.current = abortController;
      setIsCheckingUsername(true);
      setUsernameError('');

      try {
        const { data: existing } = await supabase
          .from('profiles')
          .select('username')
          .eq('username', username.toLowerCase())
          .neq('id', profile.id)
          .maybeSingle();

        // Check if request was aborted
        if (abortController.signal.aborted) return;

        if (existing) {
          setUsernameError('This username is already taken');
        } else {
          setUsernameError('');
        }
      } catch (error: any) {
        // Ignore abort errors
        if (error?.name === 'AbortError') return;
        console.error('Failed to check username availability:', error);
      } finally {
        if (!abortController.signal.aborted) {
          setIsCheckingUsername(false);
        }
      }
    }, 500); // 500ms debounce

    return () => {
      clearTimeout(timeoutId);
      if (usernameCheckAbortRef.current) {
        usernameCheckAbortRef.current.abort();
      }
    };
  }, [username, profile?.id]); // supabase is a singleton, no need to include in dependencies

  const handleUsernameSubmit = async () => {
    if (!profile?.id) return;
    
    const error = validateUsername(username);
    if (error) {
      setUsernameError(error);
      return;
    }

    // If username check is still in progress, wait a moment
    if (isCheckingUsername) {
      setUsernameError('Checking username availability...');
      // Wait for check to complete (max 1 second)
      await new Promise(resolve => setTimeout(resolve, 1000));
      if (isCheckingUsername) {
        setUsernameError('Please wait for username check to complete');
        return;
      }
    }

    // If there's already an error from the debounced check, don't proceed
    if (usernameError) {
      return;
    }

    setIsLoading(true);
    try {
      // Final check if username is available (in case debounce didn't complete)
      const { data: existing } = await supabase
        .from('profiles')
        .select('username')
        .eq('username', username.toLowerCase())
        .neq('id', profile.id)
        .maybeSingle();

      if (existing) {
        setUsernameError('This username is already taken');
        setIsLoading(false);
        return;
      }

      // Update username
      const { error: updateError, data: updatedData } = await supabase
        .from('profiles')
        .update({ username: username.toLowerCase() })
        .eq('id', profile.id)
        .select()
        .single();

      if (updateError) {
        throw updateError;
      }

      // Username change requires full refresh to update all references
      await refreshProfile();
      setCurrentStep('profile');
    } catch (error) {
      console.error('Failed to update username:', error);
      setUsernameError('Failed to save username');
    } finally {
      setIsLoading(false);
    }
  };

  const handleProfileSubmit = async () => {
    if (!profile?.id) return;
    
    setIsLoading(true);
    try {
      const { error, data } = await supabase
        .from('profiles')
        .update({ 
          display_name: displayName || null,
          bio: bio || null,
        })
        .eq('id', profile.id)
        .select()
        .single();

      if (error) {
        throw error;
      }

      // For display_name and bio, use optimistic update to avoid expensive refresh
      // This prevents lag during onboarding flow
      if (data) {
        updateProfile({
          display_name: data.display_name,
          bio: data.bio,
        });
      }

      setCurrentStep('first-avatar');
    } catch (error) {
      console.error('Failed to update profile:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFirstAvatar = () => {
    // Navigate to create page with the selected prompt
    if (selectedPrompt) {
      router.push(`/create?prompt=${encodeURIComponent(selectedPrompt)}`);
    } else {
      router.push('/create');
    }
  };

  const handleSkip = () => {
    router.push('/dashboard');
  };

  const steps = {
    welcome: (
      <motion.div
        key="welcome"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
        className="text-center"
      >
        <div className="w-24 h-24 mx-auto mb-8 rounded-2xl bg-gradient-to-br from-accent to-magenta flex items-center justify-center shadow-glow">
          <span className="text-5xl">🐝</span>
        </div>
        <h1 className="text-4xl font-display font-bold text-white mb-4">
          Welcome to DreamBeesArt!
        </h1>
        <p className="text-xl text-slate-400 mb-8 max-w-lg mx-auto">
          Let's set up your profile and create your first AI avatar in just a few steps.
        </p>
        <Button
          onClick={() => setCurrentStep('username')}
          size="lg"
          className="px-12"
        >
          Get Started
        </Button>
      </motion.div>
    ),

    username: (
      <motion.div
        key="username"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
        className="max-w-md mx-auto"
      >
        <h2 className="text-3xl font-display font-bold text-white text-center mb-2">
          Choose your username
        </h2>
        <p className="text-slate-400 text-center mb-8">
          This is how other creators will find you
        </p>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
              Username
            </label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500">@</span>
              <input
                type="text"
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value);
                  setUsernameError('');
                }}
                placeholder="your_username"
                className="input pl-8"
                maxLength={30}
              />
            </div>
            <div className="mt-2 flex items-center gap-2">
              {isCheckingUsername && (
                <svg className="animate-spin h-4 w-4 text-slate-400" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
              )}
              {usernameError && (
                <p className="text-sm text-red-400">{usernameError}</p>
              )}
              {!usernameError && !isCheckingUsername && username.trim() && (
                <p className="text-sm text-green-400">✓ Username available</p>
              )}
            </div>
          </div>

          <div className="flex gap-3">
            <Button
              onClick={handleSkip}
              variant="ghost"
              className="flex-1"
            >
              Skip
            </Button>
            <Button
              onClick={handleUsernameSubmit}
              isLoading={isLoading}
              disabled={!username.trim()}
              className="flex-1"
            >
              Continue
            </Button>
          </div>
        </div>
      </motion.div>
    ),

    profile: (
      <motion.div
        key="profile"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
        className="max-w-md mx-auto"
      >
        <h2 className="text-3xl font-display font-bold text-white text-center mb-2">
          Tell us about yourself
        </h2>
        <p className="text-slate-400 text-center mb-8">
          Optional, but helps others connect with you
        </p>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
              Display Name
            </label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="How should we call you?"
              className="input"
              maxLength={50}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
              Bio
            </label>
            <textarea
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="A few words about yourself..."
              className="input resize-none h-24"
              maxLength={160}
            />
            <p className="mt-1 text-xs text-slate-500 text-right">{bio.length}/160</p>
          </div>

          <div className="flex gap-3">
            <Button
              onClick={handleSkip}
              variant="ghost"
              className="flex-1"
            >
              Skip
            </Button>
            <Button
              onClick={handleProfileSubmit}
              isLoading={isLoading}
              className="flex-1"
            >
              Continue
            </Button>
          </div>
        </div>
      </motion.div>
    ),

    'first-avatar': (
      <motion.div
        key="first-avatar"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
        className="max-w-xl mx-auto"
      >
        <h2 className="text-3xl font-display font-bold text-white text-center mb-2">
          Create your first avatar
        </h2>
        <p className="text-slate-400 text-center mb-8">
          Choose a prompt to get started, or write your own
        </p>

        <div className="space-y-3 mb-8">
          {PROMPT_SUGGESTIONS.map((prompt, i) => (
            <button
              key={i}
              onClick={() => setSelectedPrompt(prompt)}
              className={`
                w-full p-4 text-left rounded-xl border transition-all
                ${selectedPrompt === prompt 
                  ? 'bg-accent/10 border-accent/30 text-white' 
                  : 'bg-surface-100 border-white/[0.06] text-slate-300 hover:bg-surface-200 hover:border-white/[0.12]'
                }
              `}
            >
              {prompt}
            </button>
          ))}
        </div>

        <div className="flex gap-3">
          <Button
            onClick={handleSkip}
            variant="ghost"
            className="flex-1"
          >
            Skip for now
          </Button>
          <Button
            onClick={handleFirstAvatar}
            variant="gradient"
            className="flex-1"
          >
            Create Avatar ✨
          </Button>
        </div>
      </motion.div>
    ),
  };

  // Progress indicator
  const stepOrder: Step[] = ['welcome', 'username', 'profile', 'first-avatar'];
  const currentStepIndex = stepOrder.indexOf(currentStep);

  // Show loading state while checking onboarding status
  if (isChecking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-accent to-magenta flex items-center justify-center animate-pulse">
            <span className="text-2xl">🐝</span>
          </div>
          <p className="text-slate-400 text-sm">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 relative overflow-hidden">
      {/* Background effects */}
      <div className="absolute inset-0 bg-gradient-mesh opacity-30" />
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-accent/10 rounded-full blur-[120px]" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-magenta/10 rounded-full blur-[120px]" />

      {/* Progress dots */}
      {currentStep !== 'welcome' && (
        <div className="absolute top-8 left-1/2 -translate-x-1/2 flex items-center gap-2">
          {stepOrder.slice(1).map((step, i) => (
            <div
              key={step}
              className={`
                w-2 h-2 rounded-full transition-all
                ${i < currentStepIndex ? 'bg-accent' : i === currentStepIndex ? 'bg-accent w-6' : 'bg-surface-300'}
              `}
            />
          ))}
        </div>
      )}

      {/* Step content */}
      <div className="relative z-10 w-full max-w-2xl">
        <AnimatePresence mode="wait">
          {steps[currentStep]}
        </AnimatePresence>
      </div>
    </div>
  );
}

