'use client';

import { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { getSupabaseClient } from '@/lib/supabase/client';
import { useUserStore } from '@/lib/stores/user-store';
import { track, identify, reset as resetAnalytics } from '@/lib/analytics';
import type { User, Session } from '@supabase/supabase-js';
import type { Profile, Subscription } from '@/types/database';

interface AuthContextType {
  user: User | null;
  profile: Profile | null;
  subscription: Subscription | null;
  isLoading: boolean;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const supabase = getSupabaseClient();
  const { setUser, setSubscription, setLoading, clear } = useUserStore();
  
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [subscription, setSubscriptionState] = useState<Subscription | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchUserData = useCallback(async (userId: string) => {
    try {
      // Fetch profile
      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();

      if (profileError) throw profileError;

      // Fetch subscription
      const { data: subscriptionData } = await supabase
        .from('subscriptions')
        .select('*')
        .eq('user_id', userId)
        .single();

      setProfile(profileData);
      setSubscriptionState(subscriptionData);
      setUser(profileData);
      setSubscription(subscriptionData);

      // Identify user for analytics
      identify(userId, {
        username: profileData.username,
        tier: subscriptionData?.tier || 'free',
        is_premium: profileData.is_premium,
      });
    } catch (error) {
      console.error('Error fetching user data:', error);
    }
  }, [supabase, setUser, setSubscription]);

  const refreshProfile = useCallback(async () => {
    if (authUser) {
      await fetchUserData(authUser.id);
    }
  }, [authUser, fetchUserData]);

  useEffect(() => {
    // Get initial session
    const initializeAuth = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        
        if (session?.user) {
          setAuthUser(session.user);
          await fetchUserData(session.user.id);
        }
      } catch (error) {
        console.error('Error initializing auth:', error);
      } finally {
        setIsLoading(false);
        setLoading(false);
      }
    };

    initializeAuth();

    // Listen for auth changes
    const { data: { subscription: authSubscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (event === 'SIGNED_IN' && session?.user) {
          setAuthUser(session.user);
          await fetchUserData(session.user.id);
          track('user_logged_in', { method: 'session' });
        } else if (event === 'SIGNED_OUT') {
          setAuthUser(null);
          setProfile(null);
          setSubscriptionState(null);
          clear();
          resetAnalytics();
          track('user_logged_out');
        } else if (event === 'TOKEN_REFRESHED' && session?.user) {
          setAuthUser(session.user);
        }
        
        setIsLoading(false);
        setLoading(false);
      }
    );

    return () => {
      authSubscription.unsubscribe();
    };
  }, [supabase, fetchUserData, setLoading, clear]);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    clear();
    router.push('/');
  }, [supabase, clear, router]);

  // Memoize context value to prevent unnecessary re-renders of all consumers
  // Only recreate when actual values change, not on every render
  const contextValue = useMemo(() => ({
    user: authUser,
    profile,
    subscription,
    isLoading,
    signOut,
    refreshProfile,
  }), [authUser, profile, subscription, isLoading, signOut, refreshProfile]);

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

