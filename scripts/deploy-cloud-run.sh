#!/bin/bash
# Quick deployment script for Cloud Run
# Usage: ./scripts/deploy-cloud-run.sh [VERSION] [PROJECT_ID] [REGION]

set -e

# Configuration (update these values or set via environment variables)
PROJECT_ID="${2:-${GCP_PROJECT_ID:-your-project-id}}"
REGION="${3:-${GCP_REGION:-us-central1}}"
REPO_NAME="avatar-forge-repo"
SERVICE_NAME="avatar-forge"
SERVICE_ACCOUNT="cloud-run-sa@${PROJECT_ID}.iam.gserviceaccount.com"

# Get version from argument or use timestamp
VERSION="${1:-$(date +%Y%m%d-%H%M%S)}"
IMAGE_NAME="${REGION}-docker.pkg.dev/${PROJECT_ID}/${REPO_NAME}/avatar-forge:${VERSION}"

# Prompt for required environment variables if not set
if [ -z "${NEXT_PUBLIC_SUPABASE_URL}" ]; then
  read -p "Enter NEXT_PUBLIC_SUPABASE_URL: " NEXT_PUBLIC_SUPABASE_URL
fi

if [ -z "${NEXT_PUBLIC_SUPABASE_ANON_KEY}" ]; then
  read -sp "Enter NEXT_PUBLIC_SUPABASE_ANON_KEY: " NEXT_PUBLIC_SUPABASE_ANON_KEY
  echo ""
fi

if [ -z "${NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY}" ]; then
  read -p "Enter NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY (pk_live_...): " NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
fi

if [ -z "${NEXT_PUBLIC_APP_URL}" ]; then
  # Try to get the actual service URL if service exists
  if gcloud run services describe "${SERVICE_NAME}" --region="${REGION}" --format="value(status.url)" &>/dev/null; then
    NEXT_PUBLIC_APP_URL=$(gcloud run services describe "${SERVICE_NAME}" --region="${REGION}" --format="value(status.url)")
    echo "Using existing service URL: ${NEXT_PUBLIC_APP_URL}"
  else
    read -p "Enter NEXT_PUBLIC_APP_URL (or leave empty to set after deployment): " NEXT_PUBLIC_APP_URL
  fi
fi

# Set default if still empty
NEXT_PUBLIC_APP_URL="${NEXT_PUBLIC_APP_URL:-https://${SERVICE_NAME}-XXXXX.run.app}"

echo "🚀 Deploying Avatar Forge to Cloud Run"
echo "Project: ${PROJECT_ID}"
echo "Region: ${REGION}"
echo "Version: ${VERSION}"
echo "Service URL: ${NEXT_PUBLIC_APP_URL}"
echo ""

# Build Docker image for linux/amd64 (required for Cloud Run)
echo "📦 Building Docker image for linux/amd64..."
docker buildx build --platform linux/amd64 \
  --build-arg NEXT_PUBLIC_SUPABASE_URL="${NEXT_PUBLIC_SUPABASE_URL}" \
  --build-arg NEXT_PUBLIC_SUPABASE_ANON_KEY="${NEXT_PUBLIC_SUPABASE_ANON_KEY}" \
  --build-arg NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY="${NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY}" \
  --build-arg NEXT_PUBLIC_APP_URL="${NEXT_PUBLIC_APP_URL}" \
  -t "${IMAGE_NAME}" \
  --load .

# Push to Artifact Registry
echo "⬆️  Pushing image to Artifact Registry..."
docker push "${IMAGE_NAME}"

# Prepare environment variables
ENV_VARS="NEXT_PUBLIC_APP_URL=${NEXT_PUBLIC_APP_URL},NEXT_PUBLIC_SUPABASE_URL=${NEXT_PUBLIC_SUPABASE_URL},NEXT_PUBLIC_SUPABASE_ANON_KEY=${NEXT_PUBLIC_SUPABASE_ANON_KEY},NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=${NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY}"

# Add optional environment variables if set
if [ -n "${NEXT_PUBLIC_SOLANA_NETWORK}" ]; then
  ENV_VARS="${ENV_VARS},NEXT_PUBLIC_SOLANA_NETWORK=${NEXT_PUBLIC_SOLANA_NETWORK}"
fi

# Prepare secrets (all Stripe secrets included)
SECRETS="SUPABASE_SERVICE_ROLE_KEY=SUPABASE_SERVICE_ROLE_KEY:latest,GEMINI_API_KEY=GEMINI_API_KEY:latest,STRIPE_SECRET_KEY=STRIPE_SECRET_KEY:latest,STRIPE_WEBHOOK_SECRET=STRIPE_WEBHOOK_SECRET:latest,STRIPE_PRO_PRICE_ID=STRIPE_PRO_PRICE_ID:latest,STRIPE_STUDIO_PRICE_ID=STRIPE_STUDIO_PRICE_ID:latest"

# Deploy to Cloud Run
echo "🚀 Deploying to Cloud Run..."
gcloud run deploy "${SERVICE_NAME}" \
  --image "${IMAGE_NAME}" \
  --platform managed \
  --region "${REGION}" \
  --allow-unauthenticated \
  --service-account "${SERVICE_ACCOUNT}" \
  --memory 4Gi \
  --cpu 2 \
  --timeout 300 \
  --concurrency 80 \
  --min-instances 0 \
  --max-instances 10 \
  --set-env-vars "${ENV_VARS}" \
  --set-secrets "${SECRETS}"

# Get the actual service URL
ACTUAL_URL=$(gcloud run services describe "${SERVICE_NAME}" --region="${REGION}" --format="value(status.url)")

echo ""
echo "✅ Deployment complete!"
echo "Service URL: ${ACTUAL_URL}"
echo ""
echo "⚠️  Important: Update NEXT_PUBLIC_APP_URL if it changed:"
echo "   gcloud run services update ${SERVICE_NAME} --region=${REGION} --set-env-vars NEXT_PUBLIC_APP_URL=${ACTUAL_URL}"
echo ""
echo "📋 Next steps:"
echo "1. Update Stripe webhook endpoint to: ${ACTUAL_URL}/api/webhooks/stripe"
echo "2. Test the deployment: curl ${ACTUAL_URL}/api/health"
echo "3. View logs: gcloud run services logs read ${SERVICE_NAME} --region ${REGION}"
echo ""

