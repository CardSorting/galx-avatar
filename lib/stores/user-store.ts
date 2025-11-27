'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Profile, Subscription, SubscriptionTier } from '@/types/database';

interface UserState {
  user: Profile | null;
  subscription: Subscription | null;
  isLoading: boolean;
  
  // Actions
  setUser: (user: Profile | null) => void;
  setSubscription: (subscription: Subscription | null) => void;
  setLoading: (loading: boolean) => void;
  updateProfile: (updates: Partial<Profile>) => void;
  clear: () => void;
  
  // Computed helpers
  isPremium: () => boolean;
  getTier: () => SubscriptionTier;
  canGenerate: (currentUsage: number) => boolean;
}

const GENERATION_LIMITS: Record<SubscriptionTier, number> = {
  free: 20,
  pro: 200,
  studio: Infinity,
};

export const useUserStore = create<UserState>()(
  persist(
    (set, get) => ({
      user: null,
      subscription: null,
      isLoading: true,

      setUser: (user) => set({ user }),
      
      setSubscription: (subscription) => set({ subscription }),
      
      setLoading: (isLoading) => set({ isLoading }),
      
      updateProfile: (updates) => set((state) => ({
        user: state.user ? { ...state.user, ...updates } : null,
      })),
      
      clear: () => set({ user: null, subscription: null, isLoading: false }),
      
      isPremium: () => {
        const { subscription } = get();
        return subscription?.tier !== 'free' && subscription?.status === 'active';
      },
      
      getTier: () => {
        const { subscription } = get();
        return subscription?.tier ?? 'free';
      },
      
      canGenerate: (currentUsage: number) => {
        const tier = get().getTier();
        const limit = GENERATION_LIMITS[tier];
        return currentUsage < limit;
      },
    }),
    {
      name: 'dreambeesart-user',
      partialize: (state) => ({ 
        user: state.user,
        subscription: state.subscription,
      }),
    }
  )
);

