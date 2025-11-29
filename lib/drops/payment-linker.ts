/**
 * Payment Linker Service
 * Links pending payments to drops when they are created
 */

import { createAdminClient } from '@/lib/supabase/server';

export interface LinkPaymentToDropParams {
  dropId: string;
  userId: string;
  supply: number;
  collectionId?: string;
}

/**
 * Link a pending payment transaction to a newly created drop
 * This handles the case where payment happens before drop creation
 */
export async function linkPendingPaymentToDrop(
  params: LinkPaymentToDropParams
): Promise<{ success: boolean; transactionId?: string; error?: string }> {
  try {
    const admin = await createAdminClient();

    // Find pending payment transactions that match:
    // - Same user
    // - Same supply (or within reasonable range)
    // - Status: completed
    // - Has pending_linking flag
    // - Not yet linked to a drop
    const { data: pendingTransactions, error: queryError } = await (admin
      .from('drop_transactions' as any)
      .select('*')
      .is('drop_id', null)
      .eq('status', 'completed')
      .eq('transaction_type', 'creation_fee')
      .order('created_at', { ascending: false })
      .limit(10) as unknown as Promise<{ data: any[] | null; error: any }>);

    if (queryError) {
      console.error('Error querying pending transactions:', queryError);
      return { success: false, error: 'Failed to query pending payments' };
    }

    if (!pendingTransactions || pendingTransactions.length === 0) {
      // No pending payments found - this is okay, maybe user paid after drop creation
      return { success: true };
    }

    // Find matching transaction by checking metadata
    const matchingTransaction = pendingTransactions.find((tx) => {
      const metadata = tx.metadata as any;
      
      // Must have pending_linking flag
      if (!metadata?.pending_linking) {
        return false;
      }

      // Must match user
      if (metadata.supabase_user_id !== params.userId) {
        return false;
      }

      // Must match supply (exact match or close)
      const txSupply = parseInt(metadata.supply || '0', 10);
      if (txSupply !== params.supply) {
        return false;
      }

      // Optional: match collection_id if provided
      if (params.collectionId && metadata.collection_id) {
        if (metadata.collection_id !== params.collectionId) {
          return false;
        }
      }

      return true;
    });

    if (!matchingTransaction) {
      // No matching payment found - this is okay
      return { success: true };
    }

    // Link the transaction to the drop
    const { error: updateError } = await (admin
      .from('drop_transactions' as any)
      .update({
        drop_id: params.dropId,
        metadata: {
          ...(matchingTransaction.metadata as object || {}),
          linked_at: new Date().toISOString(),
          pending_linking: false,
        },
      })
      .eq('id', matchingTransaction.id) as unknown as Promise<{ error: any }>);

    if (updateError) {
      console.error('Error linking transaction to drop:', updateError);
      return { success: false, error: 'Failed to link payment to drop' };
    }

    // Update the drop with payment information
    const { error: dropUpdateError } = await (admin
      .from('nft_drops' as any)
      .update({
        creation_fee: matchingTransaction.amount,
        creation_fee_paid: true,
        creation_fee_payment_method: matchingTransaction.payment_method,
        creation_fee_transaction_id: matchingTransaction.transaction_id,
        creation_fee_paid_at: matchingTransaction.created_at,
      })
      .eq('id', params.dropId) as unknown as Promise<{ error: any }>);

    if (dropUpdateError) {
      console.error('Error updating drop payment status:', dropUpdateError);
      // Transaction was linked, but drop update failed - log but don't fail
    }

    return {
      success: true,
      transactionId: matchingTransaction.transaction_id || undefined,
    };
  } catch (error) {
    console.error('Error linking pending payment to drop:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Check if user has a pending payment that can be used for drop creation
 */
export async function hasPendingPayment(
  userId: string,
  supply: number
): Promise<{ hasPayment: boolean; amount?: number; transactionId?: string }> {
  try {
    const admin = await createAdminClient();

    const { data: pendingTransactions, error } = await (admin
      .from('drop_transactions' as any)
      .select('*')
      .is('drop_id', null)
      .eq('status', 'completed')
      .eq('transaction_type', 'creation_fee')
      .order('created_at', { ascending: false })
      .limit(1) as unknown as Promise<{ data: any[] | null; error: any }>);

    if (error || !pendingTransactions || pendingTransactions.length === 0) {
      return { hasPayment: false };
    }

    const transaction = pendingTransactions[0];
    const metadata = transaction.metadata as any;

    // Check if it matches this user and supply
    if (
      metadata?.pending_linking &&
      metadata.supabase_user_id === userId &&
      parseInt(metadata.supply || '0', 10) === supply
    ) {
      return {
        hasPayment: true,
        amount: transaction.amount,
        transactionId: transaction.transaction_id || undefined,
      };
    }

    return { hasPayment: false };
  } catch (error) {
    console.error('Error checking pending payment:', error);
    return { hasPayment: false };
  }
}

