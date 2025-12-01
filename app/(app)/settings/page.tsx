'use client';

import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '@/components/providers/AuthProvider';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { Button } from '@/components/ui/Button';
import { getSupabaseClient } from '@/lib/supabase/client';
import { useUserStore } from '@/lib/stores/user-store';

export default function SettingsPage() {
  const { profile, subscription, refreshProfile, signOut } = useAuth();
  const { updateProfile } = useUserStore();
  const supabase = getSupabaseClient();
  
  const [displayName, setDisplayName] = useState(profile?.display_name || '');
  const [username, setUsername] = useState(profile?.username || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [isSaving, setIsSaving] = useState(false);
  const [isManagingSubscription, setIsManagingSubscription] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [usernameError, setUsernameError] = useState('');
  
  // Track if we're currently saving to prevent useEffect from resetting form during save
  const isSavingRef = useRef(false);
  // Track the last profile ID we initialized from to prevent unnecessary resets
  const lastProfileIdRef = useRef<string | null>(null);

  // Initialize state only once when profile first loads or profile ID changes
  useEffect(() => {
    if (profile && profile.id !== lastProfileIdRef.current && !isSavingRef.current) {
      setDisplayName(profile.display_name || '');
      setUsername(profile.username || '');
      setBio(profile.bio || '');
      lastProfileIdRef.current = profile.id;
    }
  }, [profile?.id]); // Only depend on profile ID, not entire profile object

  const validateUsername = (value: string) => {
    if (value.length < 3) return 'Username must be at least 3 characters';
    if (value.length > 30) return 'Username must be less than 30 characters';
    if (!/^[a-zA-Z0-9_]+$/.test(value)) return 'Only letters, numbers, and underscores allowed';
    return '';
  };

  const handleSaveProfile = async () => {
    if (!profile) return;
    
    // Clear previous errors
    setErrorMessage('');
    setUsernameError('');

    // Validate username if it changed
    if (username.toLowerCase() !== profile.username.toLowerCase()) {
      const validationError = validateUsername(username);
      if (validationError) {
        setUsernameError(validationError);
        return;
      }

      // Check if username is available
      const { data: existing } = await supabase
        .from('profiles')
        .select('username')
        .eq('username', username.toLowerCase())
        .neq('id', profile.id)
        .maybeSingle();

      if (existing) {
        setUsernameError('This username is already taken');
        return;
      }
    }
    
    isSavingRef.current = true;
    setIsSaving(true);
    try {
      const updateData: {
        display_name?: string | null;
        bio?: string | null;
        username?: string;
      } = {
        display_name: displayName || null,
        bio: bio || null,
      };

      // Only update username if it changed
      if (username.toLowerCase() !== profile.username.toLowerCase()) {
        updateData.username = username.toLowerCase();
      }

      const { error, data } = await supabase
        .from('profiles')
        .update(updateData)
        .eq('id', profile.id)
        .select()
        .single();

      if (error) {
        throw error;
      }
      
      // Optimistic update: only refresh if username changed (affects URLs and references)
      // For display_name and bio, skip refreshProfile to avoid expensive full refresh that causes lag
      const usernameChanged = username.toLowerCase() !== profile.username.toLowerCase();
      
      if (usernameChanged) {
        // Username change requires full refresh to update all references across the app
        await refreshProfile();
      } else if (data) {
        // For display_name and bio only, use optimistic update in store
        // Skip refreshProfile to prevent UI lag/crashes - data is already saved to DB
        updateProfile({
          display_name: data.display_name,
          bio: data.bio,
        });
        // Note: AuthProvider profile will update on next natural refresh
        // This is acceptable since display_name/bio don't affect critical app functionality
      }
      
      setSuccessMessage('Profile updated successfully!');
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (error: any) {
      console.error('Failed to save profile:', error);
      const errorMsg = error?.message || 'Failed to update profile. Please try again.';
      setErrorMessage(errorMsg);
    } finally {
      setIsSaving(false);
      // Reset the saving flag after a short delay to allow useEffect to work normally again
      setTimeout(() => {
        isSavingRef.current = false;
      }, 100);
    }
  };

  const handleManageSubscription = async () => {
    setIsManagingSubscription(true);
    try {
      const response = await fetch('/api/stripe/create-portal', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      if (!response.ok) {
        throw new Error('Failed to create portal session');
      }
      
      const data = await response.json();
      if (data.url) {
        window.location.href = data.url;
      }
    } catch (error) {
      console.error('Failed to open billing portal:', error);
    } finally {
      setIsManagingSubscription(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-6 py-8">
      <h1 className="text-3xl font-display font-bold text-white mb-8">Settings</h1>

      {/* Success message */}
      {successMessage && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6 p-4 bg-green-500/10 border border-green-500/20 rounded-xl text-green-400"
        >
          {successMessage}
        </motion.div>
      )}

      {/* Error message */}
      {errorMessage && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400"
        >
          {errorMessage}
        </motion.div>
      )}

      {/* Profile Section */}
      <section className="bg-surface-50 border border-white/[0.06] rounded-2xl p-6 mb-6">
        <h2 className="text-xl font-semibold text-white mb-6">Profile</h2>
        
        <div className="flex items-center gap-6 mb-6">
          <UserAvatar
            src={profile?.avatar_url}
            username={profile?.username}
            displayName={profile?.display_name}
            size="xl"
            isPro={subscription?.tier !== 'free'}
          />
          <div>
            <p className="font-medium text-white">{profile?.display_name || profile?.username}</p>
            <p className="text-sm text-slate-400">@{profile?.username}</p>
            <button className="mt-2 text-sm text-accent hover:text-accent-400 transition-colors">
              Change avatar
            </button>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
              Username
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                setUsernameError('');
              }}
              className="input"
              placeholder="your_username"
              maxLength={30}
            />
            {usernameError && (
              <p className="mt-2 text-sm text-red-400">{usernameError}</p>
            )}
            <p className="mt-1 text-xs text-slate-500">
              Only letters, numbers, and underscores. 3-30 characters.
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
              Display Name
            </label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="input"
              placeholder="Your display name"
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
              className="input resize-none h-24"
              placeholder="Tell us about yourself..."
              maxLength={160}
            />
            <p className="mt-1 text-xs text-slate-500 text-right">{bio.length}/160</p>
          </div>

          <Button onClick={handleSaveProfile} isLoading={isSaving}>
            Save Changes
          </Button>
        </div>
      </section>

      {/* Subscription Section */}
      <section className="bg-surface-50 border border-white/[0.06] rounded-2xl p-6 mb-6">
        <h2 className="text-xl font-semibold text-white mb-6">Subscription</h2>
        
        <div className="flex items-center justify-between p-4 bg-surface-100 rounded-xl mb-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-medium text-white">
                {subscription?.tier === 'studio' ? 'Studio' : subscription?.tier === 'pro' ? 'Pro' : 'Free'} Plan
              </span>
              {subscription?.tier !== 'free' && (
                <span className="px-2 py-0.5 bg-accent/20 text-accent text-xs font-medium rounded">
                  Active
                </span>
              )}
            </div>
            <p className="text-sm text-slate-400 mt-1">
              {subscription?.tier === 'free' 
                ? 'Upgrade to unlock more features' 
                : subscription?.cancel_at_period_end
                  ? 'Cancels at end of billing period'
                  : `Renews ${subscription?.current_period_end ? new Date(subscription.current_period_end).toLocaleDateString() : 'soon'}`
              }
            </p>
          </div>
          
          {subscription?.tier !== 'free' ? (
            <Button 
              onClick={handleManageSubscription} 
              variant="secondary"
              isLoading={isManagingSubscription}
            >
              Manage Billing
            </Button>
          ) : (
            <Button onClick={() => window.location.href = '/pricing'}>
              Upgrade
            </Button>
          )}
        </div>

        {subscription?.tier === 'free' && (
          <div className="p-4 bg-gradient-to-r from-accent/10 to-magenta/10 border border-accent/20 rounded-xl">
            <h3 className="font-medium text-white mb-2">Upgrade to Pro</h3>
            <ul className="text-sm text-slate-300 space-y-1 mb-4">
              <li>• 200 generations per month</li>
              <li>• Unlimited private avatars</li>
              <li>• HD exports & priority queue</li>
            </ul>
            <Button 
              onClick={() => window.location.href = '/pricing'}
              size="sm"
            >
              View Plans
            </Button>
          </div>
        )}
      </section>

      {/* Account Section */}
      <section className="bg-surface-50 border border-white/[0.06] rounded-2xl p-6">
        <h2 className="text-xl font-semibold text-white mb-6">Account</h2>
        
        <div className="space-y-4">
          <div className="flex items-center justify-between p-4 bg-surface-100 rounded-xl">
            <div>
              <p className="font-medium text-white">Email</p>
              <p className="text-sm text-slate-400">{profile?.email}</p>
            </div>
          </div>

          <div className="flex items-center justify-between p-4 bg-surface-100 rounded-xl">
            <div>
              <p className="font-medium text-white">User ID</p>
              <p className="text-xs text-slate-400 font-mono">{profile?.id}</p>
            </div>
          </div>

          <div className="pt-4 border-t border-white/[0.06]">
            <Button onClick={signOut} variant="ghost" className="text-slate-400">
              Sign Out
            </Button>
          </div>

          <div className="pt-4">
            <p className="text-sm text-slate-500 mb-2">Danger Zone</p>
            <Button variant="danger">
              Delete Account
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}

