/**
 * Monetization Types
 * Types for drop creation fees and transactions
 */

export type PaymentMethod = 'stripe' | 'sol' | 'free_promo';
export type TransactionType = 'creation_fee' | 'refund';
export type TransactionStatus = 'pending' | 'completed' | 'failed' | 'refunded';

export interface DropTransaction {
  id: string;
  drop_id: string;
  transaction_type: TransactionType;
  amount: number;
  currency: string;
  payment_method: PaymentMethod | null;
  transaction_id: string | null;
  status: TransactionStatus;
  metadata: Record<string, any> | null;
  created_at: string;
  updated_at: string;
}

export interface DropTransactionInsert {
  drop_id: string;
  transaction_type: TransactionType;
  amount: number;
  currency?: string;
  payment_method?: PaymentMethod | null;
  transaction_id?: string | null;
  status?: TransactionStatus;
  metadata?: Record<string, any> | null;
}

export interface PaymentIntentResult {
  clientSecret: string;
  paymentIntentId: string;
  amount: number;
  currency: string;
}

