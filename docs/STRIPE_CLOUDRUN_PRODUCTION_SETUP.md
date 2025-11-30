# Stripe Production Setup for Cloud Run

**Last Updated**: December 2024  
**Target Environment**: Google Cloud Run  
**Application**: Avatar Forge (Next.js 15)

---

## Table of Contents

1. [Overview](#overview)
2. [Prerequisites](#prerequisites)
3. [Stripe Account Configuration](#stripe-account-configuration)
4. [Environment Variables & Secrets](#environment-variables--secrets)
5. [Webhook Configuration](#webhook-configuration)
6. [Cloud Run Integration](#cloud-run-integration)
7. [Testing & Validation](#testing--validation)
8. [Monitoring & Troubleshooting](#monitoring--troubleshooting)
9. [Security Best Practices](#security-best-practices)
10. [Production Checklist](#production-checklist)

---

## Overview

This document provides a comprehensive guide for setting up Stripe payment processing in production on Google Cloud Run. It covers:

- Stripe account configuration
- Webhook endpoint setup
- Environment variable management via Secret Manager
- Cloud Run service configuration
- Testing procedures
- Monitoring and troubleshooting

### Current Stripe Products

**Pro Plan** ✅
- Product ID: `prod_TVAbXqlaG2JarG`
- Price ID: `price_1SYAGWIA2zQnWbn5EtmdJRPx`
- Pricing: $9.00 USD/month (recurring)
- Features: 200 generations/month, unlimited private avatars, HD exports

**Studio Plan** ✅
- Product ID: `prod_TVAbrNKYaNwnky`
- Price ID: `price_1SYAGXIA2zQnWbn5QXp4xCTq`
- Pricing: $29.00 USD/month (recurring)
- Features: Unlimited generations, API access, priority support

### Stripe Integration Points

1. **Checkout Sessions** (`/api/stripe/create-checkout`)
   - Creates subscription checkout sessions
   - Handles customer creation
   - Manages subscription upgrades

2. **Customer Portal** (`/api/stripe/create-portal`)
   - Allows customers to manage subscriptions
   - Update payment methods
   - Cancel subscriptions

3. **Webhooks** (`/api/webhooks/stripe`)
   - Processes subscription events
   - Handles payment confirmations
   - Manages drop creation fees
   - Implements idempotency

---

## Prerequisites

### Google Cloud Setup

- [ ] Google Cloud Project created
- [ ] Cloud Run API enabled
- [ ] Secret Manager API enabled
- [ ] Service account with Secret Manager access
- [ ] Cloud Run service deployed

### Stripe Account Setup

- [ ] Stripe account activated
- [ ] Business information completed
- [ ] Bank account connected
- [ ] Tax information provided
- [ ] Products and prices created (✅ Already done)

### Local Development Tools

- [ ] `gcloud` CLI installed and authenticated
- [ ] Access to Stripe Dashboard
- [ ] Access to Google Cloud Console

---

## Stripe Account Configuration

### 1. Activate Live Mode

1. Go to [Stripe Dashboard](https://dashboard.stripe.com)
2. Ensure you're in **Live mode** (toggle in top right)
3. Verify business information is complete:
   - Business name
   - Business address
   - Tax ID (if applicable)
   - Bank account details

### 2. Verify API Keys

**Live API Keys** (Production):
- **Publishable Key**: Starts with `pk_live_...`
- **Secret Key**: Starts with `sk_live_...`

**Test API Keys** (Development):
- **Publishable Key**: Starts with `pk_test_...`
- **Secret Key**: Starts with `sk_test_...`

⚠️ **Important**: Never use test keys in production. Always verify you're using live keys in Cloud Run.

### 3. Configure Customer Portal

1. Go to **Stripe Dashboard → Settings → Billing → Customer portal**
2. Configure business information:
   - **Business name**: `DreamBeesArt`
   - **Support email**: `support@dreambeesart.com`
   - **Privacy policy URL**: `https://dreambeesart.com/privacy`
   - **Terms of service URL**: `https://dreambeesart.com/terms`
3. Enable features:
   - ✅ Allow customers to update subscriptions
   - ✅ Allow customers to cancel subscriptions
   - ✅ Allow customers to update payment methods
4. Configure cancellation reasons:
   - Too expensive
   - Not using it
   - Switched to competitor
   - Other
5. Save configuration

### 4. Verify Products & Prices

Confirm products are active in Live mode:

1. Go to **Stripe Dashboard → Products**
2. Verify both products are visible:
   - Pro Plan (`prod_TVAbXqlaG2JarG`)
   - Studio Plan (`prod_TVAbrNKYaNwnky`)
3. Verify price IDs match environment variables:
   - Pro: `price_1SYAGWIA2zQnWbn5EtmdJRPx`
   - Studio: `price_1SYAGXIA2zQnWbn5QXp4xCTq`

---

## Environment Variables & Secrets

### Required Environment Variables

#### Public Variables (Set in Cloud Run Service)

These are safe to expose to the client and should be set as environment variables:

```bash
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY="pk_live_..."
NEXT_PUBLIC_APP_URL="https://your-app.run.app"
```

#### Server-Only Secrets (Use Secret Manager)

These must be stored in Google Secret Manager and referenced in Cloud Run:

```bash
STRIPE_SECRET_KEY="sk_live_..."
STRIPE_WEBHOOK_SECRET="whsec_..."
STRIPE_PRO_PRICE_ID="price_1SYAGWIA2zQnWbn5EtmdJRPx"
STRIPE_STUDIO_PRICE_ID="price_1SYAGXIA2zQnWbn5QXp4xCTq"
```

### Setting Up Secrets in Secret Manager

#### Step 1: Create Secrets

```bash
# Set your project
gcloud config set project YOUR_PROJECT_ID

# Create Stripe secret key
echo -n "sk_live_YOUR_SECRET_KEY" | gcloud secrets create STRIPE_SECRET_KEY --data-file=-

# Create webhook secret (get this after configuring webhook)
echo -n "whsec_YOUR_WEBHOOK_SECRET" | gcloud secrets create STRIPE_WEBHOOK_SECRET --data-file=-

# Create price IDs (these are not sensitive but stored for consistency)
echo -n "price_1SYAGWIA2zQnWbn5EtmdJRPx" | gcloud secrets create STRIPE_PRO_PRICE_ID --data-file=-
echo -n "price_1SYAGXIA2zQnWbn5QXp4xCTq" | gcloud secrets create STRIPE_STUDIO_PRICE_ID --data-file=-
```

#### Step 2: Grant Service Account Access

```bash
# Get your service account email
SERVICE_ACCOUNT="cloud-run-sa@YOUR_PROJECT_ID.iam.gserviceaccount.com"

# Grant access to each secret
gcloud secrets add-iam-policy-binding STRIPE_SECRET_KEY \
  --member="serviceAccount:${SERVICE_ACCOUNT}" \
  --role="roles/secretmanager.secretAccessor"

gcloud secrets add-iam-policy-binding STRIPE_WEBHOOK_SECRET \
  --member="serviceAccount:${SERVICE_ACCOUNT}" \
  --role="roles/secretmanager.secretAccessor"

gcloud secrets add-iam-policy-binding STRIPE_PRO_PRICE_ID \
  --member="serviceAccount:${SERVICE_ACCOUNT}" \
  --role="roles/secretmanager.secretAccessor"

gcloud secrets add-iam-policy-binding STRIPE_STUDIO_PRICE_ID \
  --member="serviceAccount:${SERVICE_ACCOUNT}" \
  --role="roles/secretmanager.secretAccessor"
```

#### Step 3: Update Secret Versions

If you need to update a secret:

```bash
# Update secret value
echo -n "new_secret_value" | gcloud secrets versions add STRIPE_SECRET_KEY --data-file=-

# The latest version is automatically used
```

### Cloud Run Service Configuration

When deploying to Cloud Run, reference secrets:

```bash
gcloud run deploy avatar-forge \
  --image REGION-docker.pkg.dev/PROJECT_ID/REPO/avatar-forge:VERSION \
  --platform managed \
  --region REGION \
  --allow-unauthenticated \
  --service-account cloud-run-sa@PROJECT_ID.iam.gserviceaccount.com \
  --set-env-vars "NEXT_PUBLIC_APP_URL=https://your-app.run.app,NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_live_..." \
  --set-secrets "STRIPE_SECRET_KEY=STRIPE_SECRET_KEY:latest,STRIPE_WEBHOOK_SECRET=STRIPE_WEBHOOK_SECRET:latest,STRIPE_PRO_PRICE_ID=STRIPE_PRO_PRICE_ID:latest,STRIPE_STUDIO_PRICE_ID=STRIPE_STUDIO_PRICE_ID:latest"
```

---

## Webhook Configuration

### Step 1: Get Cloud Run Service URL

1. Deploy your Cloud Run service
2. Note the service URL: `https://avatar-forge-XXXXX.run.app`
3. Your webhook endpoint will be: `https://avatar-forge-XXXXX.run.app/api/webhooks/stripe`

### Step 2: Configure Webhook in Stripe Dashboard

1. Go to **Stripe Dashboard → Developers → Webhooks**
2. Click **"Add endpoint"**
3. Enter endpoint URL:
   ```
   https://your-app.run.app/api/webhooks/stripe
   ```
4. Select events to listen to:
   - ✅ `checkout.session.completed`
   - ✅ `customer.subscription.updated`
   - ✅ `customer.subscription.deleted`
   - ✅ `invoice.payment_failed`
   - ✅ `payment_intent.succeeded`
5. Click **"Add endpoint"**
6. **Copy the signing secret** (starts with `whsec_...`)
7. Store it in Secret Manager (see above)

### Step 3: Verify Webhook Endpoint

Stripe will send a test event. Verify:

1. Check Cloud Run logs for webhook receipt
2. Verify webhook signature validation passes
3. Check that event is recorded in `webhook_events` table
4. Verify idempotency is working (send duplicate event)

### Step 4: Test Webhook Locally (Optional)

For local testing, use Stripe CLI:

```bash
# Install Stripe CLI
brew install stripe/stripe-cli/stripe

# Login
stripe login

# Forward webhooks to local server
stripe listen --forward-to localhost:3000/api/webhooks/stripe

# Trigger test events
stripe trigger checkout.session.completed
```

### Webhook Event Processing

The webhook handler (`/api/webhooks/stripe`) processes:

1. **`checkout.session.completed`**
   - Creates/updates subscription in database
   - Updates user profile with premium tier
   - Sets billing period dates

2. **`customer.subscription.updated`**
   - Updates subscription status
   - Updates tier if changed
   - Updates billing period

3. **`customer.subscription.deleted`**
   - Downgrades user to free tier
   - Updates subscription status to canceled

4. **`invoice.payment_failed`**
   - Marks subscription as `past_due`
   - Triggers notification (if implemented)

5. **`payment_intent.succeeded`**
   - Records drop creation fee payments
   - Links payments to drops
   - Handles pending payment linking

### Webhook Idempotency

The webhook handler implements idempotency:

- Events are stored in `webhook_events` table
- Duplicate events are detected and ignored
- Race conditions are handled gracefully
- Processing duration is tracked

---

## Cloud Run Integration

### Service Configuration

#### Resource Allocation

```bash
gcloud run deploy avatar-forge \
  --cpu 2 \
  --memory 4Gi \
  --timeout 300 \
  --concurrency 80 \
  --min-instances 0 \
  --max-instances 10
```

**Recommended Settings**:
- **CPU**: 1-2 vCPU (Stripe API calls are lightweight)
- **Memory**: 2-4 GiB (Next.js can be memory-intensive)
- **Timeout**: 300 seconds (for long-running webhook processing)
- **Concurrency**: 80 (Next.js default)
- **Min Instances**: 0 (cost optimization) or 1 (faster cold starts)
- **Max Instances**: 10+ (adjust based on traffic)

#### Environment Variables

Set public variables directly:

```bash
--set-env-vars "NEXT_PUBLIC_APP_URL=https://your-app.run.app,NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_live_..."
```

#### Secrets Reference

Reference secrets from Secret Manager:

```bash
--set-secrets "STRIPE_SECRET_KEY=STRIPE_SECRET_KEY:latest,STRIPE_WEBHOOK_SECRET=STRIPE_WEBHOOK_SECRET:latest,STRIPE_PRO_PRICE_ID=STRIPE_PRO_PRICE_ID:latest,STRIPE_STUDIO_PRICE_ID=STRIPE_STUDIO_PRICE_ID:latest"
```

### Health Check Configuration

The application includes a health check endpoint at `/api/health`:

```bash
# Test health endpoint
curl https://your-app.run.app/api/health
```

Cloud Run automatically uses this for health checks.

### CORS Configuration

CORS is configured in `next.config.ts` to allow:
- Cloud Run service URL
- Custom domain (if configured)
- Cloud Scheduler (for cron jobs)

---

## Testing & Validation

### Pre-Production Testing

#### 1. Test Checkout Flow

```bash
# Test with Stripe test card
Card: 4242 4242 4242 4242
Expiry: Any future date
CVC: Any 3 digits
```

**Steps**:
1. Navigate to `/pricing`
2. Click "Upgrade to Pro"
3. Complete checkout with test card
4. Verify redirect to `/dashboard?upgrade=success`
5. Check database: `subscriptions` table updated
6. Check database: `profiles` table shows `is_premium: true`

#### 2. Test Customer Portal

```bash
# Test portal access
1. Login as subscribed user
2. Navigate to `/settings`
3. Click "Manage Subscription"
4. Verify portal opens
5. Test subscription update
6. Test cancellation flow
```

#### 3. Test Webhook Processing

**Using Stripe Dashboard**:
1. Go to **Webhooks → Your endpoint → Send test webhook**
2. Select event type: `checkout.session.completed`
3. Send test event
4. Check Cloud Run logs for processing
5. Verify database updates

**Using Stripe CLI** (local testing):
```bash
stripe trigger checkout.session.completed
```

#### 4. Test Webhook Idempotency

1. Send same webhook event twice
2. Verify second event is ignored
3. Check logs show "already processed"
4. Verify database has only one record

#### 5. Test Error Handling

**Invalid Signature**:
1. Send webhook with invalid signature
2. Verify 400 response
3. Verify event not processed

**Missing Event**:
1. Send webhook with missing required fields
2. Verify error handling
3. Check error logs

### Production Testing (After Go-Live)

#### 1. Real Payment Test

⚠️ **Use a real card with small amount**:
1. Complete checkout with real card
2. Verify payment processes
3. Verify subscription activates
4. Verify webhook processes correctly
5. **Immediately refund** if testing

#### 2. Monitor First Transactions

1. Watch Stripe Dashboard for live events
2. Monitor Cloud Run logs
3. Check database for updates
4. Verify webhook processing times

#### 3. Test Subscription Lifecycle

1. **Create subscription** → Verify activation
2. **Update subscription** → Verify tier change
3. **Cancel subscription** → Verify downgrade
4. **Payment failure** → Verify past_due status

---

## Monitoring & Troubleshooting

### Cloud Run Logs

View logs in real-time:

```bash
# Stream logs
gcloud run services logs tail avatar-forge --region REGION

# View recent logs
gcloud run services logs read avatar-forge --region REGION --limit 50

# Filter for Stripe-related logs
gcloud run services logs read avatar-forge --region REGION | grep -i stripe
```

### Stripe Dashboard Monitoring

**Key Metrics to Monitor**:
1. **Payments → Overview**
   - Successful payments
   - Failed payments
   - Revenue

2. **Developers → Webhooks**
   - Webhook delivery success rate
   - Response times
   - Failed deliveries

3. **Customers → Subscriptions**
   - Active subscriptions
   - Churn rate
   - MRR (Monthly Recurring Revenue)

### Application Monitoring

**Structured Logging**:
The application uses structured logging. Look for:

```json
{
  "level": "info",
  "message": "Stripe webhook received",
  "eventType": "checkout.session.completed",
  "eventId": "evt_...",
  "duration": 123
}
```

**Key Log Events**:
- `Stripe webhook received` - Webhook received
- `Stripe webhook processed successfully` - Processing complete
- `Webhook signature verification failed` - Security issue
- `Webhook event already processed` - Idempotency working

### Common Issues & Solutions

#### Issue 1: Webhook Signature Verification Failed

**Symptoms**:
- 400 response from webhook endpoint
- Log shows "Invalid signature"

**Causes**:
- Wrong webhook secret
- Webhook secret not set in environment
- Request body modified

**Solutions**:
1. Verify `STRIPE_WEBHOOK_SECRET` in Secret Manager
2. Check webhook secret matches Stripe Dashboard
3. Ensure request body is not modified (no parsing before verification)

#### Issue 2: Webhook Not Received

**Symptoms**:
- No webhook events in Cloud Run logs
- Stripe Dashboard shows failed deliveries

**Causes**:
- Cloud Run service not accessible
- Wrong webhook URL
- Firewall blocking requests

**Solutions**:
1. Verify Cloud Run service is deployed and accessible
2. Check webhook URL in Stripe Dashboard matches service URL
3. Test webhook endpoint manually: `curl https://your-app.run.app/api/webhooks/stripe`
4. Check Cloud Run ingress settings

#### Issue 3: Duplicate Event Processing

**Symptoms**:
- Same subscription created multiple times
- Database has duplicate records

**Causes**:
- Idempotency not working
- Race condition in webhook processing

**Solutions**:
1. Verify `webhook_events` table exists
2. Check idempotency logic in webhook handler
3. Review database constraints

#### Issue 4: Subscription Not Updating

**Symptoms**:
- Payment succeeds but subscription not activated
- User profile not updated

**Causes**:
- Webhook not processing correctly
- Database update failing
- User ID mismatch

**Solutions**:
1. Check webhook logs for errors
2. Verify `user_id` in checkout session metadata
3. Check database for subscription record
4. Verify Supabase connection

#### Issue 5: Secret Not Found

**Symptoms**:
- Application fails to start
- Error: "STRIPE_SECRET_KEY environment variable is not set"

**Causes**:
- Secret not created in Secret Manager
- Service account lacks permissions
- Secret not referenced in Cloud Run

**Solutions**:
1. Verify secret exists: `gcloud secrets list`
2. Check service account permissions
3. Verify secret reference in Cloud Run service config
4. Check secret version (use `:latest`)

### Database Monitoring

**Key Tables to Monitor**:
1. `webhook_events` - Webhook processing history
2. `subscriptions` - User subscriptions
3. `profiles` - User premium status
4. `drop_transactions` - Payment transactions

**Useful Queries**:

```sql
-- Check recent webhook events
SELECT * FROM webhook_events 
ORDER BY created_at DESC 
LIMIT 10;

-- Check failed webhooks
SELECT * FROM webhook_events 
WHERE status = 'failed' 
ORDER BY created_at DESC;

-- Check active subscriptions
SELECT COUNT(*) FROM subscriptions 
WHERE status = 'active';

-- Check subscription distribution
SELECT tier, COUNT(*) 
FROM subscriptions 
WHERE status = 'active' 
GROUP BY tier;
```

---

## Security Best Practices

### 1. Secret Management

✅ **DO**:
- Store all secrets in Secret Manager
- Use service accounts with least privilege
- Rotate secrets regularly
- Never commit secrets to Git
- Use different secrets for test/production

❌ **DON'T**:
- Hardcode secrets in code
- Store secrets in environment variables (use Secret Manager)
- Share secrets via email/Slack
- Use test keys in production

### 2. Webhook Security

✅ **DO**:
- Always verify webhook signatures
- Use HTTPS for webhook endpoints
- Implement idempotency
- Log all webhook events
- Monitor for suspicious activity

❌ **DON'T**:
- Skip signature verification
- Process webhooks without validation
- Trust webhook data without verification
- Expose webhook secrets

### 3. API Key Security

✅ **DO**:
- Use live keys only in production
- Rotate API keys periodically
- Monitor API key usage
- Use restricted API keys when possible

❌ **DON'T**:
- Use test keys in production
- Share API keys
- Commit API keys to version control
- Use same keys across environments

### 4. Network Security

✅ **DO**:
- Use HTTPS for all connections
- Restrict Cloud Run ingress if possible
- Use VPC connector for private resources
- Monitor network traffic

❌ **DON'T**:
- Use HTTP for production
- Expose internal endpoints
- Allow unauthenticated access to admin endpoints

### 5. Data Protection

✅ **DO**:
- Encrypt sensitive data at rest
- Use SSL/TLS for database connections
- Implement proper access controls
- Audit data access

❌ **DON'T**:
- Store payment data (use Stripe)
- Log sensitive information
- Expose customer data unnecessarily

---

## Production Checklist

### Pre-Launch

- [ ] Stripe account activated in Live mode
- [ ] Live API keys obtained
- [ ] Products and prices verified in Live mode
- [ ] Customer portal configured
- [ ] Webhook endpoint configured with Live mode secret
- [ ] All secrets stored in Secret Manager
- [ ] Service account has Secret Manager access
- [ ] Cloud Run service configured with secrets
- [ ] Environment variables set correctly
- [ ] Health check endpoint working
- [ ] CORS configured correctly

### Testing

- [ ] Test checkout flow with test card
- [ ] Test customer portal access
- [ ] Test webhook processing
- [ ] Test webhook idempotency
- [ ] Test error handling
- [ ] Test subscription lifecycle
- [ ] Verify database updates
- [ ] Check structured logging

### Monitoring Setup

- [ ] Cloud Run logs accessible
- [ ] Stripe Dashboard monitoring configured
- [ ] Database monitoring queries ready
- [ ] Alerting configured (if applicable)
- [ ] Error tracking set up

### Documentation

- [ ] Team has access to Stripe Dashboard
- [ ] Team has access to Cloud Console
- [ ] Runbook created for common issues
- [ ] Escalation procedures documented

### Go-Live

- [ ] Switch to Live mode API keys
- [ ] Update webhook endpoint to production URL
- [ ] Verify first real transaction
- [ ] Monitor for 24-48 hours
- [ ] Review logs and metrics
- [ ] Verify all webhooks processing correctly

### Post-Launch

- [ ] Monitor payment success rate
- [ ] Track subscription metrics
- [ ] Review webhook processing times
- [ ] Check for errors in logs
- [ ] Verify customer portal usage
- [ ] Review security advisories

---

## Additional Resources

### Stripe Documentation

- [Stripe API Reference](https://stripe.com/docs/api)
- [Stripe Webhooks Guide](https://stripe.com/docs/webhooks)
- [Stripe Testing Guide](https://stripe.com/docs/testing)
- [Stripe Security Best Practices](https://stripe.com/docs/security/guide)

### Google Cloud Documentation

- [Cloud Run Documentation](https://cloud.google.com/run/docs)
- [Secret Manager Documentation](https://cloud.google.com/secret-manager/docs)
- [Cloud Logging Documentation](https://cloud.google.com/logging/docs)

### Application Documentation

- [Cloud Run Deployment Checklist](./CLOUD_RUN_DEPLOYMENT_CHECKLIST.md)
- [Cloud Run Final Status](./CLOUD_RUN_FINAL_STATUS.md)
- [Supabase Auth Setup](./SUPABASE_AUTH.md)

---

## Quick Reference

### Stripe API Keys

**Live Mode**:
- Publishable: `pk_live_...`
- Secret: `sk_live_...`
- Webhook: `whsec_...`

**Test Mode**:
- Publishable: `pk_test_...`
- Secret: `sk_test_...`
- Webhook: `whsec_...` (test endpoint)

### Price IDs

- Pro Plan: `price_1SYAGWIA2zQnWbn5EtmdJRPx`
- Studio Plan: `price_1SYAGXIA2zQnWbn5QXp4xCTq`

### Webhook Events

- `checkout.session.completed`
- `customer.subscription.updated`
- `customer.subscription.deleted`
- `invoice.payment_failed`
- `payment_intent.succeeded`

### Environment Variables

**Public**:
- `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`
- `NEXT_PUBLIC_APP_URL`

**Secrets** (Secret Manager):
- `STRIPE_SECRET_KEY`
- `STRIPE_WEBHOOK_SECRET`
- `STRIPE_PRO_PRICE_ID`
- `STRIPE_STUDIO_PRICE_ID`

---

**Last Updated**: December 2024  
**Status**: Production Ready  
**Next Steps**: Complete pre-launch checklist and begin testing

