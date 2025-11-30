#!/bin/bash
# Helper script to add remaining secrets to Secret Manager
# Usage: ./scripts/add-remaining-secrets.sh

set -e

PROJECT_ID="${GCP_PROJECT_ID:-eggplays}"
SERVICE_ACCOUNT="cloud-run-sa@${PROJECT_ID}.iam.gserviceaccount.com"

echo "🔐 Adding Remaining Secrets to Secret Manager"
echo "Project: ${PROJECT_ID}"
echo ""

# Function to create or update secret
add_secret() {
  local SECRET_NAME=$1
  local DESCRIPTION=$2
  local EXAMPLE=$3

  if gcloud secrets describe "${SECRET_NAME}" &>/dev/null; then
    echo "✅ ${SECRET_NAME} already exists"
    read -p "Update it? (y/n): " UPDATE
    if [ "${UPDATE}" != "y" ] && [ "${UPDATE}" != "Y" ]; then
      return
    fi
  fi

  echo ""
  echo "Adding: ${SECRET_NAME}"
  echo "Description: ${DESCRIPTION}"
  if [ -n "${EXAMPLE}" ]; then
    echo "Example: ${EXAMPLE}"
  fi
  read -sp "Enter value: " SECRET_VALUE
  echo ""

  if [ -z "${SECRET_VALUE}" ]; then
    echo "⏭️  Skipping ${SECRET_NAME} (empty)"
    return
  fi

  if gcloud secrets describe "${SECRET_NAME}" &>/dev/null; then
    echo -n "${SECRET_VALUE}" | gcloud secrets versions add "${SECRET_NAME}" --data-file=-
    echo "✅ Updated ${SECRET_NAME}"
  else
    echo -n "${SECRET_VALUE}" | gcloud secrets create "${SECRET_NAME}" \
      --data-file=- \
      --replication-policy="automatic" \
      --labels="app=avatar-forge"
    echo "✅ Created ${SECRET_NAME}"
  fi

  # Grant service account access
  gcloud secrets add-iam-policy-binding "${SECRET_NAME}" \
    --member="serviceAccount:${SERVICE_ACCOUNT}" \
    --role="roles/secretmanager.secretAccessor" \
    --quiet || true

  echo ""
}

echo "This script will help you add the remaining secrets."
echo "You can skip any secret by pressing Enter (empty value)."
echo ""

# Add secrets
add_secret "STRIPE_SECRET_KEY" "Stripe API Secret Key (Live Mode)" "sk_live_..."
add_secret "STRIPE_WEBHOOK_SECRET" "Stripe Webhook Signing Secret" "whsec_... (get from Stripe Dashboard after webhook setup)"
add_secret "SUPABASE_SERVICE_ROLE_KEY" "Supabase Service Role Key" "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
add_secret "GEMINI_API_KEY" "Google Gemini API Key" "AIza..."

echo ""
echo "✅ Done!"
echo ""
echo "📋 Summary of all secrets:"
gcloud secrets list --format="table(name)" --filter="labels.app=avatar-forge OR name:STRIPE OR name:SUPABASE OR name:GEMINI" 2>/dev/null | grep -v "^NAME" | while read secret; do
  if [ -n "${secret}" ]; then
    echo "   ✅ ${secret}"
  fi
done

echo ""
echo "Next steps:"
echo "1. Configure Stripe webhook (get webhook secret)"
echo "2. Deploy to Cloud Run: ./scripts/deploy-cloud-run.sh"

