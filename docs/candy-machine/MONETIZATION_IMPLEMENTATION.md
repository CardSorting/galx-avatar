# Robust Monetization Implementation Guide

## Overview

This document describes the complete, robust, and flexible monetization system implemented for NFT drops. The system uses a **creation fee only** model with flexible pricing tiers and subscription-based discounts.

## Architecture

### 1. Fee Calculator Service (`lib/nft/fee-calculator.ts`)

The fee calculator is the core of the monetization system. It provides:

- **Flexible Pricing Tiers**: Configurable pricing based on drop size
- **Subscription Discounts**: Automatic discounts for Pro and Studio tiers
- **Custom Discount Support**: For promotions and special events
- **Monthly Limits**: Enforcement of drop creation limits per tier

**Key Functions:**
- `calculateDropCreationFee()` - Main function to calculate fees
- `calculateBaseCreationFee()` - Base pricing tier lookup
- `getSubscriptionBenefits()` - Get tier-specific benefits
- `canCreateDrop()` - Check if user can create a drop
- `getPricingInfo()` - Get pricing for UI display

### 2. Database Schema

**Migration**: `supabase/migrations/add_drop_monetization.sql`

Adds to `nft_drops` table:
- `creation_fee` - Fee amount charged
- `creation_fee_paid` - Payment status
- `creation_fee_payment_method` - Payment method used
- `creation_fee_transaction_id` - Payment transaction reference
- `creation_fee_paid_at` - Payment timestamp
- `subscription_tier_at_creation` - Tier snapshot for accounting

Creates `drop_transactions` table:
- Tracks all financial transactions
- Supports multiple transaction types (creation_fee, refund)
- Full audit trail with metadata

### 3. Payment API (`app/api/drops/creation-fee/route.ts`)

Creates Stripe payment intents for drop creation fees:

- Validates user and drop parameters
- Calculates fees based on size and tier
- Creates or retrieves Stripe customer
- Returns payment intent with client secret

### 4. Fee Service (`lib/drops/fee-service.ts`)

Handles fee payment tracking:

- `recordCreationFeePayment()` - Record successful payments
- `hasPaidCreationFee()` - Check payment status
- `getDropPaymentStatus()` - Get full payment details

### 5. Webhook Handler (`app/api/webhooks/stripe/route.ts`)

Processes Stripe webhook events:

- `payment_intent.succeeded` - Records creation fee payments
- Links payment intents to drops via metadata
- Updates drop payment status automatically

## Pricing Structure

### Base Pricing Tiers

| Drop Size | Base Fee | Description |
|-----------|----------|-------------|
| 1-50 NFTs | $15 | Small drops |
| 51-200 NFTs | $20 | Medium drops |
| 201-1000 NFTs | $25 | Large drops |
| 1000+ NFTs | $30 | Enterprise drops |

### Subscription Discounts

| Tier | Discount | Monthly Limits |
|------|----------|----------------|
| Free | 0% | 1 drop/month |
| Pro | 20% | Unlimited |
| Studio | 40% | Unlimited |

### Example Calculations

**Free Tier, 100 NFT Drop:**
- Base fee: $20
- Discount: 0%
- **Final fee: $20**

**Pro Tier, 100 NFT Drop:**
- Base fee: $20
- Discount: 20% ($4)
- **Final fee: $16**

**Studio Tier, 500 NFT Drop:**
- Base fee: $25
- Discount: 40% ($10)
- **Final fee: $15**

## Payment Flow

### 1. Fee Calculation

```typescript
import { calculateDropCreationFee } from '@/lib/nft/fee-calculator';

const fee = calculateDropCreationFee(100, 'pro'); // 100 NFTs, Pro tier
// Returns: { creationFee: 16, breakdown: {...}, ... }
```

### 2. Payment Intent Creation

```typescript
// Client-side: Create payment intent
const response = await fetch('/api/drops/creation-fee', {
  method: 'POST',
  body: JSON.stringify({
    supply: 100,
    subscriptionTier: 'pro',
  }),
});

const { clientSecret, paymentIntentId } = await response.json();
```

### 3. Payment Processing

```typescript
// Client-side: Process payment with Stripe Elements
const stripe = await loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY);
await stripe.confirmCardPayment(clientSecret, {
  payment_method: {
    card: cardElement,
  },
});
```

### 4. Payment Verification

```typescript
// Server-side: Check payment status before drop creation
const hasPaid = await hasPaidCreationFee(dropId);
if (!hasPaid) {
  throw new Error('Creation fee must be paid before drop creation');
}
```

## Drop Creation Flow with Fees

1. **User initiates drop creation**
   - Calculate fee based on supply and tier
   - Show fee amount to user

2. **User pays creation fee**
   - Create Stripe payment intent
   - Process payment
   - Record payment via webhook

3. **Verify payment status**
   - Check `creation_fee_paid` flag
   - Proceed only if paid

4. **Create drop**
   - Upload assets
   - Create candy machine
   - Record drop in database

5. **Activate drop**
   - Set `is_active = true`
   - Drop is now live

## Configuration & Flexibility

### Adjusting Pricing

Edit `PRICING_TIERS` in `lib/nft/fee-calculator.ts`:

```typescript
export const PRICING_TIERS: PricingTier[] = [
  {
    minSupply: 1,
    maxSupply: 50,
    baseFee: 15, // Adjust this value
    description: 'Small drops (1-50 NFTs)',
  },
  // ... more tiers
];
```

### Adjusting Discounts

Edit `SUBSCRIPTION_DROP_BENEFITS` in `lib/nft/fee-calculator.ts`:

```typescript
export const SUBSCRIPTION_DROP_BENEFITS = {
  pro: {
    dropsPerMonth: 'unlimited',
    discountPercentage: 20, // Adjust discount
    description: 'Unlimited drops, 20% off',
  },
  // ... more tiers
};
```

### Custom Discounts (Promotions)

```typescript
const fee = calculateDropCreationFee(100, 'free', {
  customDiscount: 50, // 50% off promotion
});
```

## Error Handling

The system includes robust error handling:

- **Payment failures**: Webhook handler tracks failed payments
- **Payment verification**: Prevents drop creation without payment
- **Transaction records**: Full audit trail for troubleshooting
- **Idempotency**: Payment intents can be retried safely

## Testing

### Test Scenarios

1. **Free tier user creates drop**
   - Verify full fee is charged
   - Verify monthly limit enforcement

2. **Pro tier user creates drop**
   - Verify 20% discount applied
   - Verify unlimited drops allowed

3. **Payment flow**
   - Test successful payment
   - Test payment failure
   - Test webhook processing

4. **Drop creation**
   - Test with paid fee (success)
   - Test without paid fee (failure)

## Future Enhancements

Potential additions:

1. **SOL Payment Option**: Accept SOL directly for creation fees
2. **Promo Codes**: Dynamic discount code system
3. **Volume Discounts**: Automatic discounts for multiple drops
4. **Credit System**: Allow users to pre-purchase credits
5. **Enterprise Pricing**: Custom pricing for high-volume creators

## API Reference

### POST `/api/drops/creation-fee`

Create payment intent for drop creation fee.

**Request:**
```json
{
  "supply": 100,
  "subscriptionTier": "pro",
  "currency": "USD"
}
```

**Response:**
```json
{
  "clientSecret": "pi_xxx_secret_xxx",
  "paymentIntentId": "pi_xxx",
  "amount": 16.00,
  "currency": "USD",
  "breakdown": {
    "baseFee": 20,
    "tierDiscount": 4,
    "finalFee": 16
  },
  "subscriptionTier": "pro"
}
```

## Security Considerations

1. **CSRF Protection**: All payment endpoints validate CSRF tokens
2. **User Verification**: Payment intents linked to authenticated users
3. **Webhook Signing**: Stripe webhook signature verification
4. **Admin Operations**: Service role used for sensitive operations
5. **Audit Trail**: Full transaction history for accountability

## Conclusion

This robust monetization system provides:

✅ **Flexible Pricing**: Easy to adjust tiers and discounts  
✅ **Subscription Integration**: Automatic discounts for premium users  
✅ **Payment Tracking**: Complete audit trail  
✅ **Error Resilience**: Robust error handling  
✅ **Future-Proof**: Extensible architecture  
✅ **Simple for Users**: Clear pricing, easy payment flow  

The system is production-ready and designed to scale with the platform's growth.

