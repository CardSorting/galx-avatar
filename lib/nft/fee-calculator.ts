/**
 * Fee Calculator Service
 * Calculates creation fees based on drop size, subscription tier, and other factors
 * Supports flexible pricing models and future adjustments
 */

import type { SubscriptionTier } from '@/types/database';

export interface FeeCalculation {
  creationFee: number;
  currency: string;
  breakdown: {
    baseFee: number;
    sizeMultiplier: number;
    tierDiscount: number;
    promotionDiscount?: number;
    promotionCode?: string;
    finalFee: number;
  };
  subscriptionTier: SubscriptionTier;
  dropsPerMonth: number | 'unlimited';
  promotionApplied?: {
    code: string;
    discountAmount: number;
    discountType: 'percentage' | 'fixed_amount';
  };
}

export interface PricingTier {
  minSupply: number;
  maxSupply: number | null; // null means unlimited
  baseFee: number;
  description: string;
}

/**
 * Base pricing tiers for drop creation fees
 * Can be adjusted based on costs and market conditions
 */
export const PRICING_TIERS: PricingTier[] = [
  {
    minSupply: 1,
    maxSupply: 50,
    baseFee: 15,
    description: 'Small drops (1-50 NFTs)',
  },
  {
    minSupply: 51,
    maxSupply: 200,
    baseFee: 20,
    description: 'Medium drops (51-200 NFTs)',
  },
  {
    minSupply: 201,
    maxSupply: 1000,
    baseFee: 25,
    description: 'Large drops (201-1000 NFTs)',
  },
  {
    minSupply: 1001,
    maxSupply: null, // Unlimited
    baseFee: 30,
    description: 'Enterprise drops (1000+ NFTs)',
  },
];

/**
 * Subscription tier configuration for drop creation
 * Premium tiers get discounts or unlimited drops
 */
export const SUBSCRIPTION_DROP_BENEFITS = {
  free: {
    dropsPerMonth: 1,
    discountPercentage: 0, // No discount
    description: '1 drop per month',
  },
  pro: {
    dropsPerMonth: 'unlimited' as const,
    discountPercentage: 20, // 20% discount
    description: 'Unlimited drops, 20% off',
  },
  studio: {
    dropsPerMonth: 'unlimited' as const,
    discountPercentage: 40, // 40% discount
    description: 'Unlimited drops, 40% off',
  },
} as const;

/**
 * Calculate creation fee based on drop size
 */
export function calculateBaseCreationFee(supply: number): number {
  // Find the appropriate pricing tier
  const tier = PRICING_TIERS.find(
    (t) => supply >= t.minSupply && (t.maxSupply === null || supply <= t.maxSupply)
  );

  if (!tier) {
    // Fallback to highest tier if supply is extremely large
    return PRICING_TIERS[PRICING_TIERS.length - 1].baseFee;
  }

  return tier.baseFee;
}

/**
 * Get subscription tier benefits for drop creation
 */
export function getSubscriptionBenefits(
  tier: SubscriptionTier
): (typeof SUBSCRIPTION_DROP_BENEFITS)[keyof typeof SUBSCRIPTION_DROP_BENEFITS] {
  return SUBSCRIPTION_DROP_BENEFITS[tier] || SUBSCRIPTION_DROP_BENEFITS.free;
}

/**
 * Calculate all fees for a drop creation
 * Takes into account drop size, subscription tier, and any applicable discounts
 */
export function calculateDropCreationFee(
  supply: number,
  subscriptionTier: SubscriptionTier = 'free',
  options?: {
    currency?: string;
    customDiscount?: number; // Optional custom discount (for promotions, etc.)
  }
): FeeCalculation {
  const baseFee = calculateBaseCreationFee(supply);
  const benefits = getSubscriptionBenefits(subscriptionTier);

  // Apply tier discount
  const tierDiscountAmount = baseFee * (benefits.discountPercentage / 100);
  const afterTierDiscount = baseFee - tierDiscountAmount;

  // Apply any custom discount (promotions, etc.)
  const customDiscountAmount = options?.customDiscount
    ? afterTierDiscount * (options.customDiscount / 100)
    : 0;

  const finalFee = Math.max(0, afterTierDiscount - customDiscountAmount);

  return {
    creationFee: Math.round(finalFee * 100) / 100, // Round to 2 decimal places
    currency: options?.currency || 'USD',
    breakdown: {
      baseFee,
      sizeMultiplier: 1, // Can be extended for size-based multipliers
      tierDiscount: tierDiscountAmount + customDiscountAmount,
      finalFee,
    },
    subscriptionTier,
    dropsPerMonth: benefits.dropsPerMonth,
  };
}

/**
 * Check if user can create a drop based on subscription tier limits
 */
export function canCreateDrop(
  subscriptionTier: SubscriptionTier,
  dropsCreatedThisMonth: number
): { allowed: boolean; reason?: string } {
  const benefits = getSubscriptionBenefits(subscriptionTier);

  if (benefits.dropsPerMonth === 'unlimited') {
    return { allowed: true };
  }

  if (dropsCreatedThisMonth >= benefits.dropsPerMonth) {
    return {
      allowed: false,
      reason: `You've reached your monthly limit of ${benefits.dropsPerMonth} drop(s) for the free tier. Upgrade to Pro or Studio for unlimited drops.`,
    };
  }

  return { allowed: true };
}

/**
 * Get pricing information for display purposes
 */
export function getPricingInfo(subscriptionTier: SubscriptionTier = 'free') {
  const benefits = getSubscriptionBenefits(subscriptionTier);
  
  return {
    tiers: PRICING_TIERS.map((tier) => {
      const baseFee = tier.baseFee;
      const discountAmount = baseFee * (benefits.discountPercentage / 100);
      const discountedFee = baseFee - discountAmount;

      return {
        ...tier,
        baseFee,
        discountedFee: benefits.discountPercentage > 0 ? discountedFee : null,
        discountPercentage: benefits.discountPercentage,
      };
    }),
    subscriptionBenefits: benefits,
  };
}

