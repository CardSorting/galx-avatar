# Enhanced Payment Tracking System

## Overview

A comprehensive, granular, and flexible payment tracking system designed to handle all edge cases and provide complete audit trails.

## Architecture

### Core Components

1. **Payment State Machine** (`lib/drops/payment-states.ts`)
   - 10 distinct payment states
   - Validated state transitions
   - State history tracking
   - Terminal state detection

2. **Audit Trail System** (`lib/drops/payment-audit.ts`)
   - Complete event logging
   - Actor tracking (user/system/admin)
   - IP address and user agent logging
   - Queryable audit logs

3. **Payment Reconciliation** (`lib/drops/payment-reconciliation.ts`)
   - Multi-strategy matching
   - Confidence scoring
   - Automatic linking with validation

4. **Promotion System** (`lib/drops/promotion-service.ts`)
   - Flexible discount codes
   - Usage tracking
   - Tier-based eligibility

5. **Unified Payment Manager** (`lib/drops/payment-manager.ts`)
   - Orchestrates all payment operations
   - Unified interface
   - Complete lifecycle management

## Payment States

### State Flow

```
pending_payment
    ↓
payment_initiated
    ↓
payment_processing
    ↓
payment_completed ✅
```

### Alternative Flows

**Failure Path:**
```
payment_initiated → payment_failed
```

**Refund Path:**
```
payment_completed → payment_refunded
```

**Dispute Path:**
```
payment_completed → payment_disputed → payment_refunded (or) payment_completed
```

### State Details

| State | Description | Can Retry | Terminal |
|-------|-------------|-----------|----------|
| `pending_payment` | Payment not yet initiated | No | No |
| `payment_initiated` | Payment intent created | No | No |
| `payment_processing` | Payment in progress | No | No |
| `payment_completed` | Payment successful | No | No* |
| `payment_failed` | Payment failed | No | No |
| `payment_refunded` | Payment refunded | No | Yes |
| `payment_disputed` | Payment disputed | No | No |
| `payment_cancelled` | Payment cancelled | No | Yes |

*Can transition to refunded or disputed

## Payment Reconciliation

### Matching Strategies

1. **Exact Match** (confidence: exact)
   - User ID match (required)
   - Supply match (required)
   - Collection ID match
   - Amount match (within 1%)
   - Currency match
   - Payment method match

2. **High Confidence** (confidence: high)
   - User + Supply + Amount match

3. **Medium Confidence** (confidence: medium)
   - User + Supply match

4. **Low Confidence** (confidence: low)
   - User match only (not used for auto-linking)

### Scoring System

- User match: +10 points (required)
- Supply match: +10 points (required)
- Collection match: +5 points
- Amount match: +5 points
- Amount close: +2 points (within 5%)
- Currency match: +2 points
- Method match: +2 points

**Confidence Levels:**
- Exact: ≥25 points
- High: ≥20 points
- Medium: ≥15 points
- Low: <15 points

## Edge Cases Handled

### 1. Payment Before Drop Creation
- **Solution**: Pending payment transactions with metadata
- **Linking**: Automatic reconciliation on drop creation
- **Tracking**: Full audit trail

### 2. Payment Failures
- **Solution**: Clear failure state with reason tracking
- **Tracking**: Failure reasons logged
- **Validation**: State machine prevents invalid transitions

### 5. Payment Disputes
- **Solution**: Dispute state with resolution tracking
- **Audit**: Complete dispute history
- **Resolution**: Can resolve to refund or completed

### 6. Promotion Code Abuse
- **Solution**: Usage tracking and limits
- **Validation**: Multiple validation checks
- **Enforcement**: Database constraints

### 7. Race Conditions
- **Solution**: State machine validates transitions
- **Idempotency**: Safe to retry operations
- **Locking**: Database-level constraints

### 8. Partial Payments
- **Solution**: Not supported in current model (creation fee only)
- **Future**: Can be extended if needed

## Database Schema Enhancements

### New Tables

1. **`payment_audit_log`**
   - Complete event history
   - Actor tracking
   - Metadata storage

2. **`payment_promotions`**
   - Promotion codes
   - Discount configuration
   - Usage limits

3. **`promotion_usage`**
   - Promotion usage tracking
   - Prevents duplicate usage

### Enhanced Columns

**`nft_drops` table:**
- `payment_status` (granular state)
- `payment_state_metadata` (full state machine data)
- `last_payment_attempt_at`

**`drop_transactions` table:**
- `status_detail`
- `failure_reason`
- `completed_at`
- `cancelled_at`
- `refunded_at`

## API Endpoints

### Payment Operations

- `POST /api/drops/creation-fee` - Create payment intent
- `GET /api/drops/[dropId]/payment-status` - Get payment status
- `POST /api/drops/[dropId]/cancel-payment` - Cancel payment


## Usage Examples

### Initialize Payment

```typescript
import { initiatePayment } from '@/lib/drops/payment-manager';

const result = await initiatePayment({
  dropId: 'drop-123',
  userId: 'user-456',
  supply: 100,
  collectionId: 'col-789',
  subscriptionTier: 'pro',
  promotionCode: 'SUMMER2024', // Optional
});
```

### Get Payment Status

```typescript
import { getPaymentStatus } from '@/lib/drops/payment-manager';

const status = await getPaymentStatus('drop-123');
// Returns: { status, state, canRetry, retryCount, expiresAt, isExpired }
```

### Retry Payment

```typescript
import { retryPayment } from '@/lib/drops/payment-retry';

const result = await retryPayment('drop-123', {
  newPaymentIntentId: 'pi_new_123',
  reason: 'Retry after failure',
});
```

### Reconcile Payment

```typescript
import { reconcilePaymentForDrop } from '@/lib/drops/payment-manager';

const result = await reconcilePaymentForDrop(
  'drop-123',
  'user-456',
  100,
  'col-789'
);
```

## Benefits

✅ **Granular Tracking**: 10 payment states vs simple paid/unpaid  
✅ **Complete Audit Trail**: Every event logged with metadata  
✅ **Robust Matching**: Multiple strategies with confidence scoring  
✅ **Retry Logic**: Automatic retries with exponential backoff  
✅ **Expiration Handling**: Automatic cleanup of stale payments  
✅ **Promotion Support**: Flexible discount code system  
✅ **Edge Case Coverage**: Handles all payment scenarios  
✅ **State Validation**: Prevents invalid state transitions  
✅ **Extensible**: Easy to add new states or features  

## Migration Path

1. Run enhanced migration: `enhance_payment_tracking.sql`
2. Existing drops: Migrate simple boolean to state machine
3. Backfill: Create audit logs for existing payments
4. Monitor: Track state transitions and edge cases

## Future Enhancements

- Payment analytics dashboard
- Automatic retry scheduling
- Refund automation
- Dispute resolution workflow
- Multi-currency support
- Payment splitting (if needed)
- Subscription-based drop credits

