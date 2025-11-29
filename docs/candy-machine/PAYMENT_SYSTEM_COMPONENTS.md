# Payment System Components Reference

## File Structure

```
lib/drops/
├── payment-states.ts          # Payment state machine
├── payment-audit.ts           # Audit trail logging
├── payment-reconciliation.ts  # Payment matching & linking
├── payment-manager.ts         # Unified payment orchestrator
├── promotion-service.ts       # Promotion/discount codes
├── payment-linker.ts          # Payment-to-drop linking
└── fee-service.ts             # Basic fee operations

lib/nft/
└── fee-calculator.ts          # Fee calculation with promotions

app/api/
├── drops/creation-fee/        # Create payment intent
```

## Component Relationships

```
Payment Manager (orchestrator)
    ├── Payment States (state machine)
    ├── Payment Audit (logging)
    ├── Payment Reconciliation (matching)
    ├── Promotion Service (discounts)
    └── Fee Calculator (pricing)
```

## Quick Start

### 1. Initialize Payment

```typescript
import { initiatePayment } from '@/lib/drops/payment-manager';

await initiatePayment({
  dropId: 'drop-123',
  userId: 'user-456',
  supply: 100,
  subscriptionTier: 'pro',
  promotionCode: 'DISCOUNT10', // Optional
});
```

### 2. Complete Payment

```typescript
import { completePayment } from '@/lib/drops/payment-manager';

await completePayment(
  'drop-123',
  'pi_stripe_123',
  'stripe',
  { stripeCustomerId: 'cus_123' }
);
```

### 3. Handle Failures

```typescript
import { failPayment } from '@/lib/drops/payment-manager';

await failPayment('drop-123', 'Insufficient funds', {
  errorCode: 'insufficient_funds',
});
```

### 4. Reconcile After Drop Creation

```typescript
import { reconcilePaymentForDrop } from '@/lib/drops/payment-manager';

await reconcilePaymentForDrop(
  'drop-123',
  'user-456',
  100,
  'col-789'
);
```

## State Transitions

All state transitions are validated and logged:

```typescript
import { applyStateTransition, isValidTransition } from '@/lib/drops/payment-states';

// Check if transition is valid
if (isValidTransition('payment_initiated', 'payment_completed')) {
  // Safe to transition
}

// Apply transition (validates automatically)
const newState = applyStateTransition(
  currentState,
  'payment_completed',
  'Payment succeeded',
  { transactionId: 'pi_123' }
);
```

## Audit Trail

All operations are automatically audited:

```typescript
import { recordAuditEvent } from '@/lib/drops/payment-audit';

await recordAuditEvent({
  drop_id: 'drop-123',
  event_type: 'payment_succeeded',
  status_after: 'payment_completed',
  actor_type: 'system',
  message: 'Payment completed',
});
```

## Promotion Codes

Apply and track promotions:

```typescript
import { applyPromotion } from '@/lib/drops/promotion-service';

const result = await applyPromotion(
  'SUMMER2024',
  100, // base amount
  'pro', // tier
  'user-123'
);

if (result.success) {
  console.log(`Discount: $${result.discountAmount}`);
  console.log(`Final: $${result.finalAmount}`);
}
```

## Error Handling

All services return structured error responses:

```typescript
const result = await initiatePayment(...);

if (!result.success) {
  console.error(result.error);
  // Handle error appropriately
}
```

## See Also

- `ENHANCED_PAYMENT_SYSTEM.md` - Full system documentation
- `PAYMENT_LINKING_SOLUTION.md` - Payment linking details
- `MONETIZATION_IMPLEMENTATION.md` - Monetization strategy

