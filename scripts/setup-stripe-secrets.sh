#!/bin/bash
# Setup Stripe secrets in Google Secret Manager
# Usage: ./scripts/setup-stripe-secrets.sh [PROJECT_ID]

set -e

# Configuration
PROJECT_ID="${1:-${GCP_PROJECT_ID:-your-project-id}}"
SERVICE_ACCOUNT="cloud-run-sa@${PROJECT_ID}.iam.gserviceaccount.com"

echo "🔐 Setting up Stripe secrets in Secret Manager"
echo "Project: ${PROJECT_ID}"
echo ""

# Set the project
gcloud config set project "${PROJECT_ID}"

# Check if service account exists
if ! gcloud iam service-accounts describe "${SERVICE_ACCOUNT}" &>/dev/null; then
  echo "⚠️  Service account ${SERVICE_ACCOUNT} does not exist."
  echo "   Please create it first or update the SERVICE_ACCOUNT variable."
  exit 1
fi

# Function to create or update secret
create_or_update_secret() {
  local SECRET_NAME=$1
  local SECRET_VALUE=$2
  local DESCRIPTION=$3

  if gcloud secrets describe "${SECRET_NAME}" &>/dev/null; then
    echo "📝 Updating existing secret: ${SECRET_NAME}"
    echo -n "${SECRET_VALUE}" | gcloud secrets versions add "${SECRET_NAME}" --data-file=-
  else
    echo "✨ Creating new secret: ${SECRET_NAME}"
    echo -n "${SECRET_VALUE}" | gcloud secrets create "${SECRET_NAME}" \
      --data-file=- \
      --replication-policy="automatic" \
      --labels="app=avatar-forge,component=stripe"
  fi

  # Grant service account access
  echo "🔑 Granting access to service account..."
  gcloud secrets add-iam-policy-binding "${SECRET_NAME}" \
    --member="serviceAccount:${SERVICE_ACCOUNT}" \
    --role="roles/secretmanager.secretAccessor" \
    --quiet || true

  echo "✅ ${SECRET_NAME} configured"
  echo ""
}

# Prompt for Stripe secrets
echo "Please provide your Stripe production credentials:"
echo ""

read -sp "Enter Stripe Secret Key (sk_live_...): " STRIPE_SECRET_KEY
echo ""
if [ -z "${STRIPE_SECRET_KEY}" ]; then
  echo "❌ Stripe Secret Key is required"
  exit 1
fi

read -sp "Enter Stripe Webhook Secret (whsec_...): " STRIPE_WEBHOOK_SECRET
echo ""
if [ -z "${STRIPE_WEBHOOK_SECRET}" ]; then
  echo "⚠️  Stripe Webhook Secret is empty. You can add it later after configuring the webhook."
  echo "   Continuing with other secrets..."
fi

# Price IDs (these are not sensitive but stored for consistency)
STRIPE_PRO_PRICE_ID="price_1SYAGWIA2zQnWbn5EtmdJRPx"
STRIPE_STUDIO_PRICE_ID="price_1SYAGXIA2zQnWbn5QXp4xCTq"

echo ""
echo "Creating secrets..."

# Create Stripe secrets
create_or_update_secret "STRIPE_SECRET_KEY" "${STRIPE_SECRET_KEY}" "Stripe API Secret Key (Live Mode)"

if [ -n "${STRIPE_WEBHOOK_SECRET}" ]; then
  create_or_update_secret "STRIPE_WEBHOOK_SECRET" "${STRIPE_WEBHOOK_SECRET}" "Stripe Webhook Signing Secret"
else
  echo "⏭️  Skipping STRIPE_WEBHOOK_SECRET (empty). Add it later with:"
  echo "   echo -n 'whsec_...' | gcloud secrets create STRIPE_WEBHOOK_SECRET --data-file=-"
  echo ""
fi

create_or_update_secret "STRIPE_PRO_PRICE_ID" "${STRIPE_PRO_PRICE_ID}" "Stripe Pro Plan Price ID"
create_or_update_secret "STRIPE_STUDIO_PRICE_ID" "${STRIPE_STUDIO_PRICE_ID}" "Stripe Studio Plan Price ID"

echo ""
echo "✅ All Stripe secrets configured!"
echo ""
echo "📋 Summary:"
echo "   - STRIPE_SECRET_KEY: ✅"
if [ -n "${STRIPE_WEBHOOK_SECRET}" ]; then
  echo "   - STRIPE_WEBHOOK_SECRET: ✅"
else
  echo "   - STRIPE_WEBHOOK_SECRET: ⏭️  (add after webhook setup)"
fi
echo "   - STRIPE_PRO_PRICE_ID: ✅"
echo "   - STRIPE_STUDIO_PRICE_ID: ✅"
echo ""
echo "Next steps:"
echo "1. Configure webhook in Stripe Dashboard"
echo "2. Add webhook secret if not done above"
echo "3. Deploy to Cloud Run with secrets referenced"

