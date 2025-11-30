# Cloud Run Setup - Preparation Complete ✅

**Date**: December 2024  
**Status**: All scripts and configuration files prepared  
**Next Step**: Run setup scripts and deploy

---

## What Has Been Prepared

### ✅ Scripts Created

1. **`scripts/setup-cloud-run-prerequisites.sh`**
   - Enables required Google Cloud APIs
   - Creates service account with necessary permissions
   - Sets up Artifact Registry repository
   - Configures Docker authentication

2. **`scripts/setup-stripe-secrets.sh`**
   - Interactive script to create Stripe secrets in Secret Manager
   - Creates: STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, STRIPE_PRO_PRICE_ID, STRIPE_STUDIO_PRICE_ID
   - Grants service account access to secrets

3. **`scripts/setup-cloud-run-complete.sh`**
   - Master script that orchestrates all setup steps
   - Runs prerequisites, Stripe setup, and verification
   - Provides summary and next steps

4. **`scripts/deploy-cloud-run.sh`** (Updated)
   - Enhanced with all Stripe secrets
   - Interactive prompts for environment variables
   - Auto-detects service URL if service exists
   - Includes all required Stripe price IDs

### ✅ Configuration Files Updated

1. **`cloudbuild.yaml`**
   - Updated to include all Stripe secrets (STRIPE_PRO_PRICE_ID, STRIPE_STUDIO_PRICE_ID)
   - Ready for CI/CD deployment

2. **`scripts/README.md`**
   - Complete documentation for all scripts
   - Troubleshooting guide
   - Quick reference

### ✅ Documentation

1. **`docs/STRIPE_CLOUDRUN_PRODUCTION_SETUP.md`**
   - Comprehensive Stripe production setup guide
   - Step-by-step instructions
   - Security best practices
   - Monitoring and troubleshooting

---

## Quick Start Guide

### Step 1: Run Complete Setup

```bash
# Set your project ID and region
export GCP_PROJECT_ID="your-project-id"
export GCP_REGION="us-central1"

# Run complete setup
./scripts/setup-cloud-run-complete.sh
```

This will:
- ✅ Enable all required APIs
- ✅ Create service account
- ✅ Set up Artifact Registry
- ✅ Configure Stripe secrets (interactive)
- ✅ Verify everything is ready

### Step 2: Deploy to Cloud Run

```bash
# Deploy (you'll be prompted for environment variables)
./scripts/deploy-cloud-run.sh
```

Or set environment variables first:
```bash
export NEXT_PUBLIC_SUPABASE_URL="https://your-project.supabase.co"
export NEXT_PUBLIC_SUPABASE_ANON_KEY="your-anon-key"
export NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY="pk_live_..."
export NEXT_PUBLIC_APP_URL="https://avatar-forge-XXXXX.run.app"

./scripts/deploy-cloud-run.sh
```

### Step 3: Configure Stripe Webhook

After deployment, get your service URL:
```bash
gcloud run services describe avatar-forge --region REGION --format="value(status.url)"
```

Then:
1. Go to [Stripe Dashboard → Webhooks](https://dashboard.stripe.com/webhooks)
2. Add endpoint: `https://YOUR-SERVICE-URL.run.app/api/webhooks/stripe`
3. Select events:
   - `checkout.session.completed`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
   - `invoice.payment_failed`
   - `payment_intent.succeeded`
4. Copy webhook secret and update Secret Manager if needed

---

## What's Included in Deployment

### Environment Variables (Public)
- `NEXT_PUBLIC_APP_URL` - Cloud Run service URL
- `NEXT_PUBLIC_SUPABASE_URL` - Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` - Supabase anonymous key
- `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` - Stripe publishable key
- `NEXT_PUBLIC_SOLANA_NETWORK` - Solana network (optional)

### Secrets (Secret Manager)
- `SUPABASE_SERVICE_ROLE_KEY` - Supabase service role key
- `GEMINI_API_KEY` - Google Gemini API key
- `STRIPE_SECRET_KEY` - Stripe secret key (sk_live_...)
- `STRIPE_WEBHOOK_SECRET` - Stripe webhook signing secret (whsec_...)
- `STRIPE_PRO_PRICE_ID` - Pro plan price ID
- `STRIPE_STUDIO_PRICE_ID` - Studio plan price ID

### Cloud Run Configuration
- **Memory**: 4Gi
- **CPU**: 2 vCPU
- **Timeout**: 300 seconds
- **Concurrency**: 80
- **Min Instances**: 0
- **Max Instances**: 10

---

## Prerequisites Checklist

Before running setup scripts, ensure:

- [ ] Google Cloud Project created
- [ ] `gcloud` CLI installed and authenticated
- [ ] Billing enabled on project
- [ ] Docker installed (for local builds)
- [ ] Stripe account activated (for production keys)
- [ ] Stripe products created (✅ Already done)

---

## Manual Setup (Alternative)

If you prefer to set up manually:

### 1. Enable APIs
```bash
gcloud services enable \
  run.googleapis.com \
  cloudbuild.googleapis.com \
  artifactregistry.googleapis.com \
  secretmanager.googleapis.com
```

### 2. Create Service Account
```bash
gcloud iam service-accounts create cloud-run-sa \
  --display-name="Cloud Run Service Account"

gcloud projects add-iam-policy-binding PROJECT_ID \
  --member="serviceAccount:cloud-run-sa@PROJECT_ID.iam.gserviceaccount.com" \
  --role="roles/secretmanager.secretAccessor"
```

### 3. Create Artifact Registry
```bash
gcloud artifacts repositories create avatar-forge-repo \
  --repository-format=docker \
  --location=REGION
```

### 4. Create Secrets
```bash
echo -n "secret-value" | gcloud secrets create SECRET_NAME --data-file=-
```

See `scripts/setup-stripe-secrets.sh` for complete secret setup.

---

## Verification

After setup, verify everything is ready:

```bash
# Check service account
gcloud iam service-accounts describe cloud-run-sa@PROJECT_ID.iam.gserviceaccount.com

# Check Artifact Registry
gcloud artifacts repositories describe avatar-forge-repo --location=REGION

# Check secrets
gcloud secrets list --filter="labels.app=avatar-forge"
```

---

## Next Steps After Deployment

1. **Test Health Endpoint**
   ```bash
   curl https://YOUR-SERVICE-URL.run.app/api/health
   ```

2. **Configure Stripe Webhook** (see Step 3 above)

3. **Test Checkout Flow**
   - Navigate to `/pricing`
   - Complete checkout with test card
   - Verify subscription activates

4. **Monitor Logs**
   ```bash
   gcloud run services logs tail avatar-forge --region REGION
   ```

5. **Set Up Monitoring**
   - Configure Cloud Monitoring alerts
   - Set up error tracking
   - Monitor webhook processing

---

## Troubleshooting

### Scripts Not Executable
```bash
chmod +x scripts/*.sh
```

### Service Account Permissions
If you get permission errors, ensure the service account has:
- `roles/secretmanager.secretAccessor`
- `roles/run.invoker`
- `roles/logging.logWriter`
- `roles/monitoring.metricWriter`

### Secrets Not Found
Run the setup script again:
```bash
./scripts/setup-stripe-secrets.sh PROJECT_ID
```

### Docker Build Fails
Ensure Docker is running and you're authenticated:
```bash
gcloud auth configure-docker REGION-docker.pkg.dev
```

---

## Documentation Reference

- **Setup Guide**: `docs/STRIPE_CLOUDRUN_PRODUCTION_SETUP.md`
- **Deployment Checklist**: `docs/CLOUD_RUN_DEPLOYMENT_CHECKLIST.md`
- **Scripts Documentation**: `scripts/README.md`
- **Final Status**: `docs/CLOUD_RUN_FINAL_STATUS.md`

---

## Support

If you encounter issues:

1. Check the troubleshooting section in `scripts/README.md`
2. Review Cloud Run logs: `gcloud run services logs read avatar-forge --region REGION`
3. Verify all secrets exist: `gcloud secrets list`
4. Check service account permissions: `gcloud projects get-iam-policy PROJECT_ID`

---

**Status**: ✅ All preparation complete - Ready for deployment  
**Last Updated**: December 2024

