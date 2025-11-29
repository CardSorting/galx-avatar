/**
 * Payment Manager Service
 * Unified service that orchestrates all payment operations
 * Integrates state machine, reconciliation, and promotions
 */

import {
  createInitialPaymentState,
  applyStateTransition,
  type PaymentStateMetadata,
  type PaymentStatus,
} from './payment-states';
import { recordAuditEvent } from './payment-audit';
import { reconcilePayment, findMatchingPayments } from './payment-reconciliation';
import { applyPromotion, recordPromotionUsage } from './promotion-service';
import { calculateDropCreationFee } from '../nft/fee-calculator';
import { linkPendingPaymentToDrop } from './payment-linker';
import { createAdminClient } from '@/lib/supabase/server';
import type { SubscriptionTier } from '@/types/database';

export interface InitiatePaymentParams {
  dropId: string;
  userId: string;
  supply: number;
  collectionId?: string;
  subscriptionTier: SubscriptionTier;
  promotionCode?: string;
  amount?: number; // Optional: if already calculated
  currency?: string;
}

export interface PaymentStatusResult {
  status: PaymentStatus;
  state: PaymentStateMetadata;
}

/**
 * Initialize payment for a drop
 */
export async function initiatePayment(
  params: InitiatePaymentParams
): Promise<{
  success: boolean;
  paymentIntentId?: string;
  amount: number;
  state?: PaymentStateMetadata;
  error?: string;
}> {
  try {
    // Calculate fee with promotion if provided
    let finalAmount = params.amount;
    let promotionApplied = null;

    if (!finalAmount) {
      const feeCalculation = calculateDropCreationFee(
        params.supply,
        params.subscriptionTier,
        { currency: params.currency || 'USD' }
      );

      finalAmount = feeCalculation.creationFee;

      // Apply promotion code if provided
      if (params.promotionCode) {
        const promotionResult = await applyPromotion(
          params.promotionCode,
          finalAmount,
          params.subscriptionTier,
          params.userId
        );

        if (promotionResult.success && promotionResult.promotion) {
          finalAmount = promotionResult.finalAmount;
          promotionApplied = {
            code: promotionResult.promotion.code,
            discountAmount: promotionResult.discountAmount,
            discountType: promotionResult.promotion.discount_type,
          };
        }
      }
    }

    // Create initial payment state
    const paymentState = createInitialPaymentState(
      finalAmount,
      params.currency || 'USD'
    );

    // Update state to payment_initiated
    const initiatedState = applyStateTransition(
      paymentState,
      'payment_initiated',
      'Payment initiated',
      {
        drop_id: params.dropId,
        user_id: params.userId,
        supply: params.supply,
        collection_id: params.collectionId,
        promotion_applied: promotionApplied,
      }
    );

    // Update drop with payment state
    const admin = await createAdminClient();
    const { error: updateError } = await (admin
      .from('nft_drops' as any)
      .update({
        payment_status: 'payment_initiated',
        payment_state_metadata: initiatedState,
        creation_fee: finalAmount,
        subscription_tier_at_creation: params.subscriptionTier,
      })
      .eq('id', params.dropId) as unknown as Promise<{ error: any }>);

    if (updateError) {
      return {
        success: false,
        amount: finalAmount,
        error: `Failed to update payment state: ${updateError.message}`,
      };
    }

    // Record audit event
    await recordAuditEvent({
      drop_id: params.dropId,
      transaction_id: null,
      event_type: 'payment_initiated',
      status_after: 'payment_initiated',
      amount: finalAmount,
      currency: params.currency || 'USD',
      actor_type: 'user',
      actor_id: params.userId,
      message: 'Payment initiated',
      metadata: {
        promotion_applied: promotionApplied,
        subscription_tier: params.subscriptionTier,
      },
    });

    return {
      success: true,
      amount: finalAmount,
      state: initiatedState,
    };
  } catch (error) {
    return {
      success: false,
      amount: params.amount || 0,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Get comprehensive payment status
 */
export async function getPaymentStatus(dropId: string): Promise<PaymentStatusResult | null> {
  try {
    const admin = await createAdminClient();

    const { data: drop, error } = await (admin
      .from('nft_drops' as any)
      .select('payment_status, payment_state_metadata')
      .eq('id', dropId)
      .single() as unknown as Promise<{ data: any | null; error: any }>);

    if (error || !drop) {
      return null;
    }

    const state: PaymentStateMetadata = drop.payment_state_metadata || {
      currentStatus: drop.payment_status,
      transitions: [],
    };

    const status = drop.payment_status as PaymentStatus;

    return {
      status,
      state,
    };
  } catch (error) {
    console.error('Error getting payment status:', error);
    return null;
  }
}

/**
 * Complete payment (called after successful payment)
 */
export async function completePayment(
  dropId: string,
  transactionId: string,
  paymentMethod: 'stripe' | 'sol' | 'free_promo',
  metadata?: Record<string, any>
): Promise<{ success: boolean; error?: string }> {
  try {
    const admin = await createAdminClient();

    // Get current state
    const { data: drop, error: fetchError } = await (admin
      .from('nft_drops' as any)
      .select('payment_status, payment_state_metadata, creation_fee, subscription_tier_at_creation')
      .eq('id', dropId)
      .single() as unknown as Promise<{ data: any | null; error: any }>);

    if (fetchError || !drop) {
      return { success: false, error: 'Drop not found' };
    }

    const currentState: PaymentStateMetadata = drop.payment_state_metadata || {
      currentStatus: drop.payment_status,
      transitions: [],
    };

    // Apply state transition
    const completedState = applyStateTransition(
      currentState,
      'payment_completed',
      'Payment completed successfully',
      {
        transaction_id: transactionId,
        payment_method: paymentMethod,
        completed_at: new Date().toISOString(),
        ...metadata,
      }
    );

    // Update drop
    const { error: updateError } = await (admin
      .from('nft_drops' as any)
      .update({
        payment_status: 'payment_completed',
        payment_state_metadata: completedState,
        creation_fee_paid: true,
        creation_fee_payment_method: paymentMethod,
        creation_fee_transaction_id: transactionId,
        creation_fee_paid_at: new Date().toISOString(),
      })
      .eq('id', dropId) as unknown as Promise<{ error: any }>);

    if (updateError) {
      return {
        success: false,
        error: `Failed to update payment: ${updateError.message}`,
      };
    }

    // Record in drop_transactions
    const { recordCreationFeePayment } = await import('./fee-service');
    await recordCreationFeePayment({
      dropId,
      amount: drop.creation_fee,
      currency: 'USD',
      paymentMethod,
      transactionId,
      metadata,
    });

    // Record audit event
    await recordAuditEvent({
      drop_id: dropId,
      transaction_id: transactionId,
      event_type: 'payment_succeeded',
      status_before: currentState.currentStatus,
      status_after: 'payment_completed',
      payment_method: paymentMethod,
      amount: drop.creation_fee,
      actor_type: 'system',
      message: 'Payment completed successfully',
      metadata,
    });

    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Fail payment
 */
export async function failPayment(
  dropId: string,
  reason: string,
  metadata?: Record<string, any>
): Promise<{ success: boolean; error?: string }> {
  try {
    const admin = await createAdminClient();

    const { data: drop, error: fetchError } = await (admin
      .from('nft_drops' as any)
      .select('payment_status, payment_state_metadata')
      .eq('id', dropId)
      .single() as unknown as Promise<{ data: any | null; error: any }>);

    if (fetchError || !drop) {
      return { success: false, error: 'Drop not found' };
    }

    const currentState: PaymentStateMetadata = drop.payment_state_metadata || {
      currentStatus: drop.payment_status,
      transitions: [],
    };

    const failedState = applyStateTransition(
      currentState,
      'payment_failed',
      reason,
      metadata
    );

    const { error: updateError } = await (admin
      .from('nft_drops' as any)
      .update({
        payment_status: 'payment_failed',
        payment_state_metadata: failedState,
        last_payment_attempt_at: new Date().toISOString(),
      })
      .eq('id', dropId) as unknown as Promise<{ error: any }>);

    if (updateError) {
      return {
        success: false,
        error: `Failed to update payment: ${updateError.message}`,
      };
    }

    await recordAuditEvent({
      drop_id: dropId,
      transaction_id: null,
      event_type: 'payment_failed',
      status_before: currentState.currentStatus,
      status_after: 'payment_failed',
      actor_type: 'system',
      message: reason,
      metadata,
    });

    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Reconcile and link payment to drop (called after drop creation)
 */
export async function reconcilePaymentForDrop(
  dropId: string,
  userId: string,
  supply: number,
  collectionId?: string
): Promise<{
  success: boolean;
  linked: boolean;
  matched?: any;
  error?: string;
}> {
  try {
    // Get drop to get amount
    const admin = await createAdminClient();
    const { data: drop } = await (admin
      .from('nft_drops' as any)
      .select('creation_fee')
      .eq('id', dropId)
      .single() as unknown as Promise<{ data: any | null }>);

    const result = await reconcilePayment(
      dropId,
      {
        userId,
        supply,
        collectionId,
        amount: drop?.creation_fee,
        timeWindowMinutes: 60,
      },
      {
        autoLink: true,
        requireExactMatch: false, // Allow high confidence matches
      }
    );

    return {
      success: result.success,
      linked: result.linked || false,
      matched: result.matched,
      error: result.error,
    };
  } catch (error) {
    return {
      success: false,
      linked: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

