# Next Steps After Stripe Webhook Setup

**Date**: November 30, 2024  
**Status**: Webhook Configured ✅  
**Next**: Complete remaining configuration

---

## ✅ Completed

- ✅ Stripe webhook endpoint created in Stripe Dashboard
- ✅ Webhook secret stored in Google Secret Manager
- ✅ Webhook endpoint is accessible: `https://dreambeesart.com/api/webhooks/stripe`
- ✅ Required events configured

---

## 📋 Immediate Next Steps

### 1. Update Supabase Redirect URLs ⚠️ **REQUIRED**

Your Supabase authentication needs to allow redirects from your new domain.

**Action Required**:

1. Go to [Supabase Dashboard → Authentication → URL Configuration](https://supabase.com/dashboard/project/vpwlqxggimoddzkzucel/auth/url-configuration)

2. Add the following redirect URLs:

   **Production URLs**:
   ```
   https://dreambeesart.com
   https://dreambeesart.com/**
   https://dreambeesart.com/auth/callback
   https://dreambeesart.com/login
   https://dreambeesart.com/signup
   ```

   **Cloud Run URL** (backup):
   ```
   https://avatar-forge-ko73eq7jya-uc.a.run.app
   https://avatar-forge-ko73eq7jya-uc.a.run.app/**
   ```

3. Update **Site URL** to: `https://dreambeesart.com`

4. Click **"Save changes"**

**Why This Matters**: Without these URLs, users won't be able to authenticate after being redirected from Supabase.

---

### 2. Test Stripe Webhook ⚠️ **RECOMMENDED**

Verify your webhook is receiving and processing events correctly.

#### Option A: Use Stripe Dashboard

1. Go to [Stripe Dashboard → Webhooks](https://dashboard.stripe.com/webhooks)
2. Click on your webhook endpoint
3. Click **"Send test webhook"**
4. Select event: `checkout.session.completed`
5. Click **"Send test webhook"**
6. Check the response:
   - Should return `200 OK`
   - Check logs for processing confirmation

#### Option B: Create Test Checkout

1. Go to your application: `https://dreambeesart.com/pricing`
2. Click "Upgrade to Pro" (use Stripe test card: `4242 4242 4242 4242`)
3. Complete the checkout
4. Verify webhook was received:
   ```bash
   gcloud logging read "resource.type=cloud_run_revision AND jsonPayload.message=~'Stripe webhook'" --limit=10
   ```

#### Verify Webhook Processing

Check that the event was processed:

```sql
-- Check webhook events table
SELECT 
  stripe_event_id,
  event_type,
  status,
  created_at
FROM webhook_events
ORDER BY created_at DESC
LIMIT 5;
```

---

### 3. Verify Environment Variables ✅ **VERIFIED**

All required environment variables are configured:

- ✅ `STRIPE_WEBHOOK_SECRET` - In Secret Manager
- ✅ `STRIPE_SECRET_KEY` - In Secret Manager
- ✅ `STRIPE_PRO_PRICE_ID` - In Secret Manager
- ✅ `STRIPE_STUDIO_PRICE_ID` - In Secret Manager
- ✅ `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` - Set in Cloud Run
- ✅ `NEXT_PUBLIC_APP_URL` - Set to `https://dreambeesart.com`

---

### 4. Test Full Subscription Flow ⚠️ **RECOMMENDED**

End-to-end test of the subscription process:

1. **Create Test Subscription**:
   - Go to: `https://dreambeesart.com/pricing`
   - Click "Upgrade to Pro"
   - Use test card: `4242 4242 4242 4242`
   - Complete checkout

2. **Verify Webhook Received**:
   ```bash
   # Check logs
   gcloud run services logs tail avatar-forge --region us-central1 | grep -i "stripe webhook"
   ```

3. **Verify Database Updated**:
   ```sql
   -- Check subscription was created/updated
   SELECT 
     u.email,
     s.tier,
     s.status,
     s.stripe_subscription_id,
     s.current_period_start,
     s.current_period_end
   FROM subscriptions s
   JOIN profiles u ON s.user_id = u.id
   ORDER BY s.updated_at DESC
   LIMIT 5;
   ```

4. **Verify User Profile Updated**:
   ```sql
   -- Check profile premium status
   SELECT 
     email,
     is_premium,
     tier
   FROM profiles
   WHERE is_premium = true
   ORDER BY updated_at DESC
   LIMIT 5;
   ```

---

### 5. Monitor Webhook Health ⚠️ **ONGOING**

Set up monitoring to ensure webhooks are working:

#### Check Webhook Logs Regularly

```bash
# View recent webhook events
gcloud logging read "resource.type=cloud_run_revision AND jsonPayload.message=~'Stripe webhook'" --limit=20 --format="table(timestamp,jsonPayload.message,jsonPayload.eventType)"

# Check for errors
gcloud logging read "resource.type=cloud_run_revision AND severity>=ERROR AND jsonPayload.message=~'Stripe'" --limit=10
```

#### Monitor in Stripe Dashboard

1. Go to [Stripe Dashboard → Webhooks](https://dashboard.stripe.com/webhooks)
2. Click on your webhook endpoint
3. Review **"Recent deliveries"**:
   - Green = Success (200 OK)
   - Red = Failed (4xx/5xx)
   - Yellow = Retrying

#### Set Up Alerts (Optional)

Consider setting up alerts for:
- Webhook failures (4xx/5xx responses)
- Missing webhooks (no events for X hours)
- Processing errors

---

## 📋 Configuration Checklist

### Stripe Configuration

- [x] Webhook endpoint created
- [x] Webhook secret configured
- [x] Required events selected
- [ ] Webhook tested (test event sent)
- [ ] Full subscription flow tested

### Supabase Configuration

- [ ] Redirect URLs updated for `dreambeesart.com`
- [ ] Site URL updated to `https://dreambeesart.com`
- [ ] Authentication tested on new domain

### Application Configuration

- [x] Environment variables set
- [x] Domain mapping configured
- [x] SSL certificate (pending DNS)
- [ ] End-to-end testing completed

---

## 🔍 Verification Commands

### Check Webhook Endpoint

```bash
# Test endpoint accessibility (should return 405 for GET)
curl -I https://dreambeesart.com/api/webhooks/stripe

# Check webhook secret
gcloud secrets versions access latest --secret=STRIPE_WEBHOOK_SECRET
```

### Check Webhook Processing

```bash
# View recent webhook logs
gcloud logging read "resource.type=cloud_run_revision AND jsonPayload.message=~'Stripe webhook received'" --limit=10

# Check database for processed events
# (Run in Supabase SQL Editor)
SELECT * FROM webhook_events ORDER BY created_at DESC LIMIT 10;
```

### Check Subscription Status

```sql
-- View recent subscriptions
SELECT 
  p.email,
  s.tier,
  s.status,
  s.stripe_subscription_id,
  s.updated_at
FROM subscriptions s
JOIN profiles p ON s.user_id = p.id
ORDER BY s.updated_at DESC
LIMIT 10;
```

---

## 🐛 Troubleshooting

### Webhook Not Receiving Events

**Check**:
1. Webhook is enabled in Stripe Dashboard
2. Endpoint URL is correct
3. Domain DNS is configured (if using custom domain)
4. Cloud Run service is running

**Verify**:
```bash
# Check service status
gcloud run services describe avatar-forge --region us-central1

# Check recent logs
gcloud run services logs read avatar-forge --region us-central1 --limit=50
```

### Events Not Processing

**Check**:
1. Webhook secret matches Stripe Dashboard
2. Database connection is working
3. `webhook_events` table exists
4. No errors in logs

**Verify**:
```sql
-- Check for processing errors
SELECT * FROM webhook_events 
WHERE status != 'processed' 
ORDER BY created_at DESC;
```

### Subscription Not Updating

**Check**:
1. `user_id` is in checkout session metadata
2. Price IDs match environment variables
3. Database foreign keys are correct
4. No database errors in logs

---

## 📊 Success Criteria

Your setup is complete when:

- ✅ Webhook receives events from Stripe
- ✅ Events are processed successfully (200 OK responses)
- ✅ Subscriptions are created/updated in database
- ✅ User profiles are updated with premium status
- ✅ No errors in webhook processing logs
- ✅ Supabase redirect URLs configured
- ✅ Authentication works on new domain

---

## 🚀 After Completion

Once all steps are complete:

1. **Document any custom configurations**
2. **Set up monitoring alerts** (optional but recommended)
3. **Test with real payment** (small amount) to verify end-to-end
4. **Monitor for 24-48 hours** to ensure stability

---

## 📖 Related Documentation

- [Stripe Webhook Setup Guide](./STRIPE_WEBHOOK_SETUP.md)
- [Supabase Auth Configuration](./SUPABASE_AUTH.md)
- [Custom Domain Setup](./CUSTOM_DOMAIN_SETUP.md)
- [Cloud Run Deployment](./CLOUD_RUN_SETUP_COMPLETE.md)

---

**Last Updated**: November 30, 2024  
**Priority**: Update Supabase redirect URLs first, then test webhook

