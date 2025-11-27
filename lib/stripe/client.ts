'use client';

import { getSupabaseClient } from '@/lib/supabase/client';

export const STRIPE_PLANS = {
  pro: {
    name: 'Pro',
    price: 9,
    priceId: process.env.NEXT_PUBLIC_STRIPE_PRO_PRICE_ID || '',
    features: [
      '200 generations/month',
      'Unlimited private avatars',
      'HD exports',
      'Priority queue',
      'All traits unlocked',
    ],
  },
  studio: {
    name: 'Studio',
    price: 29,
    priceId: process.env.NEXT_PUBLIC_STRIPE_STUDIO_PRICE_ID || '',
    features: [
      'Unlimited generations',
      'API access',
      'Commercial license',
      'Team collaboration',
      'Priority support',
    ],
  },
};

export async function createCheckoutSession(priceId: string): Promise<string | null> {
  try {
    const response = await fetch('/api/stripe/create-checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ priceId }),
    });

    const { url, error } = await response.json();
    
    if (error) {
      throw new Error(error);
    }

    return url;
  } catch (error) {
    console.error('Failed to create checkout session:', error);
    return null;
  }
}

export async function createPortalSession(): Promise<string | null> {
  try {
    const response = await fetch('/api/stripe/create-portal', {
      method: 'POST',
    });

    const { url, error } = await response.json();
    
    if (error) {
      throw new Error(error);
    }

    return url;
  } catch (error) {
    console.error('Failed to create portal session:', error);
    return null;
  }
}

