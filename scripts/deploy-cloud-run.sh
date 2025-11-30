#!/bin/bash
# Quick deployment script for Cloud Run
# Usage: ./scripts/deploy-cloud-run.sh [VERSION]

set -e

# Configuration (update these values)
PROJECT_ID="${GCP_PROJECT_ID:-your-project-id}"
REGION="${GCP_REGION:-us-central1}"
REPO_NAME="avatar-forge-repo"
SERVICE_NAME="avatar-forge"
SERVICE_ACCOUNT="cloud-run-sa@${PROJECT_ID}.iam.gserviceaccount.com"

# Get version from argument or use timestamp
VERSION="${1:-$(date +%Y%m%d-%H%M%S)}"
IMAGE_NAME="${REGION}-docker.pkg.dev/${PROJECT_ID}/${REPO_NAME}/avatar-forge:${VERSION}"

echo "🚀 Deploying Avatar Forge to Cloud Run"
echo "Project: ${PROJECT_ID}"
echo "Region: ${REGION}"
echo "Version: ${VERSION}"
echo ""

# Build Docker image
echo "📦 Building Docker image..."
docker build -t "${IMAGE_NAME}" .

# Push to Artifact Registry
echo "⬆️  Pushing image to Artifact Registry..."
docker push "${IMAGE_NAME}"

# Deploy to Cloud Run
echo "🚀 Deploying to Cloud Run..."
gcloud run deploy "${SERVICE_NAME}" \
  --image "${IMAGE_NAME}" \
  --platform managed \
  --region "${REGION}" \
  --allow-unauthenticated \
  --service-account "${SERVICE_ACCOUNT}" \
  --memory 2Gi \
  --cpu 2 \
  --timeout 300 \
  --min-instances 0 \
  --max-instances 10 \
  --set-env-vars "NEXT_PUBLIC_APP_URL=https://${SERVICE_NAME}-XXXXX.run.app" \
  --set-secrets "SUPABASE_SERVICE_ROLE_KEY=SUPABASE_SERVICE_ROLE_KEY:latest,GEMINI_API_KEY=GEMINI_API_KEY:latest,STRIPE_SECRET_KEY=STRIPE_SECRET_KEY:latest,STRIPE_WEBHOOK_SECRET=STRIPE_WEBHOOK_SECRET:latest"

echo ""
echo "✅ Deployment complete!"
echo "Service URL: https://${SERVICE_NAME}-XXXXX.run.app"
echo ""
echo "To view logs:"
echo "gcloud run services logs read ${SERVICE_NAME} --region ${REGION}"

