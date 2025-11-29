/**
 * Payment Reconciliation Service
 * Advanced matching and reconciliation of payments to drops
 * Handles edge cases and multiple payment scenarios
 */

import { createAdminClient } from '@/lib/supabase/server';
import { recordAuditEvent } from './payment-audit';
import type { PaymentMethod } from './payment-states';

export interface PaymentMatchCriteria {
  userId: string;
  supply: number;
  collectionId?: string;
  amount?: number;
  currency?: string;
  paymentMethod?: PaymentMethod;
  timeWindowMinutes?: number; // How far back to look for matches (default: 60)
}

export interface PaymentMatch {
  transactionId: string;
  amount: number;
  currency: string;
  paymentMethod: PaymentMethod;
  createdAt: string;
  metadata: Record<string, any>;
  confidence: 'exact' | 'high' | 'medium' | 'low';
  matchReason: string[];
}

/**
 * Find matching pending payments with multiple strategies
 */
export async function findMatchingPayments(
  criteria: PaymentMatchCriteria
): Promise<PaymentMatch[]> {
  try {
    const admin = await createAdminClient();

    const timeWindow = criteria.timeWindowMinutes || 60;
    const cutoffTime = new Date();
    cutoffTime.setMinutes(cutoffTime.getMinutes() - timeWindow);

    // Strategy 1: Exact match (user + supply + collection + amount)
    const { data: exactMatches } = await (admin
      .from('drop_transactions' as any)
      .select('*')
      .is('drop_id', null)
      .eq('status', 'completed')
      .eq('transaction_type', 'creation_fee')
      .gte('created_at', cutoffTime.toISOString())
      .order('created_at', { ascending: false })
      .limit(20) as unknown as Promise<{ data: any[] | null }>);

    if (!exactMatches || exactMatches.length === 0) {
      return [];
    }

    const matches: PaymentMatch[] = [];

    for (const tx of exactMatches) {
      const metadata = (tx.metadata || {}) as Record<string, any>;
      
      if (!metadata.pending_linking) {
        continue;
      }

      const matchScore: string[] = [];
      let confidence: PaymentMatch['confidence'] = 'low';
      let score = 0;

      // Check user match (required)
      if (metadata.supabase_user_id === criteria.userId) {
        matchScore.push('user_match');
        score += 10;
      } else {
        continue; // Must match user
      }

      // Check supply match (required)
      const txSupply = parseInt(metadata.supply || '0', 10);
      if (txSupply === criteria.supply) {
        matchScore.push('supply_match');
        score += 10;
      } else {
        continue; // Must match supply
      }

      // Check collection match (optional but increases confidence)
      if (criteria.collectionId && metadata.collection_id) {
        if (metadata.collection_id === criteria.collectionId) {
          matchScore.push('collection_match');
          score += 5;
        }
      }

      // Check amount match (optional but increases confidence)
      if (criteria.amount) {
        const amountDiff = Math.abs((tx.amount || 0) - criteria.amount);
        const amountThreshold = criteria.amount * 0.01; // 1% tolerance
        
        if (amountDiff <= amountThreshold) {
          matchScore.push('amount_match');
          score += 5;
        } else if (amountDiff <= amountThreshold * 5) {
          matchScore.push('amount_close');
          score += 2;
        }
      }

      // Check currency match
      if (criteria.currency && tx.currency === criteria.currency) {
        matchScore.push('currency_match');
        score += 2;
      }

      // Check payment method match
      if (criteria.paymentMethod && tx.payment_method === criteria.paymentMethod) {
        matchScore.push('method_match');
        score += 2;
      }

      // Determine confidence level
      if (score >= 25) {
        confidence = 'exact';
      } else if (score >= 20) {
        confidence = 'high';
      } else if (score >= 15) {
        confidence = 'medium';
      }

      matches.push({
        transactionId: tx.transaction_id || tx.id,
        amount: tx.amount,
        currency: tx.currency || 'USD',
        paymentMethod: tx.payment_method as PaymentMethod,
        createdAt: tx.created_at,
        metadata: metadata,
        confidence,
        matchReason: matchScore,
      });
    }

    // Sort by confidence and recency
    return matches.sort((a, b) => {
      const confidenceOrder = { exact: 4, high: 3, medium: 2, low: 1 };
      const confidenceDiff = confidenceOrder[b.confidence] - confidenceOrder[a.confidence];
      
      if (confidenceDiff !== 0) {
        return confidenceDiff;
      }
      
      // If same confidence, prefer more recent
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  } catch (error) {
    console.error('Error finding matching payments:', error);
    return [];
  }
}

/**
 * Reconcile payment with multiple matching strategies
 */
export async function reconcilePayment(
  dropId: string,
  criteria: PaymentMatchCriteria,
  options?: {
    autoLink?: boolean; // Auto-link if exact match found
    requireExactMatch?: boolean; // Only link exact matches
  }
): Promise<{
  success: boolean;
  matched?: PaymentMatch;
  linked?: boolean;
  error?: string;
}> {
  try {
    const matches = await findMatchingPayments(criteria);

    if (matches.length === 0) {
      return {
        success: true,
        error: 'No matching payments found',
      };
    }

    const bestMatch = matches[0];

    // Check if auto-linking is enabled
    if (options?.autoLink !== false && bestMatch.confidence !== 'low') {
      // Require exact match if specified
      if (options?.requireExactMatch && bestMatch.confidence !== 'exact') {
        return {
          success: true,
          matched: bestMatch,
          linked: false,
          error: 'Auto-link requires exact match',
        };
      }

      // Link the payment
      const { linkPendingPaymentToDrop } = await import('./payment-linker');
      const linkResult = await linkPendingPaymentToDrop({
        dropId,
        userId: criteria.userId,
        supply: criteria.supply,
        collectionId: criteria.collectionId,
      });

      if (linkResult.success) {
        // Record audit event
        await recordAuditEvent({
          drop_id: dropId,
          transaction_id: bestMatch.transactionId,
          event_type: 'payment_linked',
          status_after: 'payment_completed',
          payment_method: bestMatch.paymentMethod,
          amount: bestMatch.amount,
          currency: bestMatch.currency,
          actor_type: 'system',
          message: `Payment automatically linked with ${bestMatch.confidence} confidence`,
          metadata: {
            matchReasons: bestMatch.matchReason,
            confidence: bestMatch.confidence,
          },
        });

        return {
          success: true,
          matched: bestMatch,
          linked: true,
        };
      }
    }

    return {
      success: true,
      matched: bestMatch,
      linked: false,
    };
  } catch (error) {
    console.error('Error reconciling payment:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

