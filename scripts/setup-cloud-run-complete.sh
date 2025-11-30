#!/bin/bash
# Complete setup script for Cloud Run deployment
# This script orchestrates all setup steps up to Cloud Run deployment
# Usage: ./scripts/setup-cloud-run-complete.sh [PROJECT_ID] [REGION]

set -e

# Configuration
PROJECT_ID="${1:-${GCP_PROJECT_ID:-your-project-id}}"
REGION="${2:-${GCP_REGION:-us-central1}}"

if [ "${PROJECT_ID}" = "your-project-id" ]; then
  echo "❌ Error: PROJECT_ID is required"
  echo ""
  echo "Usage: ./scripts/setup-cloud-run-complete.sh [PROJECT_ID] [REGION]"
  echo "   or set GCP_PROJECT_ID and GCP_REGION environment variables"
  echo ""
  exit 1
fi

echo "🚀 Complete Cloud Run Setup for Avatar Forge"
echo "=============================================="
echo "Project: ${PROJECT_ID}"
echo "Region: ${REGION}"
echo ""

# Step 1: Setup prerequisites
echo "📋 Step 1/4: Setting up Cloud Run prerequisites..."
echo "---------------------------------------------------"
./scripts/setup-cloud-run-prerequisites.sh "${PROJECT_ID}" "${REGION}"
echo ""

# Step 2: Setup Stripe secrets
echo "📋 Step 2/4: Setting up Stripe secrets..."
echo "---------------------------------------------------"
read -p "Do you want to set up Stripe secrets now? (y/n): " SETUP_STRIPE
if [ "${SETUP_STRIPE}" = "y" ] || [ "${SETUP_STRIPE}" = "Y" ]; then
  ./scripts/setup-stripe-secrets.sh "${PROJECT_ID}"
else
  echo "⏭️  Skipping Stripe secrets setup. Run later with:"
  echo "   ./scripts/setup-stripe-secrets.sh ${PROJECT_ID}"
fi
echo ""

# Step 3: Verify setup
echo "📋 Step 3/4: Verifying setup..."
echo "---------------------------------------------------"

# Check if service account exists
if gcloud iam service-accounts describe "cloud-run-sa@${PROJECT_ID}.iam.gserviceaccount.com" &>/dev/null; then
  echo "✅ Service account exists"
else
  echo "❌ Service account not found"
  exit 1
fi

# Check if Artifact Registry exists
if gcloud artifacts repositories describe "avatar-forge-repo" --location="${REGION}" &>/dev/null; then
  echo "✅ Artifact Registry repository exists"
else
  echo "❌ Artifact Registry repository not found"
  exit 1
fi

# Check for required secrets
REQUIRED_SECRETS=(
  "SUPABASE_SERVICE_ROLE_KEY"
  "GEMINI_API_KEY"
  "STRIPE_SECRET_KEY"
  "STRIPE_WEBHOOK_SECRET"
  "STRIPE_PRO_PRICE_ID"
  "STRIPE_STUDIO_PRICE_ID"
)

MISSING_SECRETS=()
for SECRET in "${REQUIRED_SECRETS[@]}"; do
  if gcloud secrets describe "${SECRET}" &>/dev/null; then
    echo "✅ Secret exists: ${SECRET}"
  else
    echo "⚠️  Secret missing: ${SECRET}"
    MISSING_SECRETS+=("${SECRET}")
  fi
done

if [ ${#MISSING_SECRETS[@]} -gt 0 ]; then
  echo ""
  echo "⚠️  Some secrets are missing. Please create them:"
  for SECRET in "${MISSING_SECRETS[@]}"; do
    echo "   - ${SECRET}"
  done
  echo ""
  echo "You can create them manually or run:"
  echo "   ./scripts/setup-stripe-secrets.sh ${PROJECT_ID}"
fi
echo ""

# Step 4: Summary and next steps
echo "📋 Step 4/4: Setup Summary"
echo "---------------------------------------------------"
echo "✅ Prerequisites configured"
echo "✅ Service account created"
echo "✅ Artifact Registry repository created"
if [ ${#MISSING_SECRETS[@]} -eq 0 ]; then
  echo "✅ All secrets configured"
else
  echo "⚠️  Some secrets need to be created"
fi
echo ""

echo "📋 Next Steps:"
echo "=============="
echo ""
echo "1. Ensure all secrets are created (see above)"
echo ""
echo "2. Prepare environment variables:"
echo "   - NEXT_PUBLIC_SUPABASE_URL"
echo "   - NEXT_PUBLIC_SUPABASE_ANON_KEY"
echo "   - NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY"
echo "   - NEXT_PUBLIC_APP_URL (will be set after first deployment)"
echo ""
echo "3. Deploy to Cloud Run:"
echo "   ./scripts/deploy-cloud-run.sh [VERSION] ${PROJECT_ID} ${REGION}"
echo ""
echo "4. After deployment, configure Stripe webhook:"
echo "   - Go to Stripe Dashboard → Webhooks"
echo "   - Add endpoint: https://YOUR-SERVICE-URL.run.app/api/webhooks/stripe"
echo "   - Select events: checkout.session.completed, customer.subscription.*, etc."
echo "   - Copy webhook secret and update Secret Manager if needed"
echo ""
echo "5. Test the deployment:"
echo "   curl https://YOUR-SERVICE-URL.run.app/api/health"
echo ""
echo "📚 Documentation:"
echo "   - See docs/STRIPE_CLOUDRUN_PRODUCTION_SETUP.md for detailed guide"
echo "   - See docs/CLOUD_RUN_DEPLOYMENT_CHECKLIST.md for full checklist"
echo ""

