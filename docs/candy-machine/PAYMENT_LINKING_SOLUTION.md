# Payment Linking Solution

## Problem

The original webhook implementation had a timing issue:
1. Payment intent is created **before** the drop exists
2. User pays the fee
3. Webhook fires with payment success
4. Drop is created **after** payment

The webhook couldn't link the payment to a drop because the drop didn't exist yet.

## Solution

A two-phase payment linking system that handles both scenarios:

### Scenario 1: Drop Created Before Payment
- Drop ID is included in payment intent metadata
- Webhook directly links payment to drop

### Scenario 2: Payment Before Drop Creation (Most Common)
1. **Payment Intent Created**: Includes user_id, supply, collection_id in metadata
2. **Payment Succeeds**: Webhook creates a **pending payment transaction** (no drop_id yet)
3. **Drop Created**: Drop creation automatically links the pending payment
4. **Payment Recorded**: Drop is marked as paid

## Implementation

### 1. Payment Intent Creation (`/api/drops/creation-fee`)

Includes metadata for matching:
```typescript
metadata: {
  supabase_user_id: user.id,
  fee_type: 'drop_creation_fee',
  supply: supply.toString(),
  subscription_tier: userTier,
  collection_id: collectionId, // For better matching
  // ... other metadata
}
```

### 2. Webhook Handler (`/api/webhooks/stripe`)

Handles both scenarios:

**Scenario 1**: Drop exists (drop_id in metadata)
- Directly records payment using `recordCreationFeePayment()`

**Scenario 2**: Drop doesn't exist yet
- Creates pending payment transaction in `drop_transactions` table
- Sets `drop_id = null`
- Includes `pending_linking: true` flag in metadata
- Stores all matching criteria (user_id, supply, collection_id)

### 3. Drop Creation (`hooks/use-drops-creation`)

After drop is created:
- Calls `linkPendingPaymentToDrop()` to find matching pending payment
- Links payment transaction to the new drop
- Updates drop payment status

### 4. Payment Linker Service (`lib/drops/payment-linker.ts`)

Finds and links pending payments:

**Matching Criteria:**
- Same user_id
- Same supply (exact match)
- Optional: Same collection_id
- Has `pending_linking: true` flag
- Status: completed
- Not yet linked (drop_id is null)

**Process:**
1. Query for pending transactions matching criteria
2. Link transaction to drop (update drop_id)
3. Update drop with payment information
4. Mark as linked (remove pending_linking flag)

## Database Schema

### `drop_transactions` Table

- `drop_id`: **Nullable** - allows pending payments
- `metadata`: Stores matching criteria and flags
- Index on `(metadata->>'pending_linking') WHERE drop_id IS NULL` for fast lookups

### Indexes

```sql
-- Find pending payments quickly
CREATE INDEX idx_drop_transactions_pending 
ON drop_transactions((metadata->>'pending_linking')) 
WHERE drop_id IS NULL;
```

## Flow Diagram

```
┌─────────────────┐
│ User Initiates  │
│ Payment         │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│ Payment Intent  │
│ Created         │
│ (no drop_id)    │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│ User Pays       │
└────────┬────────┘
         │
         ▼
┌─────────────────┐     ┌──────────────────┐
│ Webhook Fires   │────▶│ Create Pending   │
│ (no drop yet)   │     │ Payment Record   │
└─────────────────┘     │ drop_id = null   │
                        └──────────────────┘
                                 │
                                 ▼
                        ┌──────────────────┐
                        │ Drop Created     │
                        └────────┬─────────┘
                                 │
                                 ▼
                        ┌──────────────────┐
                        │ Link Pending     │
                        │ Payment          │
                        └────────┬─────────┘
                                 │
                                 ▼
                        ┌──────────────────┐
                        │ Drop Marked      │
                        │ as Paid          │
                        └──────────────────┘
```

## Benefits

✅ **Handles both flows**: Payment before or after drop creation  
✅ **Automatic linking**: No manual intervention needed  
✅ **Robust matching**: Multiple criteria ensure correct linking  
✅ **Safe**: Won't link wrong payments (exact user + supply match)  
✅ **Auditable**: Full transaction history with metadata  

## Edge Cases Handled

1. **Multiple pending payments**: Links most recent matching payment
2. **No matching payment**: Drop creation continues (payment may happen later)
3. **Payment after drop**: Can be linked later or handled manually
4. **Wrong user/supply**: Won't match due to strict criteria

## Testing

Test scenarios:
1. ✅ Payment before drop creation (auto-link)
2. ✅ Payment after drop creation (direct link via drop_id)
3. ✅ Multiple drops same user (correct matching)
4. ✅ Wrong supply/user (no false matches)

## Future Improvements

- Automatic cleanup of old unlinked payments
- Manual linking interface for edge cases
- Payment expiration/refund for unlinked payments
- Better error reporting if linking fails

