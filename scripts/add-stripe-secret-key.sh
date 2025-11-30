#!/bin/bash
# Helper script to add Stripe secret key to Secret Manager
# Usage: ./scripts/add-stripe-secret-key.sh

set -e

PROJECT_ID="${GCP_PROJECT_ID:-eggplays}"
SERVICE_ACCOUNT="cloud-run-sa@${PROJECT_ID}.iam.gserviceaccount.com"

echo "🔐 Adding Stripe Secret Key to Secret Manager"
echo "Project: ${PROJECT_ID}"
echo ""
echo "To get your Stripe secret key:"
echo "1. Go to: https://dashboard.stripe.com/apikeys"
echo "2. Click 'Reveal live key' for your Secret key"
echo "3. Copy the key (starts with sk_live_)"
echo "   ⚠️  You can only see it once!"
echo ""
read -sp "Enter Stripe Secret Key (sk_live_...): " STRIPE_SECRET_KEY
echo ""

if [ -z "${STRIPE_SECRET_KEY}" ]; then
  echo "❌ Secret key is required"
  exit 1
fi

# Validate format
if [[ ! "${STRIPE_SECRET_KEY}" =~ ^sk_live_ ]]; then
  echo "⚠️  Warning: Secret key should start with 'sk_live_'"
  read -p "Continue anyway? (y/n): " CONTINUE
  if [ "${CONTINUE}" != "y" ] && [ "${CONTINUE}" != "Y" ]; then
    exit 1
  fi
fi

echo ""
echo "Creating secret..."

# Create or update secret
if gcloud secrets describe STRIPE_SECRET_KEY &>/dev/null; then
  echo "📝 Updating existing secret: STRIPE_SECRET_KEY"
  echo -n "${STRIPE_SECRET_KEY}" | gcloud secrets versions add STRIPE_SECRET_KEY --data-file=-
else
  echo "✨ Creating new secret: STRIPE_SECRET_KEY"
  echo -n "${STRIPE_SECRET_KEY}" | gcloud secrets create STRIPE_SECRET_KEY \
    --data-file=- \
    --replication-policy="automatic" \
    --labels="app=avatar-forge,component=stripe"
fi

# Grant service account access
echo "🔑 Granting access to service account..."
gcloud secrets add-iam-policy-binding STRIPE_SECRET_KEY \
  --member="serviceAccount:${SERVICE_ACCOUNT}" \
  --role="roles/secretmanager.secretAccessor" \
  --quiet || true

echo ""
echo "✅ STRIPE_SECRET_KEY configured!"
echo ""
echo "Next steps:"
echo "1. Get Stripe Publishable Key (pk_live_...) from: https://dashboard.stripe.com/apikeys"
echo "2. Deploy to Cloud Run: ./scripts/deploy-cloud-run.sh"
echo "3. After deployment, configure webhook and add webhook secret"

