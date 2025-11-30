# Stripe Webhook Setup Guide

**Last Updated**: November 2024  
**Service**: Avatar Forge  
**Environment**: Production (Cloud Run)

---

## Overview

Stripe webhooks allow your application to receive real-time notifications about events that happen in your Stripe account. This guide explains how to set up and configure Stripe webhooks for the Avatar Forge application.

---

## Table of Contents

1. [What Are Webhooks?](#what-are-webhooks)
2. [Webhook Endpoint Configuration](#webhook-endpoint-configuration)
3. [Required Events](#required-events)
4. [Setting Up the Webhook](#setting-up-the-webhook)
5. [Testing Webhooks](#testing-webhooks)
6. [Security & Best Practices](#security--best-practices)
7. [Troubleshooting](#troubleshooting)
8. [Monitoring & Logs](#monitoring--logs)

---

## What Are Webhooks?

Webhooks are HTTP callbacks that Stripe sends to your application when specific events occur. Instead of polling Stripe's API, your application receives instant notifications about:

- Successful payments
- Subscription changes
- Payment failures
- Customer updates
- And more...

### How It Works

```
1. Event occurs in Stripe (e.g., subscription created)
   ↓
2. Stripe sends HTTP POST to your webhook endpoint
   ↓
3. Your application verifies the signature
   ↓
4. Your application processes the event
   ↓
5. Your application returns 200 OK to Stripe
```

---

## Webhook Endpoint Configuration

### Production Endpoint

**URL**: `https://dreambeesart.com/api/webhooks/stripe`

**Alternative URL** (Cloud Run direct): `https://avatar-forge-ko73eq7jya-uc.a.run.app/api/webhooks/stripe`

### Development Endpoint

For local development, use Stripe CLI to forward webhooks:

```bash
stripe listen --forward-to localhost:3000/api/webhooks/stripe
```

---

## Required Events

Your webhook endpoint handles the following Stripe events:

### 1. `checkout.session.completed`

**When**: A customer successfully completes a checkout session.

**What It Does**:
- Creates or updates the subscription in the database
- Updates user profile with premium status
- Sets subscription tier (Pro or Studio)
- Records billing period dates

**Required**: ✅ Yes

---

### 2. `customer.subscription.updated`

**When**: A subscription is updated (plan change, status change, etc.).

**What It Does**:
- Updates subscription tier if plan changed
- Updates subscription status (active, past_due, canceled)
- Updates billing period dates
- Handles cancellation scheduling

**Required**: ✅ Yes

---

### 3. `customer.subscription.deleted`

**When**: A subscription is canceled or deleted.

**What It Does**:
- Downgrades user to free tier
- Updates subscription status to canceled
- Removes premium status from user profile

**Required**: ✅ Yes

---

### 4. `invoice.payment_failed`

**When**: An invoice payment attempt fails.

**What It Does**:
- Updates subscription status to `past_due`
- Logs the payment failure for monitoring

**Required**: ✅ Yes

---

### 5. `payment_intent.succeeded`

**When**: A payment intent succeeds (used for one-time payments like drop creation fees).

**What It Does**:
- Records drop creation fee payments
- Updates drop payment status

**Required**: ✅ Yes (for drop creation fees)

---

## Setting Up the Webhook

### Step 1: Access Stripe Dashboard

1. Go to [Stripe Dashboard](https://dashboard.stripe.com)
2. Ensure you're in **Live mode** (toggle in top right)
3. Navigate to **Developers → Webhooks**

### Step 2: Add Webhook Endpoint

1. Click **"Add endpoint"** or **"Add webhook endpoint"**
2. Enter the endpoint URL:
   ```
   https://dreambeesart.com/api/webhooks/stripe
   ```
3. Click **"Add endpoint"**

### Step 3: Select Events

Select the following events:

- ✅ `checkout.session.completed`
- ✅ `customer.subscription.updated`
- ✅ `customer.subscription.deleted`
- ✅ `invoice.payment_failed`
- ✅ `payment_intent.succeeded`

**Note**: You can select individual events or use the "Select all events" option. Selecting only required events reduces unnecessary webhook calls.

### Step 4: Save and Get Webhook Secret

1. Click **"Add endpoint"** or **"Save"**
2. After saving, click on the webhook endpoint
3. Find the **"Signing secret"** section
4. Click **"Reveal"** to show the webhook secret
5. Copy the secret (starts with `whsec_...`)

### Step 5: Store Webhook Secret

#### Option A: Update Secret Manager (Recommended)

```bash
# Update the secret in Google Secret Manager
echo -n "whsec_YOUR_WEBHOOK_SECRET" | gcloud secrets versions add STRIPE_WEBHOOK_SECRET --data-file=-
```

#### Option B: Manual Update

1. Go to [Google Cloud Console → Secret Manager](https://console.cloud.google.com/security/secret-manager)
2. Find `STRIPE_WEBHOOK_SECRET`
3. Click **"Add new version"**
4. Paste the webhook secret
5. Click **"Add version"**

### Step 6: Redeploy Service (if needed)

If you updated the secret, the service will automatically pick it up on the next request. No redeployment needed for secret updates.

---

## Testing Webhooks

### Test Mode vs Live Mode

Stripe has separate webhooks for test and live modes:

- **Test Mode**: Use for development and testing
- **Live Mode**: Use for production

You need to configure webhooks in both modes if you test in test mode.

### Using Stripe Dashboard

1. Go to **Developers → Webhooks**
2. Click on your webhook endpoint
3. Click **"Send test webhook"**
4. Select an event type (e.g., `checkout.session.completed`)
5. Click **"Send test webhook"**
6. Check the webhook logs to see if it was received

### Using Stripe CLI (Local Development)

```bash
# Install Stripe CLI
# macOS: brew install stripe/stripe-cli/stripe
# Or download from: https://stripe.com/docs/stripe-cli

# Login to Stripe
stripe login

# Forward webhooks to local server
stripe listen --forward-to localhost:3000/api/webhooks/stripe

# Trigger a test event
stripe trigger checkout.session.completed
```

### Verify Webhook Processing

1. Check Cloud Run logs:
   ```bash
   gcloud run services logs tail avatar-forge --region us-central1
   ```

2. Check webhook events table in Supabase:
   ```sql
   SELECT * FROM webhook_events 
   ORDER BY created_at DESC 
   LIMIT 10;
   ```

3. Verify user subscription was updated:
   ```sql
   SELECT id, tier, status, stripe_subscription_id 
   FROM subscriptions 
   WHERE user_id = 'YOUR_USER_ID';
   ```

---

## Security & Best Practices

### 1. Webhook Signature Verification

Your webhook endpoint automatically verifies webhook signatures using the `STRIPE_WEBHOOK_SECRET`. This ensures:

- The webhook came from Stripe
- The payload wasn't tampered with
- The event is authentic

**Never disable signature verification in production.**

### 2. Idempotency

Your webhook handler implements idempotency by:

- Storing processed events in the `webhook_events` table
- Checking for duplicate events before processing
- Returning 200 OK for already-processed events

This prevents:
- Double-charging
- Duplicate subscription updates
- Race conditions

### 3. HTTPS Only

Always use HTTPS for webhook endpoints. Stripe requires HTTPS for production webhooks.

### 4. Webhook Secret Security

- **Never commit** the webhook secret to version control
- Store it in Google Secret Manager (already configured)
- Use different secrets for test and live modes
- Rotate secrets if compromised

### 5. Error Handling

Your webhook handler:

- Returns 200 OK even for duplicate events (Stripe requirement)
- Logs all errors for monitoring
- Handles race conditions gracefully
- Validates event data before processing

### 6. Timeout Handling

Stripe expects a response within 30 seconds. Your webhook handler is optimized to respond quickly.

---

## Troubleshooting

### Webhook Not Received

**Symptoms**: Events not appearing in logs or database.

**Solutions**:

1. **Verify endpoint URL**:
   ```bash
   curl https://dreambeesart.com/api/webhooks/stripe
   ```
   Should return 405 Method Not Allowed (expected for GET).

2. **Check webhook is active**:
   - Go to Stripe Dashboard → Webhooks
   - Verify endpoint shows as "Enabled"

3. **Check DNS and SSL**:
   - Ensure domain is accessible
   - Verify SSL certificate is valid

4. **Check Cloud Run service**:
   ```bash
   gcloud run services describe avatar-forge --region us-central1
   ```

### Invalid Signature Error

**Symptoms**: Webhook logs show "Invalid signature" errors.

**Solutions**:

1. **Verify webhook secret**:
   ```bash
   gcloud secrets versions access latest --secret=STRIPE_WEBHOOK_SECRET
   ```
   Should match the secret in Stripe Dashboard.

2. **Check secret is for correct mode**:
   - Live mode webhook → Live mode secret
   - Test mode webhook → Test mode secret

3. **Verify secret wasn't rotated**:
   - Check if secret was recently updated
   - Update secret if it doesn't match

### Events Not Processing

**Symptoms**: Webhooks received but subscriptions not updating.

**Solutions**:

1. **Check webhook logs**:
   ```bash
   gcloud logging read "resource.type=cloud_run_revision AND resource.labels.service_name=avatar-forge AND jsonPayload.message=~'Stripe webhook'" --limit=20
   ```

2. **Check database**:
   ```sql
   SELECT * FROM webhook_events 
   WHERE event_type = 'checkout.session.completed' 
   ORDER BY created_at DESC 
   LIMIT 5;
   ```

3. **Verify event data**:
   - Check if `user_id` is in checkout session metadata
   - Verify subscription ID is present
   - Check price IDs match environment variables

### Duplicate Events

**Symptoms**: Same event processed multiple times.

**Solutions**:

1. **Check idempotency**:
   ```sql
   SELECT stripe_event_id, COUNT(*) 
   FROM webhook_events 
   GROUP BY stripe_event_id 
   HAVING COUNT(*) > 1;
   ```

2. **Verify webhook_events table**:
   - Ensure table exists
   - Check for unique constraint on `stripe_event_id`

### Subscription Not Updating

**Symptoms**: Webhook received but subscription tier/status unchanged.

**Solutions**:

1. **Check user_id mapping**:
   - Verify `user_id` is in checkout session metadata
   - Check `stripe_customer_id` matches

2. **Verify price IDs**:
   ```bash
   echo $STRIPE_PRO_PRICE_ID
   echo $STRIPE_STUDIO_PRICE_ID
   ```
   Should match price IDs in Stripe Dashboard.

3. **Check database constraints**:
   - Verify foreign key relationships
   - Check for database errors in logs

---

## Monitoring & Logs

### View Webhook Logs

#### Cloud Run Logs

```bash
# Real-time logs
gcloud run services logs tail avatar-forge --region us-central1

# Filter for webhook events
gcloud logging read "resource.type=cloud_run_revision AND resource.labels.service_name=avatar-forge AND jsonPayload.message=~'Stripe webhook'" --limit=50
```

#### Stripe Dashboard

1. Go to **Developers → Webhooks**
2. Click on your webhook endpoint
3. View **"Recent deliveries"** tab
4. Click on individual events to see:
   - Request payload
   - Response status
   - Response body
   - Retry attempts

### Database Monitoring

```sql
-- Recent webhook events
SELECT 
  stripe_event_id,
  event_type,
  status,
  created_at,
  processed_at
FROM webhook_events
ORDER BY created_at DESC
LIMIT 20;

-- Failed webhooks
SELECT 
  stripe_event_id,
  event_type,
  status,
  created_at
FROM webhook_events
WHERE status = 'failed'
ORDER BY created_at DESC;

-- Events by type
SELECT 
  event_type,
  COUNT(*) as count,
  COUNT(CASE WHEN status = 'processed' THEN 1 END) as processed
FROM webhook_events
GROUP BY event_type;
```

### Alerts

Set up alerts for:

1. **Webhook failures**: Monitor for 4xx/5xx responses
2. **Missing events**: Alert if no webhooks received for X hours
3. **Processing errors**: Alert on database errors during webhook processing

---

## Webhook Event Flow

### Subscription Creation Flow

```
1. User clicks "Upgrade" → Creates checkout session
   ↓
2. User completes payment in Stripe Checkout
   ↓
3. Stripe sends checkout.session.completed webhook
   ↓
4. Webhook handler:
   - Verifies signature
   - Checks idempotency
   - Retrieves subscription details
   - Updates database:
     * subscriptions table (tier, status, dates)
     * profiles table (is_premium, tier)
   ↓
5. Returns 200 OK to Stripe
```

### Subscription Update Flow

```
1. User changes plan or subscription is updated
   ↓
2. Stripe sends customer.subscription.updated webhook
   ↓
3. Webhook handler:
   - Verifies signature
   - Checks idempotency
   - Updates subscription tier/status
   - Updates billing period dates
   ↓
4. Returns 200 OK to Stripe
```

### Subscription Cancellation Flow

```
1. User cancels subscription or subscription ends
   ↓
2. Stripe sends customer.subscription.deleted webhook
   ↓
3. Webhook handler:
   - Verifies signature
   - Checks idempotency
   - Downgrades user to free tier
   - Updates subscription status to canceled
   - Removes premium status
   ↓
4. Returns 200 OK to Stripe
```

---

## Quick Reference

### Webhook Endpoint URLs

- **Production**: `https://dreambeesart.com/api/webhooks/stripe`
- **Cloud Run Direct**: `https://avatar-forge-ko73eq7jya-uc.a.run.app/api/webhooks/stripe`
- **Local Development**: `http://localhost:3000/api/webhooks/stripe` (with Stripe CLI)

### Required Events

- `checkout.session.completed`
- `customer.subscription.updated`
- `customer.subscription.deleted`
- `invoice.payment_failed`
- `payment_intent.succeeded`

### Environment Variables

- `STRIPE_WEBHOOK_SECRET` - Stored in Google Secret Manager
- `STRIPE_SECRET_KEY` - Stored in Google Secret Manager
- `STRIPE_PRO_PRICE_ID` - Stored in Google Secret Manager
- `STRIPE_STUDIO_PRICE_ID` - Stored in Google Secret Manager

### Useful Commands

```bash
# View webhook secret
gcloud secrets versions access latest --secret=STRIPE_WEBHOOK_SECRET

# Update webhook secret
echo -n "whsec_..." | gcloud secrets versions add STRIPE_WEBHOOK_SECRET --data-file=-

# View webhook logs
gcloud logging read "resource.type=cloud_run_revision AND jsonPayload.message=~'Stripe webhook'" --limit=20

# Test webhook endpoint
curl -X POST https://dreambeesart.com/api/webhooks/stripe \
  -H "Content-Type: application/json" \
  -d '{"test": true}'
```

---

## Additional Resources

- [Stripe Webhooks Documentation](https://stripe.com/docs/webhooks)
- [Stripe Webhook Best Practices](https://stripe.com/docs/webhooks/best-practices)
- [Stripe CLI Documentation](https://stripe.com/docs/stripe-cli)
- [Testing Webhooks Locally](https://stripe.com/docs/webhooks/test)

---

**Last Updated**: November 2024  
**Status**: Production Ready  
**Webhook Endpoint**: `https://dreambeesart.com/api/webhooks/stripe`

