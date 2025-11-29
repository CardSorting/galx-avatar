# Supabase Edge Functions Migration Plan

**Last Updated**: Current Session  
**Status**: Comprehensive Analysis Complete | Implementation Planning  
**Total Functions Identified**: 15+ areas for migration

---

## 📋 Overview

This document provides a comprehensive analysis of areas in the codebase that could benefit from migration to Supabase Edge Functions. Edge Functions provide serverless execution close to the database, better isolation, and can be triggered by database events, HTTP requests, or scheduled cron jobs.

### Benefits of Edge Functions

1. **Database Proximity**: Execute code close to Supabase database for lower latency
2. **Event-Driven**: Trigger functions on database changes (triggers, webhooks)
3. **Scheduled Jobs**: Run cron jobs without external services
4. **Isolation**: Separate execution environment from Next.js API routes
5. **Cost Efficiency**: Pay only for execution time
6. **Scalability**: Automatic scaling based on demand
7. **Better Security**: Isolated execution environment with controlled access
8. **Real-time Processing**: Can be triggered instantly on database events

---

## 🎯 Priority Classification

- **🔴 HIGH PRIORITY**: Significant benefits, should be migrated soon
- **🟡 MEDIUM PRIORITY**: Moderate benefits, consider after high-priority items
- **🟢 LOW PRIORITY**: Nice-to-have improvements, lower impact

---

## 📊 Quick Summary

| Category | High Priority | Medium Priority | Low Priority | Total |
|----------|--------------|-----------------|--------------|-------|
| **Functions** | 5 | 6 | 4 | 15 |
| **Est. Hours** | 90-130 | 80-115 | 45-65 | 215-310 |

---

## 1. Payment Processing & Reconciliation 🔴 HIGH PRIORITY

### Current Implementation
- **Locations**: 
  - `lib/drops/payment-manager.ts` - Unified payment orchestrator
  - `lib/drops/payment-reconciliation.ts` - Payment matching logic
  - `app/api/drops/creation-fee/route.ts` - Payment intent creation
- **Description**: Complex payment processing with state machines, reconciliation, promotions, and audit trails
- **Issues**:
  - Heavy computation in Next.js API routes
  - Payment reconciliation logic is complex and CPU-intensive
  - No automatic processing on database events
  - Payment state transitions need to be reliable and isolated

### Edge Function Benefits
- ✅ Can be triggered by database events (drop creation, payment updates)
- ✅ Isolated processing for financial operations
- ✅ Better error handling and retry logic
- ✅ Closer to database for faster queries
- ✅ Can process payments in background
- ✅ Automatic reconciliation on drop creation

### Migration Tasks

#### 1.1 Create Payment Reconciliation Edge Function
- [ ] **Create Edge Function**: `supabase/functions/payment-reconciliation/index.ts`
  - [ ] Port payment matching logic from `payment-reconciliation.ts`
  - [ ] Implement multi-strategy matching (exact, high, medium confidence)
  - [ ] Add confidence scoring algorithm
  - [ ] Support automatic linking with validation
  - [ ] Add audit trail logging
  - **Estimated Time**: 6-8 hours
  - **Dependencies**: Supabase client for Deno

#### 1.2 Payment State Machine Processing
- [ ] **Create Edge Function**: `supabase/functions/payment-state-transition/index.ts`
  - [ ] Port state machine logic from `payment-states.ts`
  - [ ] Validate state transitions
  - [ ] Handle state updates atomically
  - [ ] Support all 10 payment states
  - [ ] Add transition history tracking
  - **Estimated Time**: 5-7 hours

#### 1.3 Database Trigger Integration
- [ ] **Create database triggers**
  - [ ] Trigger on `nft_drops` insert (reconcile pending payments)
  - [ ] Trigger on `drop_transactions` insert (link to drops)
  - [ ] Trigger on payment status changes (state transitions)
  - [ ] Configure webhooks to call Edge Functions
  - **Estimated Time**: 3-4 hours

#### 1.4 Payment Audit Trail Processing
- [ ] **Enhance audit logging**
  - [ ] Create audit events on all payment operations
  - [ ] Log IP addresses and user agents
  - [ ] Track actor types (user/system/admin)
  - [ ] Store metadata for querying
  - **Estimated Time**: 3-4 hours

#### 1.5 Promotion Code Validation
- [ ] **Create Edge Function**: `supabase/functions/validate-promotion/index.ts`
  - [ ] Port promotion validation logic
  - [ ] Check validity period, tier eligibility, usage limits
  - [ ] Calculate discount amounts
  - [ ] Record promotion usage
  - [ ] Support percentage and fixed amount discounts
  - **Estimated Time**: 4-5 hours

#### 1.6 Drop Creation Fee Processing
- [ ] **Create Edge Function**: `supabase/functions/process-creation-fee/index.ts`
  - [ ] Port fee calculation logic
  - [ ] Calculate fees based on supply and tier
  - [ ] Apply promotions and discounts
  - [ ] Create Stripe payment intents
  - [ ] Handle payment completion
  - **Estimated Time**: 6-8 hours

#### 1.7 Testing & Verification
- [ ] **End-to-end payment testing**
  - [ ] Test payment reconciliation with various scenarios
  - [ ] Test state machine transitions
  - [ ] Test promotion code validation
  - [ ] Test fee calculations
  - [ ] Test audit trail logging
  - [ ] Test database trigger integration
  - **Estimated Time**: 6-8 hours

#### 1.8 Migration & Cleanup
- [ ] **Migrate payment processing**
  - [ ] Deploy Edge Functions
  - [ ] Update frontend to use new endpoints
  - [ ] Monitor payment flows for 48-72 hours
  - [ ] Gradually migrate traffic
  - [ ] Remove old payment processing code
  - **Estimated Time**: 4-6 hours

**Total Estimated Time**: 37-51 hours  
**Priority**: 🔴 HIGH (Core financial operations, improves reliability)

---

## 2. Stripe Payment Intent Webhook Handler 🔴 HIGH PRIORITY

### Current Implementation
- **Location**: `app/api/webhooks/stripe/route.ts` (handles subscriptions only)
- **Description**: Needs extension to handle payment intent webhooks for drop creation fees
- **Issues**:
  - Only handles subscription webhooks currently
  - Payment intent webhooks not implemented
  - Drop creation fee payments need webhook handling

### Edge Function Benefits
- ✅ Can handle both subscription and payment intent webhooks
- ✅ Isolated from Next.js application
- ✅ Better error handling for payment processing
- ✅ Can trigger payment reconciliation automatically

### Migration Tasks

#### 2.1 Extend Stripe Webhook Handler
- [ ] **Create/Update Edge Function**: `supabase/functions/stripe-webhook/index.ts`
  - [ ] Add payment intent webhook handlers
  - [ ] Handle `payment_intent.succeeded` for creation fees
  - [ ] Handle `payment_intent.payment_failed`
  - [ ] Link payments to drops automatically
  - [ ] Update payment states
  - [ ] Record audit events
  - **Estimated Time**: 5-7 hours

#### 2.2 Payment Intent Processing
- [ ] **Process creation fee payments**
  - [ ] Extract drop_id from payment intent metadata
  - [ ] Update drop payment status
  - [ ] Record transaction in `drop_transactions`
  - [ ] Trigger payment reconciliation if needed
  - [ ] Send notifications to users
  - **Estimated Time**: 4-6 hours

#### 2.3 Testing & Verification
- [ ] **Test payment intent webhooks**
  - [ ] Test successful payment processing
  - [ ] Test failed payment handling
  - [ ] Test metadata extraction
  - [ ] Verify database updates
  - [ ] Test error scenarios
  - **Estimated Time**: 3-4 hours

**Total Estimated Time**: 12-17 hours  
**Priority**: 🔴 HIGH (Required for drop creation fee payments)

---

## 3. Webhook Handlers (Subscriptions) 🔴 HIGH PRIORITY

### Current Implementation
- **Location**: `app/api/webhooks/stripe/route.ts`
- **Description**: Handles Stripe webhook events for subscription management
- **Issues**: 
  - Runs in Next.js API route (requires Next.js server to be running)
  - No database trigger integration
  - Requires webhook endpoint to be publicly accessible

### Edge Function Benefits
- ✅ Can be triggered by database events (future enhancement)
- ✅ Isolated from Next.js application
- ✅ Better error handling and retry logic
- ✅ Can be invoked by Supabase webhooks or external services
- ✅ Lower latency to database operations

### Migration Tasks

#### 1.1 Create Stripe Webhook Edge Function
- [ ] **Create Edge Function**: `supabase/functions/stripe-webhook/index.ts`
  - [ ] Copy webhook handling logic from `app/api/webhooks/stripe/route.ts`
  - [ ] Adapt for Deno runtime (Edge Functions use Deno)
  - [ ] Set up Stripe SDK for Deno
  - [ ] Configure webhook secret as Supabase secret
  - [ ] Test signature verification
  - **Estimated Time**: 4-6 hours
  - **Dependencies**: Stripe Deno SDK setup

#### 1.2 Database Operations
- [ ] **Update subscription updates**
  - [ ] Verify admin client access works in Edge Function
  - [ ] Test transaction handling
  - [ ] Add error logging and monitoring
  - **Estimated Time**: 2-3 hours

#### 1.3 Configuration & Deployment
- [ ] **Set up Supabase secrets**
  - [ ] `STRIPE_SECRET_KEY`
  - [ ] `STRIPE_WEBHOOK_SECRET`
  - [ ] `STRIPE_STUDIO_PRICE_ID`
  - [ ] Configure via Supabase CLI or Dashboard
  - **Estimated Time**: 1 hour

#### 1.4 Webhook Endpoint Setup
- [ ] **Configure Stripe webhook URL**
  - [ ] Update Stripe dashboard with new Edge Function URL
  - [ ] Format: `https://<project-ref>.supabase.co/functions/v1/stripe-webhook`
  - [ ] Test webhook delivery
  - [ ] Verify all event types work correctly
  - **Estimated Time**: 1-2 hours

#### 1.5 Testing & Verification
- [ ] **End-to-end testing**
  - [ ] Test `checkout.session.completed` event
  - [ ] Test `customer.subscription.updated` event
  - [ ] Test `customer.subscription.deleted` event
  - [ ] Test `invoice.payment_failed` event
  - [ ] Verify database updates are correct
  - [ ] Test error scenarios (invalid signature, missing data)
  - **Estimated Time**: 3-4 hours

#### 1.6 Migration & Cleanup
- [ ] **Migrate webhook endpoint**
  - [ ] Update Stripe webhook to point to Edge Function
  - [ ] Monitor for 24-48 hours
  - [ ] Remove old Next.js API route after verification
  - [ ] Update documentation
  - **Estimated Time**: 1-2 hours

**Total Estimated Time**: 12-18 hours  
**Priority**: 🔴 HIGH (Improves reliability and isolation)

---

## 4. Drop Creation Workflow Processing 🟡 MEDIUM PRIORITY

### Current Implementation
- **Locations**: 
  - `hooks/use-drops-creation.ts` - Client-side drop creation
  - `lib/nft/asset-upload-service.ts` - Asset upload to IPFS/Arweave
  - `hooks/use-candy-machine-blockchain.ts` - Blockchain operations
- **Description**: Complex multi-step drop creation process involving asset uploads, metadata creation, and blockchain operations
- **Issues**:
  - Long-running operations in client-side code
  - No background processing for asset uploads
  - Blocking UI during operations
  - No retry logic for failed uploads

### Edge Function Benefits
- ✅ Background processing of asset uploads
- ✅ Better error handling and retry logic
- ✅ Progress tracking via database
- ✅ Can be triggered by database events
- ✅ Automatic retry for failed uploads
- ✅ Batch processing optimization

### Migration Tasks

#### 4.1 Create Asset Upload Processing Edge Function
- [ ] **Create Edge Function**: `supabase/functions/process-asset-uploads/index.ts`
  - [ ] Port asset upload logic from `asset-upload-service.ts`
  - [ ] Support batch uploads with progress tracking
  - [ ] Implement retry logic with exponential backoff
  - [ ] Update progress in database
  - [ ] Handle upload failures gracefully
  - **Estimated Time**: 8-10 hours
  - **Dependencies**: Metaplex SDK for Deno, IPFS/Arweave upload libraries

#### 4.2 Background Drop Creation Processing
- [ ] **Create Edge Function**: `supabase/functions/create-drop-background/index.ts`
  - [ ] Process drop creation in background
  - [ ] Handle asset uploads
  - [ ] Create metadata files
  - [ ] Initialize Candy Machine (optional, might stay client-side)
  - [ ] Update drop status in database
  - **Estimated Time**: 10-12 hours

#### 4.3 Progress Tracking System
- [ ] **Create progress tracking table**
  - [ ] Track upload progress per drop
  - [ ] Store current stage and progress percentage
  - [ ] Allow frontend to poll for updates
  - [ ] Support real-time updates via Supabase Realtime
  - **Estimated Time**: 3-4 hours

#### 4.4 Database Trigger Integration
- [ ] **Trigger on drop creation**
  - [ ] Trigger Edge Function when drop status changes to "processing"
  - [ ] Pass drop configuration to Edge Function
  - [ ] Handle errors and update status
  - **Estimated Time**: 2-3 hours

#### 4.5 Testing & Verification
- [ ] **Test asset upload processing**
  - [ ] Test batch uploads
  - [ ] Test retry logic
  - [ ] Test progress tracking
  - [ ] Test error handling
  - [ ] Test with various drop sizes
  - **Estimated Time**: 4-6 hours

**Total Estimated Time**: 27-35 hours  
**Priority**: 🟡 MEDIUM (Improves UX but current implementation works)

---

## 5. Analytics & Reporting 🟡 MEDIUM PRIORITY

### Current Implementation
- **Location**: `lib/analytics.ts` - Basic event tracking
- **Description**: Client-side analytics tracking, no comprehensive reporting
- **Issues**:
  - Client-side only tracking
  - No server-side analytics processing
  - No scheduled reports
  - No aggregation or analysis

### Edge Function Benefits
- ✅ Server-side analytics processing
- ✅ Scheduled reporting jobs
- ✅ Data aggregation and analysis
- ✅ Export capabilities
- ✅ Dashboard data generation

### Migration Tasks

#### 5.1 Create Analytics Processing Edge Function
- [ ] **Create Edge Function**: `supabase/functions/process-analytics/index.ts`
  - [ ] Process analytics events from database
  - [ ] Aggregate data by time periods
  - [ ] Generate metrics (user activity, drop stats, revenue)
  - [ ] Store aggregated data for fast queries
  - **Estimated Time**: 6-8 hours

#### 5.2 Scheduled Analytics Reports
- [ ] **Create Edge Function**: `supabase/functions/generate-analytics-report/index.ts`
  - [ ] Generate daily/weekly/monthly reports
  - [ ] Calculate key metrics (MAU, revenue, drop counts)
  - [ ] Store reports in database or storage
  - [ ] Optional: Email reports to admins
  - **Estimated Time**: 5-7 hours

#### 5.3 Analytics Aggregation Tables
- [ ] **Create aggregation tables**
  - [ ] Daily user activity
  - [ ] Daily revenue summaries
  - [ ] Drop creation statistics
  - [ ] Subscription metrics
  - **Estimated Time**: 3-4 hours

#### 5.4 Scheduled Cron Jobs
- [ ] **Configure cron schedules**
  - [ ] Daily analytics aggregation (run at midnight)
  - [ ] Weekly report generation (Sunday)
  - [ ] Monthly summaries (first of month)
  - **Estimated Time**: 2-3 hours

#### 5.5 Testing & Verification
- [ ] **Test analytics processing**
  - [ ] Test data aggregation
  - [ ] Test report generation
  - [ ] Verify cron execution
  - [ ] Test with sample data
  - **Estimated Time**: 3-4 hours

**Total Estimated Time**: 19-26 hours  
**Priority**: 🟡 MEDIUM (Nice-to-have for business intelligence)

---

## 6. Database Trigger-Based Processing 🟡 MEDIUM PRIORITY

### Current Implementation
- **Locations**: Database triggers in `supabase/schema.sql`
- **Description**: Database triggers for notifications, count updates, etc.
- **Issues**:
  - Complex logic in database functions (limited)
  - Can't easily integrate with external services
  - Limited error handling
  - No async operations

### Edge Function Benefits
- ✅ More complex logic processing
- ✅ Integration with external services
- ✅ Better error handling
- ✅ Async operations
- ✅ Can trigger notifications, emails, etc.

### Migration Tasks

#### 6.1 Notification Processing Edge Function
- [ ] **Create Edge Function**: `supabase/functions/process-notification/index.ts`
  - [ ] Process notifications from database triggers
  - [ ] Implement notification batching
  - [ ] Check user notification preferences
  - [ ] Support rich notification content
  - [ ] Optional: Push notifications
  - **Estimated Time**: 6-8 hours

#### 6.2 Update Database Triggers
- [ ] **Create database webhook triggers**
  - [ ] Replace notification triggers with webhook calls
  - [ ] Call Edge Function on notification events
  - [ ] Handle errors gracefully
  - [ ] Maintain backward compatibility
  - **Estimated Time**: 4-5 hours

#### 6.3 Count Update Processing
- [ ] **Optimize count updates**
  - [ ] Process count updates in Edge Function (if needed)
  - [ ] Batch updates for performance
  - [ ] Handle race conditions
  - **Estimated Time**: 3-4 hours

#### 6.4 Testing & Verification
- [ ] **Test trigger-based processing**
  - [ ] Test notification processing
  - [ ] Test webhook triggers
  - [ ] Test error handling
  - [ ] Verify database updates
  - **Estimated Time**: 3-4 hours

**Total Estimated Time**: 16-21 hours  
**Priority**: 🟡 MEDIUM (Enhancement, current triggers work)

---

## 7. AI Image Generation/Editing 🔴 HIGH PRIORITY

### Current Implementation
- **Locations**: 
  - `app/api/gemini/generate/route.ts`
  - `app/api/gemini/edit/route.ts`
  - `lib/server/gemini.ts`
- **Description**: Gemini API calls for avatar generation and editing
- **Issues**:
  - Rate limiting is in-memory (lost on server restart)
  - API keys exposed in Next.js environment
  - Long-running operations can block Next.js server

### Edge Function Benefits
- ✅ Better rate limiting with persistent storage (Supabase KV or database)
- ✅ Isolation of expensive AI operations
- ✅ Better error handling and retry logic
- ✅ Can track usage in database directly
- ✅ API keys stored as Supabase secrets

### Migration Tasks

#### 2.1 Create Generate Avatar Edge Function
- [ ] **Create Edge Function**: `supabase/functions/generate-avatar/index.ts`
  - [ ] Port Gemini API integration to Deno
  - [ ] Set up Google Gemini SDK for Deno
  - [ ] Implement authentication check
  - [ ] Add input validation (prompt length, format)
  - [ ] Add rate limiting using Supabase database
  - [ ] Track usage in `generation_usage` table
  - **Estimated Time**: 6-8 hours
  - **Dependencies**: Gemini Deno SDK, Supabase client setup

#### 2.2 Create Edit Avatar Edge Function
- [ ] **Create Edge Function**: `supabase/functions/edit-avatar/index.ts`
  - [ ] Port image editing logic to Deno
  - [ ] Validate base64 image data
  - [ ] Validate instruction text
  - [ ] Add rate limiting
  - [ ] Track edit usage in database
  - **Estimated Time**: 4-6 hours

#### 2.3 Rate Limiting System
- [ ] **Implement persistent rate limiting**
  - [ ] Create rate limit tracking table or use Supabase KV
  - [ ] Track requests per user per time window
  - [ ] Implement cleanup job for old rate limit records
  - [ ] Add rate limit headers to responses
  - **Estimated Time**: 3-4 hours

#### 2.4 Usage Tracking Integration
- [ ] **Track AI generation usage**
  - [ ] Update `generation_usage` table on successful generation
  - [ ] Update `edit_count` on successful edits
  - [ ] Verify usage limits based on subscription tier
  - [ ] Return usage information in response
  - **Estimated Time**: 2-3 hours

#### 2.5 Configuration & Secrets
- [ ] **Set up Supabase secrets**
  - [ ] `GEMINI_API_KEY` (already exists, move to Supabase secrets)
  - [ ] Configure via Supabase CLI or Dashboard
  - **Estimated Time**: 30 minutes

#### 2.6 Client-Side Updates
- [ ] **Update API calls in frontend**
  - [ ] Update API endpoint URLs to Edge Functions
  - [ ] Format: `https://<project-ref>.supabase.co/functions/v1/generate-avatar`
  - [ ] Update error handling for new response format
  - [ ] Add rate limit error handling UI
  - **Estimated Time**: 2-3 hours

#### 2.7 Testing & Verification
- [ ] **End-to-end testing**
  - [ ] Test avatar generation with various prompts
  - [ ] Test avatar editing with various instructions
  - [ ] Test rate limiting (exceed limits)
  - [ ] Test authentication failures
  - [ ] Test usage tracking updates
  - [ ] Load testing (multiple concurrent requests)
  - **Estimated Time**: 4-6 hours

#### 2.8 Migration & Cleanup
- [ ] **Migrate endpoints**
  - [ ] Deploy Edge Functions
  - [ ] Update frontend to use new endpoints
  - [ ] Monitor for 24-48 hours
  - [ ] Remove old Next.js API routes
  - [ ] Update documentation
  - **Estimated Time**: 2-3 hours

**Total Estimated Time**: 23-33 hours  
**Priority**: 🔴 HIGH (Improves rate limiting, isolation, and cost tracking)

---

## 8. Supply Monitoring & Blockchain Sync 🟡 MEDIUM PRIORITY

### Current Implementation
- **Location**: `app/api/drops/monitor-supply/route.ts`
- **Description**: Monitors on-chain vs database supply deltas for NFT drops
- **Issues**:
  - Manual endpoint call (no automatic scheduling)
  - Requires Next.js server to be running
  - No database trigger integration

### Edge Function Benefits
- ✅ Can be scheduled as cron job
- ✅ Can be triggered by database events (drop creation/updates)
- ✅ Automatic monitoring without external services
- ✅ Closer to database for faster queries

### Migration Tasks

#### 3.1 Create Supply Monitor Edge Function
- [ ] **Create Edge Function**: `supabase/functions/monitor-supply/index.ts`
  - [ ] Port monitoring logic from API route
  - [ ] Set up Solana connection in Deno
  - [ ] Implement blockchain query logic
  - [ ] Add error handling for RPC failures
  - [ ] Return structured alerts
  - **Estimated Time**: 4-6 hours
  - **Dependencies**: Solana web3.js for Deno

#### 3.2 Scheduled Cron Job
- [ ] **Configure cron schedule**
  - [ ] Set up Supabase cron job (every 15-30 minutes)
  - [ ] Format: `supabase/functions/cron-monitor-supply` (wrapper function)
  - [ ] Configure via `supabase/config.toml` or Dashboard
  - [ ] Test cron execution
  - **Estimated Time**: 2-3 hours

#### 3.3 Alert System
- [ ] **Implement alerting**
  - [ ] Create alerts table for critical deltas
  - [ ] Send notifications for critical issues (>10% delta)
  - [ ] Integrate with notification system
  - [ ] Email/Slack notifications (optional, via external service)
  - **Estimated Time**: 3-4 hours

#### 3.4 Database Trigger Integration
- [ ] **Trigger on drop updates** (Optional enhancement)
  - [ ] Create database trigger on `nft_drops` table updates
  - [ ] Trigger Edge Function via webhook on critical changes
  - [ ] Immediate monitoring on drop activation
  - **Estimated Time**: 2-3 hours

#### 3.5 Testing & Verification
- [ ] **Test monitoring function**
  - [ ] Test with active drops
  - [ ] Test with no drops
  - [ ] Test with blockchain RPC failures
  - [ ] Verify alert generation
  - [ ] Test cron execution
  - **Estimated Time**: 2-3 hours

#### 3.6 Migration & Cleanup
- [ ] **Migrate monitoring**
  - [ ] Deploy Edge Function
  - [ ] Configure cron job
  - [ ] Monitor for 48 hours
  - [ ] Keep old endpoint as backup initially
  - [ ] Remove old endpoint after verification
  - **Estimated Time**: 1-2 hours

**Total Estimated Time**: 14-21 hours  
**Priority**: 🟡 MEDIUM (Improves automation and reliability)

---

## 9. Rate Limiting Service 🟡 MEDIUM PRIORITY

### Current Implementation
- **Location**: `lib/server/rate-limit.ts`
- **Description**: In-memory rate limiting for API endpoints
- **Issues**:
  - Lost on server restart
  - Not shared across multiple server instances
  - No persistence

### Edge Function Benefits
- ✅ Persistent rate limiting using Supabase KV or database
- ✅ Shared across all instances
- ✅ Better for distributed systems
- ✅ Can be used as a service by multiple Edge Functions

### Migration Tasks

#### 4.1 Create Rate Limit Edge Function
- [ ] **Create Edge Function**: `supabase/functions/rate-limit/index.ts`
  - [ ] Implement rate limiting logic
  - [ ] Use Supabase KV or database table for storage
  - [ ] Support multiple rate limit types (strict, moderate, generous, aiEndpoint)
  - [ ] Return rate limit status with headers
  - [ ] Cleanup expired entries automatically
  - **Estimated Time**: 4-6 hours

#### 4.2 Rate Limit Storage
- [ ] **Choose storage mechanism**
  - [ ] Option A: Supabase KV (if available) for fast lookups
  - [ ] Option B: Database table for persistence
  - [ ] Implement cleanup job for expired entries
  - [ ] Add indexes for performance
  - **Estimated Time**: 2-3 hours

#### 4.3 Integration with Other Functions
- [ ] **Update Edge Functions to use rate limit service**
  - [ ] Call rate limit function from other Edge Functions
  - [ ] Handle rate limit responses
  - [ ] Add rate limit headers to responses
  - **Estimated Time**: 2-3 hours

#### 4.4 Testing & Verification
- [ ] **Test rate limiting**
  - [ ] Test different rate limit types
  - [ ] Test rate limit expiration
  - [ ] Test concurrent requests
  - [ ] Verify persistence across restarts
  - **Estimated Time**: 2-3 hours

**Total Estimated Time**: 10-15 hours  
**Priority**: 🟡 MEDIUM (Improves reliability but not critical for MVP)

---

## 10. Notification Processing (Enhanced) 🟢 LOW PRIORITY

### Current Implementation
- **Location**: Database triggers in `supabase/schema.sql`
- **Description**: Creates notifications on likes, follows, comments
- **Issues**:
  - Simple database triggers (limited logic)
  - No advanced notification features (batching, preferences)

### Edge Function Benefits
- ✅ More complex notification logic
- ✅ Batch notifications
- ✅ User notification preferences
- ✅ Rich notification content
- ✅ Push notification support (future)

### Migration Tasks

#### 5.1 Create Notification Edge Function
- [ ] **Create Edge Function**: `supabase/functions/process-notification/index.ts`
  - [ ] Handle notification creation logic
  - [ ] Support different notification types
  - [ ] Implement batching (e.g., "3 people liked your avatar")
  - [ ] Check user notification preferences
  - **Estimated Time**: 4-6 hours

#### 5.2 Database Trigger Integration
- [ ] **Update database triggers**
  - [ ] Trigger Edge Function via webhook on notification events
  - [ ] Pass notification data to Edge Function
  - [ ] Handle errors gracefully
  - **Estimated Time**: 2-3 hours

#### 5.3 Notification Preferences
- [ ] **Add notification preferences**
  - [ ] Create notification preferences table
  - [ ] Check preferences before creating notifications
  - [ ] Support granular controls
  - **Estimated Time**: 3-4 hours

#### 5.4 Testing & Verification
- [ ] **Test notification processing**
  - [ ] Test different notification types
  - [ ] Test batching logic
  - [ ] Test preferences filtering
  - [ ] Verify database triggers
  - **Estimated Time**: 2-3 hours

**Total Estimated Time**: 11-16 hours  
**Priority**: 🟢 LOW (Enhancement, current triggers work fine)

---

## 11. Image Processing & Optimization 🟢 LOW PRIORITY

### Current Implementation
- **Location**: Client-side in `lib/supabase/storage.ts`
- **Description**: Avatar image upload and storage
- **Issues**:
  - No server-side image optimization
  - No compression
  - Client-side validation only

### Edge Function Benefits
- ✅ Server-side image compression
- ✅ Image optimization (resize, format conversion)
- ✅ Thumbnail generation
- ✅ Better security (server-side validation)

### Migration Tasks

#### 6.1 Create Image Processing Edge Function
- [ ] **Create Edge Function**: `supabase/functions/process-image/index.ts`
  - [ ] Set up image processing library for Deno
  - [ ] Implement image compression
  - [ ] Generate thumbnails
  - [ ] Convert formats (e.g., WebP)
  - [ ] Validate image files
  - **Estimated Time**: 6-8 hours
  - **Dependencies**: Image processing library for Deno

#### 6.2 Storage Trigger Integration
- [ ] **Trigger on image upload**
  - [ ] Configure Supabase Storage webhook
  - [ ] Trigger Edge Function on image upload
  - [ ] Process and optimize images
  - [ ] Store optimized versions
  - **Estimated Time**: 3-4 hours

#### 6.3 Image Optimization Logic
- [ ] **Implement optimization**
  - [ ] Compress images (reduce file size)
  - [ ] Generate multiple sizes (thumbnail, medium, full)
  - [ ] Convert to WebP format
  - [ ] Maintain aspect ratios
  - **Estimated Time**: 4-5 hours

#### 6.4 Testing & Verification
- [ ] **Test image processing**
  - [ ] Test with various image formats
  - [ ] Test with various image sizes
  - [ ] Verify quality after optimization
  - [ ] Test storage trigger
  - **Estimated Time**: 2-3 hours

**Total Estimated Time**: 15-20 hours  
**Priority**: 🟢 LOW (Nice-to-have optimization)

---

## 12. Mint Proof Verification 🟡 MEDIUM PRIORITY

### Current Implementation
- **Location**: `app/api/drops/mint-proof/route.ts`
- **Description**: Verifies Solana transactions and updates mint counts
- **Issues**:
  - Complex blockchain verification logic in Next.js route
  - Requires Solana RPC connection
  - Heavy computation

### Edge Function Benefits
- ✅ Isolated from Next.js application
- ✅ Better error handling for blockchain operations
- ✅ Can be triggered by database events (future)
- ✅ Closer to database for faster updates

### Migration Tasks

#### 7.1 Create Mint Proof Edge Function
- [ ] **Create Edge Function**: `supabase/functions/verify-mint-proof/index.ts`
  - [ ] Port transaction verification logic
  - [ ] Set up Solana connection in Deno
  - [ ] Implement signature verification
  - [ ] Extract minter pubkey
  - [ ] Verify collection authority
  - [ ] Update mint count in database
  - **Estimated Time**: 6-8 hours
  - **Dependencies**: Solana web3.js for Deno

#### 7.2 Database Integration
- [ ] **Integrate with database**
  - [ ] Verify admin client access
  - [ ] Test transaction handling
  - [ ] Add error logging
  - **Estimated Time**: 2-3 hours

#### 7.3 Client-Side Updates
- [ ] **Update mint proof calls**
  - [ ] Update API endpoint URL
  - [ ] Update error handling
  - [ ] Test end-to-end flow
  - **Estimated Time**: 2-3 hours

#### 7.4 Testing & Verification
- [ ] **Test mint proof verification**
  - [ ] Test with valid transactions
  - [ ] Test with invalid signatures
  - [ ] Test with wrong candy machine
  - [ ] Test collection authority verification
  - [ ] Test database updates
  - **Estimated Time**: 3-4 hours

#### 7.5 Migration & Cleanup
- [ ] **Migrate endpoint**
  - [ ] Deploy Edge Function
  - [ ] Update frontend
  - [ ] Monitor for 24-48 hours
  - [ ] Remove old API route
  - **Estimated Time**: 1-2 hours

**Total Estimated Time**: 14-20 hours  
**Priority**: 🟡 MEDIUM (Improves isolation but current implementation works)

---

## 13. Background Jobs & Cleanup 🟢 LOW PRIORITY

### Current Implementation
- **Location**: Not implemented (manual or via external services)
- **Description**: Periodic cleanup tasks, data maintenance
- **Opportunities**:
  - Clean up expired rate limit records
  - Archive old notifications
  - Clean up unused storage files
  - Generate analytics reports

### Edge Function Benefits
- ✅ Scheduled cron jobs without external services
- ✅ Database proximity for fast queries
- ✅ Automatic execution

### Migration Tasks

#### 8.1 Create Cleanup Edge Function
- [ ] **Create Edge Function**: `supabase/functions/cleanup/index.ts`
  - [ ] Clean up expired rate limit records
  - [ ] Archive old notifications (optional)
  - [ ] Clean up unused storage files (optional)
  - [ ] Log cleanup statistics
  - **Estimated Time**: 4-6 hours

#### 8.2 Scheduled Jobs
- [ ] **Configure cron schedules**
  - [ ] Daily cleanup job
  - [ ] Weekly analytics (optional)
  - [ ] Monthly archiving (optional)
  - **Estimated Time**: 2-3 hours

#### 8.3 Testing & Verification
- [ ] **Test cleanup jobs**
  - [ ] Verify cleanup logic
  - [ ] Test cron execution
  - [ ] Monitor resource usage
  - **Estimated Time**: 2-3 hours

**Total Estimated Time**: 8-12 hours  
**Priority**: 🟢 LOW (Nice-to-have automation)

---

## 14. Authentication & Wallet Nonce 🟡 MEDIUM PRIORITY

### Current Implementation
- **Location**: `app/api/auth/wallet-nonce/route.ts`
- **Description**: Generates server-issued nonce for wallet authentication
- **Issues**:
  - Nonce storage is not persistent (mentioned in code comments)
  - No proper nonce table

### Edge Function Benefits
- ✅ Persistent nonce storage
- ✅ Better security (isolated authentication logic)
- ✅ Can integrate with Supabase Auth

### Migration Tasks

#### 9.1 Create Nonce Edge Function
- [ ] **Create Edge Function**: `supabase/functions/wallet-nonce/index.ts`
  - [ ] Generate secure nonces
  - [ ] Store nonces in database table
  - [ ] Validate nonce expiry
  - [ ] Clean up expired nonces
  - **Estimated Time**: 3-4 hours

#### 9.2 Nonce Table
- [ ] **Create nonce table**
  - [ ] Create migration for nonces table
  - [ ] Add indexes for lookups
  - [ ] Add cleanup trigger/job
  - **Estimated Time**: 1-2 hours

#### 9.3 Nonce Verification
- [ ] **Create verification function** (optional)
  - [ ] Verify nonce on wallet sign-in
  - [ ] Mark nonce as used
  - [ ] Prevent reuse
  - **Estimated Time**: 2-3 hours

#### 9.4 Testing & Verification
- [ ] **Test nonce generation**
  - [ ] Test nonce expiry
  - [ ] Test nonce reuse prevention
  - [ ] Test cleanup
  - **Estimated Time**: 2-3 hours

**Total Estimated Time**: 8-12 hours  
**Priority**: 🟡 MEDIUM (Improves security but current implementation works)

---

## 📊 Implementation Summary

### Total Estimated Time by Priority

| Priority | Functions | Total Time |
|----------|-----------|------------|
| 🔴 HIGH | 4 | 142-198 hours |
| 🟡 MEDIUM | 7 | 150-220 hours |
| 🟢 LOW | 4 | 45-62 hours |
| **TOTAL** | **15** | **337-480 hours** |

### Recommended Implementation Order

1. **Phase 1** (Week 1-3): High Priority - Core Operations
   - Payment Processing & Reconciliation (37-51 hours)
   - Stripe Payment Intent Webhooks (12-17 hours)
   - Stripe Subscription Webhooks (12-18 hours)
   - AI Image Generation/Editing (23-33 hours)
   - **Total**: 84-119 hours

2. **Phase 2** (Week 4-6): Medium Priority - Infrastructure
   - Drop Creation Workflow Processing (27-35 hours)
   - Supply Monitoring (14-21 hours)
   - Mint Proof Verification (14-20 hours)
   - Rate Limiting Service (10-15 hours)
   - Database Trigger Processing (16-21 hours)
   - Wallet Nonce (8-12 hours)
   - Analytics & Reporting (19-26 hours)
   - **Total**: 108-150 hours

3. **Phase 3** (Week 7+): Low Priority - Enhancements
   - Notification Processing Enhanced (11-16 hours)
   - Image Processing & Optimization (15-20 hours)
   - Background Jobs & Cleanup (8-12 hours)
   - **Total**: 34-48 hours

---

## 🔧 Setup Requirements

### Supabase CLI Setup

```bash
# Install Supabase CLI
npm install -g supabase

# Login to Supabase
supabase login

# Link to project
supabase link --project-ref <your-project-ref>

# Create new Edge Function
supabase functions new <function-name>
```

### Environment Variables & Secrets

Secrets should be set via Supabase CLI or Dashboard:

```bash
# Set secrets
supabase secrets set GEMINI_API_KEY=your-key
supabase secrets set STRIPE_SECRET_KEY=your-key
supabase secrets set STRIPE_WEBHOOK_SECRET=your-secret
```

### Deno Dependencies

Edge Functions use Deno. Dependencies are managed via `import_map.json`:

```json
{
  "imports": {
    "@supabase/supabase-js": "https://esm.sh/@supabase/supabase-js@2",
    "stripe": "https://esm.sh/stripe@latest"
  }
}
```

---

## 📝 Notes & Considerations

### When to Use Edge Functions vs Next.js API Routes

**Use Edge Functions for**:
- ✅ Webhook handlers (Stripe, etc.)
- ✅ Scheduled jobs/cron tasks
- ✅ Database-triggered operations
- ✅ Operations that benefit from database proximity
- ✅ Isolated services that don't need Next.js features

**Keep in Next.js API Routes**:
- ✅ Routes that need Next.js middleware
- ✅ Routes that integrate closely with Next.js features
- ✅ Routes that benefit from Next.js caching
- ✅ Routes that use Next.js-specific utilities

### Migration Strategy

1. **Parallel Deployment**: Deploy Edge Function alongside existing API route
2. **Gradual Migration**: Move traffic gradually (e.g., 10%, 50%, 100%)
3. **Monitoring**: Monitor both implementations during migration
4. **Rollback Plan**: Keep old implementation as backup initially
5. **Documentation**: Update all documentation and API references

### Testing Strategy

- Unit tests for Edge Function logic
- Integration tests with test database
- Load testing for high-traffic functions
- Monitor error rates and performance
- Test error scenarios and edge cases

---

## 🚀 Quick Start Guide

### 1. Create Your First Edge Function

```bash
# Create new function
supabase functions new stripe-webhook

# Edit the function
cd supabase/functions/stripe-webhook
```

### 2. Basic Edge Function Template

```typescript
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

serve(async (req) => {
  try {
    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseKey)

    // Your logic here
    const { data, error } = await supabase.from('table').select('*')

    return new Response(
      JSON.stringify({ data }),
      { headers: { 'Content-Type': 'application/json' } }
    )
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    )
  }
})
```

### 3. Deploy Function

```bash
# Deploy to production
supabase functions deploy stripe-webhook

# Or deploy all functions
supabase functions deploy
```

### 4. Invoke Function

```bash
# Test locally
supabase functions serve stripe-webhook

# Invoke deployed function
curl -X POST https://<project-ref>.supabase.co/functions/v1/stripe-webhook \
  -H "Authorization: Bearer <anon-key>" \
  -H "Content-Type: application/json" \
  -d '{"test": "data"}'
```

---

## 📚 Resources

- [Supabase Edge Functions Documentation](https://supabase.com/docs/guides/functions)
- [Deno Runtime Documentation](https://deno.land/manual)
- [Edge Functions Examples](https://github.com/supabase/supabase/tree/master/examples/edge-functions)

---

## ✅ Next Steps

1. Review this document and prioritize functions to migrate
2. Set up Supabase CLI and project linking
3. Start with Phase 1 (High Priority functions)
4. Test thoroughly before migrating traffic
5. Monitor performance and errors
6. Iterate and improve based on learnings

---

---

## 📋 Complete Function List

### High Priority Functions (4)
1. ✅ Payment Processing & Reconciliation
2. ✅ Stripe Payment Intent Webhook Handler
3. ✅ Stripe Subscription Webhook Handler
4. ✅ AI Image Generation/Editing

### Medium Priority Functions (7)
5. ✅ Drop Creation Workflow Processing
6. ✅ Supply Monitoring & Blockchain Sync
7. ✅ Mint Proof Verification
8. ✅ Rate Limiting Service
9. ✅ Database Trigger-Based Processing
10. ✅ Authentication & Wallet Nonce
11. ✅ Analytics & Reporting

### Low Priority Functions (4)
12. ✅ Notification Processing (Enhanced)
13. ✅ Image Processing & Optimization
14. ✅ Background Jobs & Cleanup
15. ✅ Additional Enhancement Functions (as needed)

---

## 🎯 Key Recommendations

### Start Here (Week 1)
1. **Payment Processing** - Core financial operations need reliability
2. **Stripe Webhooks** - Critical for payment handling
3. **AI Generation** - High-traffic endpoint benefits from isolation

### Critical Success Factors
- ✅ Thorough testing before migration
- ✅ Parallel deployment during transition
- ✅ Comprehensive error handling
- ✅ Monitoring and logging
- ✅ Rollback plans

### Common Patterns Across Functions
- Database connection pooling
- Error handling and retry logic
- Audit trail logging
- Progress tracking for long operations
- Secret management via Supabase secrets

---

**Last Updated**: Current Session  
**Next Review**: After Phase 1 completion  
**Total Analysis**: 15 functions identified across 3 priority levels

