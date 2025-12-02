'use client';

import { createContext, useContext, useEffect, useState, useCallback, useMemo, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { getSupabaseClient } from '@/lib/supabase/client';
import { useUserStore } from '@/lib/stores/user-store';
import { useToast } from '@/lib/stores/ui-store';
import { track, identify, reset as resetAnalytics } from '@/lib/analytics';
import { logError } from '@/lib/errors/error-logger';
import {
  MAX_PROFILE_FETCH_RETRIES,
  RETRY_BASE_DELAY_MS,
  PROFILE_CACHE_TTL_MS,
  SESSION_REFRESH_THRESHOLD_MS,
  PROFILE_REFRESH_DEBOUNCE_MS,
  PROFILE_FETCH_TIMEOUT_MS,
  PROFILE_FETCH_SLOW_THRESHOLD_MS,
  AUTH_SYNC_CHANNEL,
  RETRYABLE_ERROR_PATTERNS,
  NON_CRITICAL_SUPABASE_ERRORS,
} from '@/lib/constants/auth-config';
import type { User, Session } from '@supabase/supabase-js';
import type { Profile, Subscription } from '@/types/database';

/**
 * Cached profile data with timestamp
 */
interface CachedProfile {
  profile: Profile;
  subscription: Subscription | null;
  timestamp: number;
}

/**
 * Authentication context type
 * Provides authentication state and methods throughout the application
 */
interface AuthContextType {
  /** Current authenticated user from Supabase Auth */
  user: User | null;
  /** User profile data from database */
  profile: Profile | null;
  /** User subscription information */
  subscription: Subscription | null;
  /** True during initial session check */
  isLoading: boolean;
  /** True while fetching profile data */
  isProfileLoading: boolean;
  /** Current authentication error, if any */
  error: Error | null;
  /** Network connectivity status */
  isOnline: boolean;
  /** Sign out the current user */
  signOut: () => Promise<void>;
  /** Manually refresh profile data */
  refreshProfile: () => Promise<void>;
  /** Clear the current error state */
  clearError: () => void;
  /** Get performance metrics (for debugging/monitoring) */
  getPerformanceMetrics: () => {
    profileFetchCount: number;
    averageFetchTime: number;
    errorRate: number;
    lastFetchTime: number | null;
  };
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

/**
 * AuthProvider component
 * 
 * Manages authentication state, session validation, and user profile data.
 * Provides authentication context to all child components.
 * 
 * Features:
 * - Non-blocking session initialization
 * - Automatic profile caching with TTL
 * - Retry logic with exponential backoff
 * - Request deduplication
 * - Proactive session refresh
 * - Toast notifications for auth events
 * 
 * @param children - React children to render
 */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const supabase = getSupabaseClient();
  const { setUser, setSubscription, setLoading, clear } = useUserStore();
  const toast = useToast();
  
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [subscription, setSubscriptionState] = useState<Subscription | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isInitializing, setIsInitializing] = useState(true);
  const [isProfileLoading, setIsProfileLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [isOnline, setIsOnline] = useState(true);

  // Track in-flight requests to prevent duplicate fetches
  const fetchingProfileRef = useRef<Set<string>>(new Set());
  const fetchRetryCountRef = useRef<Map<string, number>>(new Map());
  
  // Profile cache with TTL
  const profileCacheRef = useRef<Map<string, CachedProfile>>(new Map());
  
  // Debounce timer for profile refresh
  const refreshDebounceTimerRef = useRef<NodeJS.Timeout | null>(null);
  
  // Session refresh timer
  const sessionRefreshTimerRef = useRef<NodeJS.Timeout | null>(null);
  
  // Abort controllers for request cancellation
  const abortControllersRef = useRef<Map<string, AbortController>>(new Map());
  
  // Performance metrics
  const performanceMetricsRef = useRef<{
    profileFetchCount: number;
    profileFetchTotalTime: number;
    profileFetchErrors: number;
    lastFetchTime: number | null;
  }>({
    profileFetchCount: 0,
    profileFetchTotalTime: 0,
    profileFetchErrors: 0,
    lastFetchTime: null,
  });
  
  // Rate limiting for sign out
  const lastSignOutTimeRef = useRef<number | null>(null);

  /**
   * Check if cached profile data is still valid (within TTL)
   */
  const isCacheValid = useCallback((userId: string): boolean => {
    const cached = profileCacheRef.current.get(userId);
    if (!cached) return false;
    
    const age = Date.now() - cached.timestamp;
    return age < PROFILE_CACHE_TTL_MS;
  }, []);

  /**
   * Get cached profile data if available and valid
   */
  const getCachedProfile = useCallback((userId: string): CachedProfile | null => {
    if (isCacheValid(userId)) {
      return profileCacheRef.current.get(userId) || null;
    }
    return null;
  }, [isCacheValid]);

  /**
   * Cache profile data with current timestamp
   */
  const cacheProfile = useCallback((userId: string, profile: Profile, subscription: Subscription | null) => {
    profileCacheRef.current.set(userId, {
      profile,
      subscription,
      timestamp: Date.now(),
    });
  }, []);

  /**
   * Fetch user profile and subscription data from the database
   * 
   * Features:
   * - Checks cache first to avoid unnecessary API calls
   * - Parallel fetching for better performance
   * - Automatic retry with exponential backoff
   * - Request deduplication
   * - Request cancellation support
   * - Timeout handling
   * - Performance metrics
   * - Error logging integration
   * 
   * @param userId - User ID to fetch data for
   * @param retryCount - Current retry attempt (for internal use)
   * @param forceRefresh - Skip cache check and force fresh fetch
   */
  const fetchUserData = useCallback(async (
    userId: string, 
    retryCount = 0,
    forceRefresh = false
  ): Promise<void> => {
    // Prevent duplicate requests for the same user
    if (fetchingProfileRef.current.has(userId)) {
      return;
    }

    // Check cache first (unless forcing refresh)
    if (!forceRefresh) {
      const cached = getCachedProfile(userId);
      if (cached) {
        setProfile(cached.profile);
        setSubscriptionState(cached.subscription);
        setUser(cached.profile);
        setSubscription(cached.subscription);
        setIsProfileLoading(false);
        return;
      }
    }

    // Cancel any existing request for this user
    const existingController = abortControllersRef.current.get(userId);
    if (existingController) {
      existingController.abort();
    }

    // Create new abort controller for this request
    const abortController = new AbortController();
    abortControllersRef.current.set(userId, abortController);

    fetchingProfileRef.current.add(userId);
    setIsProfileLoading(true);
    setError(null);

    const startTime = performance.now();
    performanceMetricsRef.current.lastFetchTime = startTime;

    try {
      // Create timeout promise
      const timeoutPromise = new Promise<never>((_, reject) => {
        const timeoutId = setTimeout(() => {
          abortController.abort();
          reject(new Error('Profile fetch timeout'));
        }, PROFILE_FETCH_TIMEOUT_MS);

        // Clear timeout if request completes
        abortController.signal.addEventListener('abort', () => {
          clearTimeout(timeoutId);
        });
      });

      // Fetch profile and subscription in parallel for better performance
      // Select only needed columns to reduce payload size and improve performance
      const fetchPromise = Promise.allSettled([
        supabase
          .from('profiles')
          .select('id, email, username, display_name, avatar_url, bio, is_premium, tier, followers_count, following_count, total_likes, created_at, updated_at')
          .eq('id', userId)
          .single(),
        supabase
          .from('subscriptions')
          .select('id, user_id, tier, status, stripe_customer_id, stripe_subscription_id, current_period_start, current_period_end, cancel_at_period_end, created_at, updated_at')
          .eq('user_id', userId)
          .single(),
      ]);

      // Race between fetch and timeout
      const [profileResult, subscriptionResult] = await Promise.race([
        fetchPromise,
        timeoutPromise,
      ]) as PromiseSettledResult<any>[];

      // Handle profile result
      if (profileResult.status === 'rejected') {
        throw new Error(`Failed to fetch profile: ${profileResult.reason}`);
      }

      const { data: profileData, error: profileError } = profileResult.value;
      if (profileError) {
        // Handle specific Supabase errors
        if (NON_CRITICAL_SUPABASE_ERRORS.includes(profileError.code as typeof NON_CRITICAL_SUPABASE_ERRORS[number])) {
          // Profile not found - might be a new user
          console.warn('Profile not found for user:', userId);
          // Don't throw, allow subscription to load if available
        } else {
          throw profileError;
        }
      }

      // Handle subscription result (optional, don't fail if missing)
      let subscriptionData: Subscription | null = null;
      if (subscriptionResult.status === 'fulfilled') {
        const { data, error: subError } = subscriptionResult.value;
        if (!subError && data) {
          subscriptionData = data;
        }
      }

      // Only update state if we have profile data
      if (profileData) {
        setProfile(profileData);
        setSubscriptionState(subscriptionData);
        setUser(profileData);
        setSubscription(subscriptionData);

        // Cache the profile data
        cacheProfile(userId, profileData, subscriptionData);

        // Identify user for analytics
        identify(userId, {
          username: profileData.username,
          tier: subscriptionData?.tier || 'free',
          is_premium: profileData.is_premium,
        });
      }

      // Update performance metrics
      const fetchTime = performance.now() - startTime;
      performanceMetricsRef.current.profileFetchCount++;
      performanceMetricsRef.current.profileFetchTotalTime += fetchTime;

      // Log slow fetches
      if (fetchTime > PROFILE_FETCH_SLOW_THRESHOLD_MS) {
        console.warn(`Slow profile fetch detected: ${fetchTime.toFixed(2)}ms for user ${userId}`);
      }

      // Clear retry count on success
      fetchRetryCountRef.current.delete(userId);
      abortControllersRef.current.delete(userId);
    } catch (error) {
      // Check if request was aborted
      if (abortController.signal.aborted) {
        // Request was cancelled, don't treat as error
        return;
      }

      const err = error instanceof Error ? error : new Error('Unknown error fetching user data');
      
      // Update error metrics
      performanceMetricsRef.current.profileFetchErrors++;
      
      // Log error with context
      logError(err, {
        userId,
        retryCount,
        forceRefresh,
        component: 'AuthProvider',
        operation: 'fetchUserData',
      });

      // Retry logic for transient failures
      const currentRetryCount = fetchRetryCountRef.current.get(userId) || 0;
      const isRetryable = retryCount < MAX_PROFILE_FETCH_RETRIES && 
        RETRYABLE_ERROR_PATTERNS.some(pattern => 
          err.message.toLowerCase().includes(pattern.toLowerCase())
        );

      if (isRetryable) {
        fetchRetryCountRef.current.set(userId, currentRetryCount + 1);
        // Exponential backoff
        const delay = RETRY_BASE_DELAY_MS * Math.pow(2, retryCount);
        setTimeout(() => {
          fetchUserData(userId, retryCount + 1, forceRefresh).catch(() => {
            // Final failure after retries
            setError(err);
            toast.error('Failed to load profile. Please refresh the page.');
          });
        }, delay);
      } else {
        // Non-retryable error or max retries reached
        setError(err);
        fetchRetryCountRef.current.delete(userId);
        if (retryCount >= MAX_PROFILE_FETCH_RETRIES) {
          toast.error('Unable to load profile after multiple attempts. Please try again.');
        }
      }
    } finally {
      fetchingProfileRef.current.delete(userId);
      setIsProfileLoading(false);
      // Clean up abort controller
      abortControllersRef.current.delete(userId);
    }
  }, [supabase, setUser, setSubscription, getCachedProfile, cacheProfile, toast]);

  /**
   * Manually refresh profile data
   * Debounced to prevent rapid successive calls
   * Forces a fresh fetch (bypasses cache)
   * 
   * @returns Promise that resolves when refresh is scheduled
   */
  const refreshProfile = useCallback(async (): Promise<void> => {
    if (!authUser) return;

    // Clear existing debounce timer
    if (refreshDebounceTimerRef.current) {
      clearTimeout(refreshDebounceTimerRef.current);
    }

    // Debounce the refresh
    return new Promise<void>((resolve) => {
      refreshDebounceTimerRef.current = setTimeout(() => {
        // Clear retry count to allow fresh retry
        fetchRetryCountRef.current.delete(authUser.id);
        // Force refresh (bypass cache)
        fetchUserData(authUser.id, 0, true).catch((error) => {
          console.error('Profile refresh failed:', error);
        }).finally(() => {
          resolve();
        });
      }, PROFILE_REFRESH_DEBOUNCE_MS);
    });
  }, [authUser, fetchUserData]);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  // Use ref to track current user ID without causing re-renders
  const currentUserIdRef = useRef<string | null>(null);

  /**
   * Schedule proactive session refresh before expiration
   * Refreshes session when it's close to expiring to prevent interruptions
   */
  const scheduleSessionRefresh = useCallback((session: Session) => {
    // Clear existing timer
    if (sessionRefreshTimerRef.current) {
      clearTimeout(sessionRefreshTimerRef.current);
    }

    if (!session?.expires_at) return;

    const expiresAt = session.expires_at * 1000; // Convert to milliseconds
    const now = Date.now();
    const timeUntilExpiry = expiresAt - now;
    const refreshTime = timeUntilExpiry - SESSION_REFRESH_THRESHOLD_MS;

    // Only schedule if refresh time is in the future
    if (refreshTime > 0) {
      sessionRefreshTimerRef.current = setTimeout(async () => {
        try {
          // Trigger session refresh by calling getSession
          // Supabase will automatically refresh if needed
          await supabase.auth.getSession();
        } catch (error) {
          console.error('Failed to refresh session:', error);
        }
      }, refreshTime);
    }
  }, [supabase]);

  // Monitor online/offline status
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      // If we have a user but no profile, try to fetch when coming back online
      if (authUser && !profile) {
        fetchUserData(authUser.id).catch((error) => {
          logError(error, {
            component: 'AuthProvider',
            operation: 'handleOnline',
            userId: authUser.id,
          });
        });
      }
    };
    
    const handleOffline = () => {
      setIsOnline(false);
      toast.warning('You are offline. Some features may be unavailable.');
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    
    // Set initial state
    setIsOnline(navigator.onLine);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [authUser, profile, fetchUserData, toast]);

  // Multi-tab synchronization
  useEffect(() => {
    if (typeof window === 'undefined' || !('BroadcastChannel' in window)) {
      return; // Browser doesn't support BroadcastChannel
    }

    const channel = new BroadcastChannel(AUTH_SYNC_CHANNEL);

    // Listen for auth state changes from other tabs
    channel.onmessage = (event) => {
      const { type, payload } = event.data;

      if (type === 'SIGNED_OUT') {
        // Another tab signed out, sync state
        setAuthUser(null);
        setProfile(null);
        setSubscriptionState(null);
        currentUserIdRef.current = null;
        clear();
        resetAnalytics();
      } else if (type === 'PROFILE_UPDATED' && payload?.userId === currentUserIdRef.current) {
        // Another tab updated profile, refresh
        if (authUser) {
          fetchUserData(authUser.id, 0, true).catch((error) => {
            logError(error, {
              component: 'AuthProvider',
              operation: 'multiTabSync',
            });
          });
        }
      }
    };

    // Broadcast auth events to other tabs
    const broadcastAuthEvent = (type: string, payload?: unknown) => {
      channel.postMessage({ type, payload, timestamp: Date.now() });
    };

    // Store broadcast function for use in auth state change handler
    const broadcastRef = { current: broadcastAuthEvent };

    return () => {
      channel.close();
    };
  }, [authUser, fetchUserData, clear]);

  useEffect(() => {
    let isMounted = true;
    let authSubscription: { unsubscribe: () => void } | null = null;

    // Get initial session - don't block on profile fetch
    const initializeAuth = async () => {
      try {
        // Validate session exists and is not expired
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();
        
        if (sessionError) {
          throw sessionError;
        }
        
        if (isMounted) {
          if (session?.user) {
            // Validate session is not expired
            const expiresAt = session.expires_at;
            if (expiresAt && expiresAt * 1000 < Date.now()) {
              // Session expired, sign out
              console.warn('Session expired, signing out');
              await supabase.auth.signOut();
              currentUserIdRef.current = null;
              setAuthUser(null);
              setProfile(null);
              setSubscriptionState(null);
            } else {
              // Set user immediately to unblock navigation
              setAuthUser(session.user);
              currentUserIdRef.current = session.user.id;
            }
            
            setIsLoading(false);
            setIsInitializing(false);
            setLoading(false);
            
            // Fetch profile data in background (non-blocking) if session is valid
            if (session?.user && (!expiresAt || expiresAt * 1000 >= Date.now())) {
              fetchUserData(session.user.id).catch((error) => {
                console.error('Background profile fetch failed:', error);
              });
              
              // Schedule proactive session refresh
              scheduleSessionRefresh(session);
            }
          } else {
            currentUserIdRef.current = null;
            setIsLoading(false);
            setIsInitializing(false);
            setLoading(false);
          }
        }
      } catch (error) {
        console.error('Error initializing auth:', error);
        const err = error instanceof Error ? error : new Error('Failed to initialize authentication');
        if (isMounted) {
          currentUserIdRef.current = null;
          setError(err);
          setIsLoading(false);
          setIsInitializing(false);
          setLoading(false);
        }
      }
    };

    initializeAuth();

    // Listen for auth changes
    const { data: { subscription: sub } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (!isMounted) return;

        if (event === 'SIGNED_IN' && session?.user) {
          setAuthUser(session.user);
          currentUserIdRef.current = session.user.id;
          setIsLoading(false);
          setIsInitializing(false);
          setLoading(false);
          
          // Fetch profile in background
          fetchUserData(session.user.id).catch((error) => {
            console.error('Background profile fetch failed:', error);
          });
          
          track('user_logged_in', { method: 'session' });
          toast.success('Successfully signed in');
          
          // Schedule proactive session refresh
          scheduleSessionRefresh(session);
        } else if (event === 'SIGNED_OUT') {
          setAuthUser(null);
          setProfile(null);
          setSubscriptionState(null);
          currentUserIdRef.current = null;
          setIsLoading(false);
          setIsInitializing(false);
          
          // Clear cache
          profileCacheRef.current.clear();
          
          // Cancel all in-flight requests
          abortControllersRef.current.forEach((controller) => {
            controller.abort();
          });
          abortControllersRef.current.clear();
          
          // Clear timers
          if (sessionRefreshTimerRef.current) {
            clearTimeout(sessionRefreshTimerRef.current);
          }
          if (refreshDebounceTimerRef.current) {
            clearTimeout(refreshDebounceTimerRef.current);
          }
          
          clear();
          resetAnalytics();
          track('user_logged_out');
          toast.info('Signed out successfully');
          
          // Broadcast to other tabs
          if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
            try {
              const channel = new BroadcastChannel(AUTH_SYNC_CHANNEL);
              channel.postMessage({ type: 'SIGNED_OUT', timestamp: Date.now() });
              channel.close();
            } catch (error) {
              // Ignore broadcast errors
            }
          }
        } else if (event === 'TOKEN_REFRESHED' && session?.user) {
          setAuthUser(session.user);
          // Token refreshed - update ref but don't refetch profile
          // Profile data doesn't change on token refresh, only auth token
          if (currentUserIdRef.current !== session.user.id) {
            currentUserIdRef.current = session.user.id;
            // New user, fetch profile
            fetchUserData(session.user.id).catch((error) => {
              console.error('Background profile fetch failed:', error);
            });
          }
          
          // Reschedule session refresh
          scheduleSessionRefresh(session);
        } else if (event === 'USER_UPDATED' && session?.user) {
          setAuthUser(session.user);
          currentUserIdRef.current = session.user.id;
          // User metadata updated, refresh profile to get latest data
          // Force refresh to get updated data
          fetchUserData(session.user.id, 0, true).catch((error) => {
            logError(error, {
              component: 'AuthProvider',
              operation: 'USER_UPDATED',
              userId: session.user.id,
            });
          });
          
          // Broadcast profile update to other tabs
          if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
            try {
              const channel = new BroadcastChannel(AUTH_SYNC_CHANNEL);
              channel.postMessage({
                type: 'PROFILE_UPDATED',
                payload: { userId: session.user.id },
                timestamp: Date.now(),
              });
              channel.close();
            } catch (error) {
              // Ignore broadcast errors
            }
          }
        }
      }
    );
    
    authSubscription = sub;

    return () => {
      isMounted = false;
      if (authSubscription) {
        authSubscription.unsubscribe();
      }
      // Clear timers on unmount
      if (sessionRefreshTimerRef.current) {
        clearTimeout(sessionRefreshTimerRef.current);
      }
      if (refreshDebounceTimerRef.current) {
        clearTimeout(refreshDebounceTimerRef.current);
      }
      // Cancel all in-flight requests
      abortControllersRef.current.forEach((controller) => {
        controller.abort();
      });
      abortControllersRef.current.clear();
    };
  }, [supabase, fetchUserData, setLoading, clear, scheduleSessionRefresh]);

  const signOut = useCallback(async () => {
    try {
      setError(null);
      // Clear fetching state
      fetchingProfileRef.current.clear();
      fetchRetryCountRef.current.clear();
      
      // Cancel all in-flight requests
      abortControllersRef.current.forEach((controller) => {
        controller.abort();
      });
      abortControllersRef.current.clear();
      
      // Rate limiting: Prevent rapid sign-out attempts
      const now = Date.now();
      if (lastSignOutTimeRef.current && now - lastSignOutTimeRef.current < 1000) {
        // Too soon, ignore
        return;
      }
      lastSignOutTimeRef.current = now;
      
      await supabase.auth.signOut();
      clear();
      
      // Navigate to home after successful sign out
      router.push('/');
    } catch (error) {
      const err = error instanceof Error ? error : new Error('Failed to sign out');
      logError(err, {
        component: 'AuthProvider',
        operation: 'signOut',
      });
      setError(err);
      // Still clear local state even if sign out fails
      setAuthUser(null);
      setProfile(null);
      setSubscriptionState(null);
      currentUserIdRef.current = null;
      clear();
      router.push('/');
    }
  }, [supabase, clear, router]);

  /**
   * Get user-friendly error message
   */
  const getErrorMessage = useCallback((err: Error | null): string | null => {
    if (!err) return null;
    
    const message = err.message.toLowerCase();
    
    if (message.includes('network') || message.includes('fetch failed')) {
      return 'Network error. Please check your connection.';
    }
    if (message.includes('timeout')) {
      return 'Request timed out. Please try again.';
    }
    if (message.includes('session') || message.includes('auth')) {
      return 'Session expired. Please sign in again.';
    }
    
    // Return generic message for unknown errors
    return 'An error occurred. Please try again.';
  }, []);

  /**
   * Get performance metrics for monitoring
   */
  const getPerformanceMetrics = useCallback(() => {
    const metrics = performanceMetricsRef.current;
    const averageFetchTime = metrics.profileFetchCount > 0
      ? metrics.profileFetchTotalTime / metrics.profileFetchCount
      : 0;
    const errorRate = metrics.profileFetchCount > 0
      ? (metrics.profileFetchErrors / metrics.profileFetchCount) * 100
      : 0;

    return {
      profileFetchCount: metrics.profileFetchCount,
      averageFetchTime,
      errorRate,
      lastFetchTime: metrics.lastFetchTime,
    };
  }, []);

  // Memoize context value to prevent unnecessary re-renders of all consumers
  // Only recreate when actual values change, not on every render
  // isLoading should be false once we know if user exists or not (not waiting for profile)
  const contextValue = useMemo(() => ({
    user: authUser,
    profile,
    subscription,
    isLoading: isInitializing, // Only block during initial session check, not profile fetch
    isProfileLoading, // Separate loading state for profile data
    error,
    isOnline, // Network connectivity status
    signOut,
    refreshProfile,
    clearError,
    getPerformanceMetrics,
  }), [authUser, profile, subscription, isInitializing, isProfileLoading, error, isOnline, signOut, refreshProfile, clearError, getPerformanceMetrics]);

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

