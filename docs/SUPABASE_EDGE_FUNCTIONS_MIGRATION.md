# Supabase Edge Functions Migration Plan

**Last Updated**: Current Session  
**Status**: Prioritized by Urgency & QoL Impact  
**Focus**: Quick Wins & Critical Functions

---

## 🎯 Executive Summary

This document prioritizes Edge Function migrations by **urgency** and **Quality of Life impact**. Functions are grouped into logical migration batches to minimize disruption and maximize immediate value.

### Priority Order (By QoL Impact)

1. **🔴 Critical for Operations** - Must migrate first (blocking issues)
2. **🟡 High QoL Impact** - Significant user experience improvements
3. **🟢 Nice-to-Have** - Enhancements that can wait

---

## 📋 Migration Roadmap

### Phase 1: Critical Infrastructure (Week 1-2)
**Focus**: Fix blocking issues and ensure reliability

1. **Stripe Webhook Handler** (All payment types)
2. **Rate Limiting Service** (Prevents abuse, shared across functions)

### Phase 2: User-Facing Improvements (Week 3-4)
**Focus**: Improve user experience and reliability

3. **AI Image Generation/Editing** (Better rate limiting, isolation)
4. **Payment Processing & Reconciliation** (Automatic payment linking)

### Phase 3: Background Operations (Week 5+)
**Focus**: Automation and monitoring

5. **Supply Monitoring** (Automated blockchain sync)
6. **Mint Proof Verification** (Better error handling)

---

## 🔴 Phase 1: Critical Infrastructure

### 1. Stripe Webhook Handler (Unified)

**Why First**: Handles all financial operations - subscriptions AND payment intents for drop fees. This is blocking revenue.

**Current Issues**:
- Only handles subscriptions
- Missing payment intent webhooks for drop creation fees
- Runs in Next.js (requires server to be running)

**Edge Function**: `supabase/functions/stripe-webhook/index.ts`

#### Tasks

- [ ] **Create Edge Function**
  - [ ] Port subscription webhook logic from `app/api/webhooks/stripe/route.ts`
  - [ ] Add payment intent webhook handlers (`payment_intent.succeeded`, `payment_intent.payment_failed`)
  - [ ] Handle drop creation fee payments
  - [ ] Link payments to drops automatically
  - [ ] Update payment states
  - [ ] Record audit events
  - [ ] Adapt for Deno runtime
  - **Time**: 6-8 hours

- [ ] **Configuration**
  - [ ] Set up Supabase secrets (`STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_STUDIO_PRICE_ID`)
  - [ ] Configure webhook URL in Stripe dashboard
  - [ ] Test webhook delivery
  - **Time**: 1-2 hours

- [ ] **Testing**
  - [ ] Test subscription events (checkout, update, cancel, invoice failed)
  - [ ] Test payment intent events (succeeded, failed)
  - [ ] Test error scenarios
  - [ ] Verify database updates
  - **Time**: 3-4 hours

- [ ] **Migration**
  - [ ] Deploy Edge Function
  - [ ] Update Stripe webhook URL
  - [ ] Monitor for 24-48 hours
  - [ ] Remove old Next.js route
  - **Time**: 1-2 hours

**Total**: 11-16 hours | **Priority**: 🔴 CRITICAL

---

### 2. Rate Limiting Service

**Why Second**: Needed by multiple Edge Functions (AI endpoints, etc.). Prevents abuse and enables fair usage.

**Current Issues**:
- In-memory rate limiting (lost on restart)
- Not shared across instances
- No persistence

**Edge Function**: `supabase/functions/rate-limit/index.ts`

#### Tasks

- [ ] **Create Rate Limit Service**
  - [ ] Implement rate limiting logic
  - [ ] Use database table for storage (or Supabase KV if available)
  - [ ] Support rate limit types (strict, moderate, generous, aiEndpoint)
  - [ ] Return rate limit headers
  - [ ] Auto-cleanup expired entries
  - **Time**: 4-6 hours

- [ ] **Storage & Cleanup**
  - [ ] Create rate limit tracking table
  - [ ] Add indexes for fast lookups
  - [ ] Implement cleanup job (can be scheduled)
  - **Time**: 2-3 hours

- [ ] **Integration**
  - [ ] Update other Edge Functions to use rate limit service
  - [ ] Test with concurrent requests
  - [ ] Verify persistence
  - **Time**: 2-3 hours

**Total**: 8-12 hours | **Priority**: 🔴 CRITICAL (Foundation for other functions)

---

## 🟡 Phase 2: User-Facing Improvements

### 3. AI Image Generation/Editing

**Why Third**: High-traffic endpoint, current rate limiting is broken (in-memory). Users hitting rate limits incorrectly.

**Current Issues**:
- In-memory rate limiting (resets on server restart)
- Can't track usage properly
- Blocks Next.js server during long operations

**Edge Functions**:
- `supabase/functions/generate-avatar/index.ts`
- `supabase/functions/edit-avatar/index.ts`

#### Tasks

- [ ] **Generate Avatar Function**
  - [ ] Port Gemini API integration to Deno
  - [ ] Set up Google Gemini SDK for Deno
  - [ ] Add authentication check
  - [ ] Validate prompt input
  - [ ] Use rate limit service (from Phase 1)
  - [ ] Track usage in `generation_usage` table
  - **Time**: 5-7 hours

- [ ] **Edit Avatar Function**
  - [ ] Port image editing logic to Deno
  - [ ] Validate base64 image data
  - [ ] Validate instruction text
  - [ ] Use rate limit service
  - [ ] Track edit usage
  - **Time**: 4-5 hours

- [ ] **Configuration**
  - [ ] Set up `GEMINI_API_KEY` as Supabase secret
  - [ ] Update frontend API endpoint URLs
  - [ ] Add rate limit error handling in UI
  - **Time**: 1-2 hours

- [ ] **Testing**
  - [ ] Test generation and editing
  - [ ] Test rate limiting (exceed limits)
  - [ ] Test usage tracking
  - [ ] Load testing
  - **Time**: 3-4 hours

- [ ] **Migration**
  - [ ] Deploy Edge Functions
  - [ ] Update frontend
  - [ ] Monitor for 24-48 hours
  - [ ] Remove old Next.js routes
  - **Time**: 1-2 hours

**Total**: 14-20 hours | **Priority**: 🟡 HIGH QoL (Better rate limiting, usage tracking)

---

### 4. Payment Processing & Reconciliation

**Why Fourth**: Automatic payment linking improves UX - users don't need to manually link payments to drops.

**Current Issues**:
- Payment reconciliation is CPU-intensive in Next.js
- No automatic linking on drop creation
- Complex state machine logic could benefit from isolation

**Edge Functions**:
- `supabase/functions/payment-reconciliation/index.ts`
- `supabase/functions/process-creation-fee/index.ts`

#### Tasks

- [ ] **Payment Reconciliation**
  - [ ] Port matching logic from `payment-reconciliation.ts`
  - [ ] Implement multi-strategy matching (exact, high, medium confidence)
  - [ ] Add automatic linking on drop creation
  - [ ] Record audit events
  - **Time**: 5-7 hours

- [ ] **Creation Fee Processing**
  - [ ] Port fee calculation from `fee-calculator.ts`
  - [ ] Apply promotions
  - [ ] Create Stripe payment intents
  - [ ] Handle payment completion
  - **Time**: 4-6 hours

- [ ] **Database Trigger Integration**
  - [ ] Create trigger on `nft_drops` insert to reconcile payments
  - [ ] Create trigger on payment status changes
  - [ ] Configure webhooks to call Edge Functions
  - **Time**: 2-3 hours

- [ ] **Testing**
  - [ ] Test payment reconciliation scenarios
  - [ ] Test fee calculations with promotions
  - [ ] Test automatic linking
  - [ ] Test database triggers
  - **Time**: 4-5 hours

- [ ] **Migration**
  - [ ] Deploy Edge Functions
  - [ ] Monitor payment flows for 48-72 hours
  - [ ] Gradually migrate traffic
  - **Time**: 2-3 hours

**Total**: 17-24 hours | **Priority**: 🟡 HIGH QoL (Automatic payment linking)

---

## 🟢 Phase 3: Background Operations

### 5. Supply Monitoring & Blockchain Sync

**Why Fifth**: Automation - currently requires manual checks. Automated monitoring prevents supply discrepancies.

**Current Issues**:
- Manual endpoint call required
- No automatic scheduling
- Can't be triggered by database events

**Edge Function**: `supabase/functions/monitor-supply/index.ts`

#### Tasks

- [ ] **Create Monitoring Function**
  - [ ] Port logic from `app/api/drops/monitor-supply/route.ts`
  - [ ] Set up Solana connection in Deno
  - [ ] Query blockchain for minted counts
  - [ ] Compare with database
  - [ ] Generate alerts for deltas
  - **Time**: 4-6 hours

- [ ] **Scheduled Cron Job**
  - [ ] Configure cron schedule (every 15-30 minutes)
  - [ ] Test cron execution
  - [ ] Set up alerting for critical deltas
  - **Time**: 2-3 hours

- [ ] **Optional: Database Trigger**
  - [ ] Trigger on drop activation for immediate check
  - [ ] Configure webhook to call Edge Function
  - **Time**: 1-2 hours

- [ ] **Testing & Migration**
  - [ ] Test with active drops
  - [ ] Test cron execution
  - [ ] Verify alerts
  - [ ] Deploy and monitor
  - **Time**: 2-3 hours

**Total**: 9-14 hours | **Priority**: 🟢 AUTOMATION (Reduces manual work)

---

### 6. Mint Proof Verification

**Why Sixth**: Better error handling and isolation for blockchain operations.

**Current Issues**:
- Complex blockchain verification in Next.js route
- Heavy computation
- Could benefit from better error handling

**Edge Function**: `supabase/functions/verify-mint-proof/index.ts`

#### Tasks

- [ ] **Create Verification Function**
  - [ ] Port transaction verification logic
  - [ ] Set up Solana connection in Deno
  - [ ] Verify signatures and extract minter pubkey
  - [ ] Verify collection authority
  - [ ] Update mint count in database
  - **Time**: 5-7 hours

- [ ] **Integration & Testing**
  - [ ] Update frontend API calls
  - [ ] Test with valid/invalid transactions
  - [ ] Test error scenarios
  - [ ] Deploy and monitor
  - **Time**: 3-4 hours

**Total**: 8-11 hours | **Priority**: 🟢 ENHANCEMENT (Current implementation works)

---

## 📊 Summary

| Phase | Function | Hours | Priority | QoL Impact |
|-------|----------|-------|----------|------------|
| **1** | Stripe Webhooks (Unified) | 11-16 | 🔴 Critical | Fixes revenue blocking |
| **1** | Rate Limiting Service | 8-12 | 🔴 Critical | Foundation for others |
| **2** | AI Generation/Editing | 14-20 | 🟡 High | Better rate limiting |
| **2** | Payment Reconciliation | 17-24 | 🟡 High | Auto payment linking |
| **3** | Supply Monitoring | 9-14 | 🟢 Automation | Reduces manual work |
| **3** | Mint Proof Verification | 8-11 | 🟢 Enhancement | Better error handling |
| **TOTAL** | | **67-97 hours** | | |

---

## 🚀 Quick Start

### 1. Set Up Supabase CLI

```bash
npm install -g supabase
supabase login
supabase link --project-ref <your-project-ref>
```

### 2. Create Your First Function

```bash
supabase functions new stripe-webhook
```

### 3. Set Secrets

```bash
supabase secrets set STRIPE_SECRET_KEY=sk_...
supabase secrets set STRIPE_WEBHOOK_SECRET=whsec_...
supabase secrets set GEMINI_API_KEY=...
```

### 4. Deploy

```bash
supabase functions deploy stripe-webhook
```

---

## 📝 Implementation Notes

### When to Use Edge Functions

✅ **Use for**:
- Webhook handlers
- Scheduled jobs/cron
- Database-triggered operations
- Operations needing database proximity
- Isolated services

❌ **Keep in Next.js**:
- Routes needing Next.js middleware
- Routes with Next.js-specific features
- Routes benefiting from Next.js caching

### Migration Strategy

1. **Parallel Deployment**: Deploy Edge Function alongside existing route
2. **Gradual Migration**: Move traffic gradually (10% → 50% → 100%)
3. **Monitor Closely**: Watch both implementations during migration
4. **Rollback Ready**: Keep old route as backup for 48-72 hours

### Common Patterns

- **Error Handling**: Always return proper HTTP status codes
- **Logging**: Use Supabase logs for debugging
- **Secrets**: Store sensitive keys in Supabase secrets, not code
- **Authentication**: Validate user auth in each function
- **Rate Limiting**: Use shared rate limit service

---

## ✅ Phase 1 Checklist (Start Here)

- [ ] Set up Supabase CLI and link project
- [ ] Create `stripe-webhook` Edge Function
- [ ] Configure Stripe webhook URL
- [ ] Test all webhook events
- [ ] Create `rate-limit` Edge Function
- [ ] Set up rate limit tracking table
- [ ] Test rate limiting service
- [ ] Deploy both functions
- [ ] Monitor for 48 hours
- [ ] Remove old Next.js routes

**Estimated Time for Phase 1**: 19-28 hours

---

## 📚 Resources

- [Supabase Edge Functions Docs](https://supabase.com/docs/guides/functions)
- [Deno Runtime Docs](https://deno.land/manual)
- [Edge Functions Examples](https://github.com/supabase/supabase/tree/master/examples/edge-functions)

---

**Last Updated**: Current Session  
**Focus**: Most urgent & highest QoL impact first
