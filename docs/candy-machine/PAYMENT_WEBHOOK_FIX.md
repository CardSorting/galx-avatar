# Payment Webhook Investigation & Fix

## Issue Identified

The webhook handler (lines 170-174 in `app/api/webhooks/stripe/route.ts`) had a comment indicating a problem:

> "Find the drop that this payment is for. Note: We need to track this in metadata or use a different approach. For now, we'll need to store the drop ID in payment intent metadata when creating it. This will be handled when we update the payment creation flow."

**The Problem**: Payment intents are created BEFORE drops exist, so the webhook can't link payments to drops because the drop doesn't exist yet.

## Solution Implemented

A robust two-phase payment linking system that handles both scenarios:

### Scenario 1: Drop Created First (Rare)
- Drop ID is included in payment intent metadata
- Webhook directly links payment to drop

### Scenario 2: Payment Before Drop Creation (Common)
1. Payment intent created with user_id, supply, collection_id
2. User pays → Webhook fires → Creates **pending payment transaction** (no drop_id)
3. Drop created → Automatically links pending payment
4. Payment recorded on drop

## Files Changed

### 1. Webhook Handler (`app/api/webhooks/stripe/route.ts`)
- ✅ Handles both scenarios
- ✅ Creates pending payment records when drop doesn't exist
- ✅ Directly links payments when drop exists

### 2. Payment Linker Service (`lib/drops/payment-linker.ts`) - NEW
- Finds pending payments matching user + supply + collection
- Links them to drops automatically
- Updates drop payment status

### 3. Drop Creation Hook (`hooks/use-drops-creation.ts`)
- After drop creation, automatically links pending payments
- Non-blocking (won't fail drop creation if linking fails)

### 4. Payment API (`app/api/drops/creation-fee/route.ts`)
- Includes collection_id in metadata for better matching

### 5. Database Migration (`supabase/migrations/add_drop_monetization.sql`)
- ✅ Made `drop_id` nullable in `drop_transactions` table
- ✅ Added index for pending payment lookups
- ✅ Updated RLS policies to allow viewing pending payments

## How It Works

```
Payment Flow:
1. User initiates payment → Payment intent created (no drop_id)
2. User pays → Webhook fires
3. Webhook checks: drop_id in metadata?
   - NO → Create pending payment transaction (drop_id = null)
   - YES → Record payment directly
4. Drop created → Auto-links pending payment
5. Drop marked as paid
```

## Matching Criteria

Pending payments are matched by:
- ✅ Same user_id
- ✅ Same supply (exact match)
- ✅ Same collection_id (if provided)
- ✅ Has `pending_linking: true` flag
- ✅ Status: completed
- ✅ Not yet linked (drop_id is null)

## Benefits

✅ **Handles both flows** - Payment before or after drop creation  
✅ **Automatic** - No manual intervention needed  
✅ **Safe** - Strict matching prevents wrong links  
✅ **Robust** - Won't break if linking fails  
✅ **Auditable** - Full transaction history  

## Testing Recommendations

1. ✅ Test payment before drop creation (should auto-link)
2. ✅ Test payment after drop creation (direct link)
3. ✅ Test multiple drops same user (correct matching)
4. ✅ Test wrong supply/user (no false matches)
5. ✅ Test webhook retries (idempotent)

## See Also

- `PAYMENT_LINKING_SOLUTION.md` - Detailed technical documentation
- `MONETIZATION_IMPLEMENTATION.md` - Full monetization system docs

