/**
 * Monetization Constants
 * Simplified creation fee only model - no mint fees
 * Platform charges upfront creation fee, creators keep 100% of mint revenue
 */

export type SubscriptionTier = 'free' | 'pro' | 'studio';

/**
 * Re-export fee calculator for convenience
 */
export {
  calculateDropCreationFee,
  calculateBaseCreationFee,
  getSubscriptionBenefits,
  canCreateDrop,
  getPricingInfo,
  PRICING_TIERS,
  SUBSCRIPTION_DROP_BENEFITS,
} from '../nft/fee-calculator';

export type { FeeCalculation, PricingTier } from '../nft/fee-calculator';

