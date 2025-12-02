'use client';

import { useAuth } from '@/components/providers/AuthProvider';
import { useMemo } from 'react';

/**
 * Enhanced auth state hook with computed properties
 * Provides convenient access to common auth state checks
 */
/**
 * Enhanced auth state hook with computed properties
 * Provides convenient access to common auth state checks and computed values
 * 
 * @example
 * ```tsx
 * const { isAuthenticated, isPremium, displayName } = useAuthState();
 * 
 * if (!isAuthenticated) {
 *   return <LoginPrompt />;
 * }
 * ```
 */
export function useAuthState() {
  const { user, profile, subscription, isLoading, isProfileLoading, error, isOnline } = useAuth();

  const isAuthenticated = useMemo(() => !!user, [user]);
  const isProfileReady = useMemo(() => !!profile, [profile]);
  const isFullyLoaded = useMemo(() => !isLoading && !isProfileLoading, [isLoading, isProfileLoading]);
  const hasError = useMemo(() => !!error, [error]);
  const isPremium = useMemo(() => subscription?.tier !== 'free' && subscription?.status === 'active', [subscription]);
  const tier = useMemo(() => subscription?.tier || 'free', [subscription]);
  const userId = useMemo(() => user?.id || profile?.id || null, [user?.id, profile?.id]);
  const displayName = useMemo(() => 
    profile?.display_name || 
    profile?.username || 
    user?.email?.split('@')[0] || 
    'User',
    [profile, user]
  );
  
  /**
   * Get user-friendly error message
   */
  const errorMessage = useMemo(() => {
    if (!error) return null;
    
    const message = error.message.toLowerCase();
    
    if (message.includes('network') || message.includes('fetch failed')) {
      return 'Network error. Please check your connection.';
    }
    if (message.includes('timeout')) {
      return 'Request timed out. Please try again.';
    }
    if (message.includes('session') || message.includes('auth')) {
      return 'Session expired. Please sign in again.';
    }
    
    return 'An error occurred. Please try again.';
  }, [error]);

  return {
    // Raw auth context values
    user,
    profile,
    subscription,
    isLoading,
    isProfileLoading,
    error,
    isOnline,
    
    // Computed state
    isAuthenticated,
    isProfileReady,
    isFullyLoaded,
    hasError,
    isPremium,
    tier,
    userId,
    displayName,
    errorMessage,
  };
}

