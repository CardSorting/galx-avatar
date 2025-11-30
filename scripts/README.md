# Deployment Scripts

This directory contains scripts for setting up and deploying Avatar Forge to Google Cloud Run.

## Quick Start

### Complete Setup (Recommended)

Run the complete setup script to configure everything:

```bash
./scripts/setup-cloud-run-complete.sh [PROJECT_ID] [REGION]
```

This will:
1. Enable required Google Cloud APIs
2. Create service account with necessary permissions
3. Create Artifact Registry repository
4. Set up Stripe secrets in Secret Manager
5. Verify all prerequisites

### Manual Setup Steps

If you prefer to run steps individually:

#### 1. Setup Prerequisites

```bash
./scripts/setup-cloud-run-prerequisites.sh [PROJECT_ID] [REGION]
```

This sets up:
- Google Cloud APIs (Cloud Run, Cloud Build, Artifact Registry, Secret Manager)
- Service account with required roles
- Artifact Registry repository
- Docker authentication

#### 2. Setup Stripe Secrets

```bash
./scripts/setup-stripe-secrets.sh [PROJECT_ID]
```

This will:
- Prompt for Stripe production credentials
- Create secrets in Secret Manager:
  - `STRIPE_SECRET_KEY`
  - `STRIPE_WEBHOOK_SECRET`
  - `STRIPE_PRO_PRICE_ID`
  - `STRIPE_STUDIO_PRICE_ID`
- Grant service account access to secrets

#### 3. Deploy to Cloud Run

```bash
./scripts/deploy-cloud-run.sh [VERSION] [PROJECT_ID] [REGION]
```

This will:
- Build Docker image
- Push to Artifact Registry
- Deploy to Cloud Run with all environment variables and secrets

## Environment Variables

### Required for Deployment

Set these before running the deployment script, or you'll be prompted:

- `NEXT_PUBLIC_SUPABASE_URL` - Your Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` - Supabase anonymous key
- `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` - Stripe publishable key (pk_live_...)
- `NEXT_PUBLIC_APP_URL` - Your Cloud Run service URL (auto-detected if service exists)

### Optional

- `NEXT_PUBLIC_SOLANA_NETWORK` - Solana network (default: devnet)
- `GCP_PROJECT_ID` - Google Cloud project ID
- `GCP_REGION` - Google Cloud region (default: us-central1)

## Secrets in Secret Manager

The following secrets must exist in Secret Manager:

### Required
- `SUPABASE_SERVICE_ROLE_KEY` - Supabase service role key
- `GEMINI_API_KEY` - Google Gemini API key
- `STRIPE_SECRET_KEY` - Stripe secret key (sk_live_...)
- `STRIPE_WEBHOOK_SECRET` - Stripe webhook signing secret (whsec_...)

### Stripe Price IDs (created by setup-stripe-secrets.sh)
- `STRIPE_PRO_PRICE_ID` - Pro plan price ID
- `STRIPE_STUDIO_PRICE_ID` - Studio plan price ID

## Post-Deployment Steps

After deployment:

1. **Update Stripe Webhook**:
   - Go to Stripe Dashboard → Webhooks
   - Add endpoint: `https://YOUR-SERVICE-URL.run.app/api/webhooks/stripe`
   - Select events: `checkout.session.completed`, `customer.subscription.*`, `invoice.payment_failed`, `payment_intent.succeeded`
   - Copy webhook secret and update Secret Manager if different

2. **Verify Deployment**:
   ```bash
   curl https://YOUR-SERVICE-URL.run.app/api/health
   ```

3. **View Logs**:
   ```bash
   gcloud run services logs read avatar-forge --region REGION
   ```

## Troubleshooting

### Service Account Not Found

If you get an error about service account not existing:
```bash
./scripts/setup-cloud-run-prerequisites.sh PROJECT_ID REGION
```

### Secrets Not Found

If secrets are missing:
```bash
./scripts/setup-stripe-secrets.sh PROJECT_ID
```

Or create manually:
```bash
echo -n "secret-value" | gcloud secrets create SECRET_NAME --data-file=-
```

### Docker Authentication

If Docker push fails:
```bash
gcloud auth configure-docker REGION-docker.pkg.dev
```

## Documentation

- [Stripe Cloud Run Production Setup](../docs/STRIPE_CLOUDRUN_PRODUCTION_SETUP.md)
- [Cloud Run Deployment Checklist](../docs/CLOUD_RUN_DEPLOYMENT_CHECKLIST.md)
- [Cloud Run Final Status](../docs/CLOUD_RUN_FINAL_STATUS.md)

