/**
 * Payment State Machine
 * Comprehensive payment status tracking with state transitions
 */

export type PaymentStatus =
  | 'pending_payment' // Payment required but not initiated
  | 'payment_initiated' // Payment intent created
  | 'payment_processing' // Payment in progress
  | 'payment_completed' // Payment successfully completed
  | 'payment_failed' // Payment failed
  | 'payment_refunded' // Payment refunded
  | 'payment_disputed' // Payment disputed/chargeback
  | 'payment_cancelled'; // Payment cancelled by user

export type PaymentMethod = 'stripe' | 'sol' | 'free_promo' | 'credit' | 'manual';

export interface PaymentStateTransition {
  from: PaymentStatus;
  to: PaymentStatus;
  timestamp: string;
  reason?: string;
  metadata?: Record<string, any>;
}

/**
 * Valid state transitions
 * Defines the allowed state transitions for payment status
 */
export const VALID_STATE_TRANSITIONS: Record<PaymentStatus, PaymentStatus[]> = {
  pending_payment: [
    'payment_initiated',
    'payment_cancelled',
  ],
  payment_initiated: [
    'payment_processing',
    'payment_failed',
    'payment_cancelled',
  ],
  payment_processing: [
    'payment_completed',
    'payment_failed',
  ],
  payment_completed: [
    'payment_refunded',
    'payment_disputed',
  ],
  payment_failed: [
    'payment_cancelled', // Can cancel failed payments
  ],
  payment_refunded: [], // Terminal state
  payment_disputed: [
    'payment_refunded',
    'payment_completed', // Dispute resolved in favor
  ],
  payment_cancelled: [], // Terminal state
};

/**
 * Check if a state transition is valid
 */
export function isValidTransition(
  from: PaymentStatus,
  to: PaymentStatus
): boolean {
  const allowedTransitions = VALID_STATE_TRANSITIONS[from];
  return allowedTransitions.includes(to);
}

/**
 * Get terminal states (states that can't transition further)
 */
export function isTerminalState(status: PaymentStatus): boolean {
  return VALID_STATE_TRANSITIONS[status].length === 0;
}


/**
 * Payment state metadata
 */
export interface PaymentStateMetadata {
  currentStatus: PaymentStatus;
  transitions: PaymentStateTransition[];
  paymentIntentId?: string;
  paymentMethod?: PaymentMethod;
  amount?: number;
  currency?: string;
  lastAttemptAt?: string;
  failureReason?: string;
  refundReason?: string;
  disputeDetails?: Record<string, any>;
}

/**
 * Create initial payment state
 */
export function createInitialPaymentState(
  amount: number,
  currency: string = 'USD'
): PaymentStateMetadata {
  return {
    currentStatus: 'pending_payment',
    transitions: [
      {
        from: 'pending_payment',
        to: 'pending_payment',
        timestamp: new Date().toISOString(),
        reason: 'Initial state',
      },
    ],
    amount,
    currency,
  };
}

/**
 * Validate state transition and create transition record
 */
export function createStateTransition(
  currentState: PaymentStateMetadata,
  newStatus: PaymentStatus,
  reason?: string,
  metadata?: Record<string, any>
): { valid: boolean; transition?: PaymentStateTransition; error?: string } {
  if (!isValidTransition(currentState.currentStatus, newStatus)) {
    return {
      valid: false,
      error: `Invalid transition from ${currentState.currentStatus} to ${newStatus}`,
    };
  }

  const transition: PaymentStateTransition = {
    from: currentState.currentStatus,
    to: newStatus,
    timestamp: new Date().toISOString(),
    reason,
    metadata,
  };

  return {
    valid: true,
    transition,
  };
}

/**
 * Apply state transition
 */
export function applyStateTransition(
  currentState: PaymentStateMetadata,
  newStatus: PaymentStatus,
  reason?: string,
  metadata?: Record<string, any>
): PaymentStateMetadata {
  const { valid, transition, error } = createStateTransition(
    currentState,
    newStatus,
    reason,
    metadata
  );

  if (!valid || !transition) {
    throw new Error(error || 'Invalid state transition');
  }

  const updatedState: PaymentStateMetadata = {
    ...currentState,
    currentStatus: newStatus,
    transitions: [...currentState.transitions, transition],
  };

  // Store failure reason
  if (newStatus === 'payment_failed') {
    updatedState.failureReason = reason || metadata?.error || 'Unknown error';
    updatedState.lastAttemptAt = new Date().toISOString();
  }

  return updatedState;
}

