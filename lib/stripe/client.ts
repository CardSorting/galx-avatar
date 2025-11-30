/**
 * Stripe Client Singleton
 * 
 * Provides a singleton Stripe client instance to reuse across requests.
 * This improves performance and connection management.
 */

import Stripe from 'stripe';

let stripeClient: Stripe | null = null;

/**
 * Gets or creates the singleton Stripe client
 * Reuses the same client instance across requests for better performance
 */
export function getStripeClient(): Stripe {
  if (stripeClient) {
    return stripeClient;
  }

  const secretKey = process.env.STRIPE_SECRET_KEY;

  if (!secretKey) {
    throw new Error('STRIPE_SECRET_KEY environment variable is not set');
  }

  stripeClient = new Stripe(secretKey, {
    apiVersion: '2025-11-17.clover',
    // Add retry configuration for better reliability
    maxNetworkRetries: 3,
    timeout: 30000, // 30 second timeout
  });

  return stripeClient;
}

/**
 * Resets the Stripe client (useful for testing)
 */
export function resetStripeClient(): void {
  stripeClient = null;
}
