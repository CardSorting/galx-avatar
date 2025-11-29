/**
 * Payment Audit Trail Service
 * Comprehensive logging and tracking of all payment-related events
 */

import { createAdminClient } from '@/lib/supabase/server';
import type { PaymentStatus, PaymentMethod } from './payment-states';

export type AuditEventType =
  | 'payment_initiated'
  | 'payment_attempted'
  | 'payment_succeeded'
  | 'payment_failed'
  | 'payment_refunded'
  | 'payment_cancelled'
  | 'payment_disputed'
  | 'state_transition'
  | 'payment_linked'
  | 'payment_unlinked'
  | 'refund_processed'
  | 'dispute_created'
  | 'dispute_resolved'
  | 'manual_intervention'
  | 'system_error';

export interface AuditEvent {
  id?: string;
  drop_id: string | null;
  transaction_id: string | null;
  event_type: AuditEventType;
  status_before?: PaymentStatus;
  status_after?: PaymentStatus;
  payment_method?: PaymentMethod;
  amount?: number;
  currency?: string;
  actor_type: 'user' | 'system' | 'admin';
  actor_id?: string;
  message: string;
  metadata?: Record<string, any>;
  ip_address?: string;
  user_agent?: string;
  created_at?: string;
}

/**
 * Record an audit event
 */
export async function recordAuditEvent(
  event: AuditEvent
): Promise<{ success: boolean; eventId?: string; error?: string }> {
  try {
    const admin = await createAdminClient();

    const { data, error } = await (admin
      .from('payment_audit_log' as any)
      .insert({
        drop_id: event.drop_id,
        transaction_id: event.transaction_id,
        event_type: event.event_type,
        status_before: event.status_before,
        status_after: event.status_after,
        payment_method: event.payment_method,
        amount: event.amount,
        currency: event.currency,
        actor_type: event.actor_type,
        actor_id: event.actor_id,
        message: event.message,
        metadata: event.metadata || null,
        ip_address: event.ip_address,
        user_agent: event.user_agent,
      })
      .select('id')
      .single() as unknown as Promise<{ data: { id: string } | null; error: any }>);

    if (error) {
      console.error('Failed to record audit event:', error);
      return { success: false, error: 'Failed to record audit event' };
    }

    return {
      success: true,
      eventId: data?.id,
    };
  } catch (error) {
    console.error('Error recording audit event:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Get audit trail for a drop
 */
export async function getDropAuditTrail(dropId: string) {
  try {
    const admin = await createAdminClient();

    const { data, error } = await (admin
      .from('payment_audit_log' as any)
      .select('*')
      .eq('drop_id', dropId)
      .order('created_at', { ascending: false }) as unknown as Promise<{
      data: AuditEvent[] | null;
      error: any;
    }>);

    if (error) {
      console.error('Failed to fetch audit trail:', error);
      return null;
    }

    return data || [];
  } catch (error) {
    console.error('Error fetching audit trail:', error);
    return null;
  }
}

/**
 * Get audit trail for a transaction
 */
export async function getTransactionAuditTrail(transactionId: string) {
  try {
    const admin = await createAdminClient();

    const { data, error } = await (admin
      .from('payment_audit_log' as any)
      .select('*')
      .eq('transaction_id', transactionId)
      .order('created_at', { ascending: false }) as unknown as Promise<{
      data: AuditEvent[] | null;
      error: any;
    }>);

    if (error) {
      console.error('Failed to fetch transaction audit trail:', error);
      return null;
    }

    return data || [];
  } catch (error) {
    console.error('Error fetching transaction audit trail:', error);
    return null;
  }
}

/**
 * Helper function to create audit event from request
 */
export function createAuditEventFromRequest(
  event: Omit<AuditEvent, 'actor_type' | 'ip_address' | 'user_agent'>,
  request?: { headers: Headers }
): AuditEvent {
  const ipAddress = request?.headers.get('x-forwarded-for')?.split(',')[0] ||
                    request?.headers.get('x-real-ip') ||
                    undefined;
  const userAgent = request?.headers.get('user-agent') || undefined;

  return {
    ...event,
    actor_type: event.actor_id ? 'user' : 'system',
    ip_address: ipAddress,
    user_agent: userAgent,
  };
}

