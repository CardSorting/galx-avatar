/**
 * Promotion Service
 * Handles promotion codes, discounts, and flexible pricing
 */

import { createAdminClient } from '@/lib/supabase/server';
import type { SubscriptionTier } from '@/types/database';

export interface Promotion {
  id: string;
  code: string;
  name: string;
  description: string | null;
  discount_type: 'percentage' | 'fixed_amount';
  discount_value: number;
  max_discount_amount: number | null;
  min_purchase_amount: number | null;
  max_uses: number | null;
  uses_count: number;
  valid_from: string;
  valid_until: string | null;
  applicable_tiers: SubscriptionTier[];
  metadata: Record<string, any> | null;
}

export interface ApplyPromotionResult {
  success: boolean;
  promotion?: Promotion;
  discountAmount: number;
  finalAmount: number;
  error?: string;
}

/**
 * Validate and apply a promotion code
 */
export async function applyPromotion(
  code: string,
  baseAmount: number,
  subscriptionTier: SubscriptionTier = 'free',
  userId?: string
): Promise<ApplyPromotionResult> {
  try {
    const admin = await createAdminClient();

    // Find promotion
    const { data: promotion, error: fetchError } = await (admin
      .from('payment_promotions' as any)
      .select('*')
      .eq('code', code.toUpperCase())
      .single() as unknown as Promise<{ data: Promotion | null; error: any }>);

    if (fetchError || !promotion) {
      return {
        success: false,
        discountAmount: 0,
        finalAmount: baseAmount,
        error: 'Promotion code not found',
      };
    }

    // Check if promotion is valid
    const validationError = validatePromotion(promotion, baseAmount, subscriptionTier, userId);
    if (validationError) {
      return {
        success: false,
        discountAmount: 0,
        finalAmount: baseAmount,
        error: validationError,
      };
    }

    // Calculate discount
    let discountAmount = 0;

    if (promotion.discount_type === 'percentage') {
      discountAmount = (baseAmount * promotion.discount_value) / 100;
      
      // Apply max discount cap if specified
      if (promotion.max_discount_amount && discountAmount > promotion.max_discount_amount) {
        discountAmount = promotion.max_discount_amount;
      }
    } else {
      // Fixed amount
      discountAmount = promotion.discount_value;
      // Don't discount more than the base amount
      if (discountAmount > baseAmount) {
        discountAmount = baseAmount;
      }
    }

    const finalAmount = Math.max(0, baseAmount - discountAmount);

    return {
      success: true,
      promotion,
      discountAmount: Math.round(discountAmount * 100) / 100,
      finalAmount: Math.round(finalAmount * 100) / 100,
    };
  } catch (error) {
    return {
      success: false,
      discountAmount: 0,
      finalAmount: baseAmount,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Validate promotion eligibility
 */
function validatePromotion(
  promotion: Promotion,
  baseAmount: number,
  subscriptionTier: SubscriptionTier,
  userId?: string
): string | null {
  const now = new Date();

  // Check validity period
  if (new Date(promotion.valid_from) > now) {
    return 'Promotion code is not yet valid';
  }

  if (promotion.valid_until && new Date(promotion.valid_until) < now) {
    return 'Promotion code has expired';
  }

  // Check subscription tier eligibility
  if (!promotion.applicable_tiers.includes(subscriptionTier)) {
    return 'Promotion code not available for your subscription tier';
  }

  // Check minimum purchase amount
  if (promotion.min_purchase_amount && baseAmount < promotion.min_purchase_amount) {
    return `Minimum purchase amount of $${promotion.min_purchase_amount} required`;
  }

  // Check max uses
  if (promotion.max_uses !== null && promotion.uses_count >= promotion.max_uses) {
    return 'Promotion code has reached maximum usage limit';
  }

  // Check if user has already used this promotion (if userId provided)
  // This would require checking promotion_usage table
  // For now, we allow it (can be enhanced later)

  return null;
}

/**
 * Record promotion usage
 */
export async function recordPromotionUsage(
  promotionId: string,
  userId: string,
  dropId: string | null,
  transactionId: string,
  discountAmount: number
): Promise<{ success: boolean; error?: string }> {
  try {
    const admin = await createAdminClient();

    // Insert usage record
    const { error: usageError } = await (admin
      .from('promotion_usage' as any)
      .insert({
        promotion_id: promotionId,
        user_id: userId,
        drop_id: dropId,
        transaction_id: transactionId,
        discount_amount: discountAmount,
      }) as unknown as Promise<{ error: any }>);

    if (usageError) {
      // Check if it's a duplicate (which is okay, just means already recorded)
      if (usageError.code !== '23505') { // Not a unique violation
        console.error('Failed to record promotion usage:', usageError);
        return { success: false, error: 'Failed to record promotion usage' };
      }
    }

    // Increment uses count
    const { error: updateError } = await (admin
      .from('payment_promotions' as any)
      .update({
        uses_count: (admin as any).raw('uses_count + 1'),
      })
      .eq('id', promotionId) as unknown as Promise<{ error: any }>);

    if (updateError) {
      console.error('Failed to increment promotion uses count:', updateError);
      // Don't fail the whole operation
    }

    return { success: true };
  } catch (error) {
    console.error('Error recording promotion usage:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Get active promotions for a user
 */
export async function getActivePromotions(
  subscriptionTier: SubscriptionTier = 'free'
): Promise<Promotion[]> {
  try {
    const admin = await createAdminClient();
    const now = new Date().toISOString();

    const { data: promotions, error } = await (admin
      .from('payment_promotions' as any)
      .select('*')
      .lte('valid_from', now)
      .or(`valid_until.is.null,valid_until.gte.${now}`)
      .contains('applicable_tiers', [subscriptionTier]) as unknown as Promise<{
      data: Promotion[] | null;
      error: any;
    }>);

    if (error) {
      console.error('Error fetching active promotions:', error);
      return [];
    }

    // Filter out promotions that have reached max uses
    return (promotions || []).filter(
      (p) => p.max_uses === null || p.uses_count < p.max_uses
    );
  } catch (error) {
    console.error('Error getting active promotions:', error);
    return [];
  }
}

