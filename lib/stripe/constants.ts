/**
 * Stripe Plan Constants
 * 
 * Defines the Stripe plans and their associated price IDs.
 * These should match the price IDs in your Stripe Dashboard.
 */

export const STRIPE_PLANS = {
  pro: {
    name: 'Pro',
    priceId: process.env.NEXT_PUBLIC_STRIPE_PRO_PRICE_ID || 'price_1SYAGWIA2zQnWbn5EtmdJRPx',
    price: 9,
    currency: 'USD',
    interval: 'month',
    features: [
      '200 generations/month',
      'Unlimited private avatars',
      'HD exports',
      'Priority queue',
    ],
  },
  studio: {
    name: 'Studio',
    priceId: process.env.NEXT_PUBLIC_STRIPE_STUDIO_PRICE_ID || 'price_1SYAGXIA2zQnWbn5QXp4xCTq',
    price: 29,
    currency: 'USD',
    interval: 'month',
    features: [
      'Unlimited generations',
      'API access',
      'Priority support',
      'All Pro features',
    ],
  },
} as const;

export type StripePlanKey = keyof typeof STRIPE_PLANS;

