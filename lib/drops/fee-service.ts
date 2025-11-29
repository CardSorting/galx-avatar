/**
 * Fee Service
 * Handles creation fee payment tracking and verification
 */

import { createAdminClient } from '@/lib/supabase/server';
import type { DropTransactionInsert } from '@/types/monetization';

export interface FeePaymentRecord {
  dropId: string;
  amount: number;
  currency: string;
  paymentMethod: 'stripe' | 'sol' | 'free_promo';
  transactionId: string | null;
  metadata?: Record<string, any>;
}

/**
 * Record a creation fee payment for a drop
 */
export async function recordCreationFeePayment(
  record: FeePaymentRecord
): Promise<{ success: boolean; error?: string }> {
  try {
    const admin = await createAdminClient();

    // Update drop with payment information
    const { error: updateError } = await (admin
      .from('nft_drops' as any)
      .update({
        creation_fee: record.amount,
        creation_fee_paid: true,
        creation_fee_payment_method: record.paymentMethod,
        creation_fee_transaction_id: record.transactionId,
        creation_fee_paid_at: new Date().toISOString(),
      })
      .eq('id', record.dropId) as unknown as Promise<{ error: any }>);

    if (updateError) {
      console.error('Failed to update drop payment status:', updateError);
      return { success: false, error: 'Failed to record payment' };
    }

    // Create transaction record
    const transaction: DropTransactionInsert = {
      drop_id: record.dropId,
      transaction_type: 'creation_fee',
      amount: record.amount,
      currency: record.currency,
      payment_method: record.paymentMethod,
      transaction_id: record.transactionId,
      status: 'completed',
      metadata: record.metadata || null,
    };

    const { error: transactionError } = await (admin
      .from('drop_transactions' as any)
      .insert(transaction) as unknown as Promise<{ error: any }>);

    if (transactionError) {
      console.error('Failed to create transaction record:', transactionError);
      // Don't fail the whole operation if transaction record fails
      // The drop update already succeeded
    }

    return { success: true };
  } catch (error) {
    console.error('Error recording creation fee payment:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Check if a drop has paid its creation fee
 */
export async function hasPaidCreationFee(dropId: string): Promise<boolean> {
  try {
    const admin = await createAdminClient();

    const { data, error } = await (admin
      .from('nft_drops' as any)
      .select('creation_fee_paid')
      .eq('id', dropId)
      .single() as unknown as Promise<{ data: any | null; error: any }>);

    if (error || !data) {
      return false;
    }

    return data.creation_fee_paid === true;
  } catch (error) {
    console.error('Error checking creation fee payment:', error);
    return false;
  }
}

/**
 * Get payment status for a drop
 */
export async function getDropPaymentStatus(dropId: string) {
  try {
    const admin = await createAdminClient();

    const { data, error } = await (admin
      .from('nft_drops' as any)
      .select('creation_fee, creation_fee_paid, creation_fee_payment_method, creation_fee_transaction_id, creation_fee_paid_at')
      .eq('id', dropId)
      .single() as unknown as Promise<{ data: any | null; error: any }>);

    if (error || !data) {
      return null;
    }

    return {
      fee: data.creation_fee,
      paid: data.creation_fee_paid,
      paymentMethod: data.creation_fee_payment_method,
      transactionId: data.creation_fee_transaction_id,
      paidAt: data.creation_fee_paid_at,
    };
  } catch (error) {
    console.error('Error getting drop payment status:', error);
    return null;
  }
}

