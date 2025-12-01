#!/bin/bash
# Update NEXT_PUBLIC_APP_URL environment variable on Cloud Run
# Usage: ./scripts/update-app-url.sh [REGION] [SERVICE_NAME]

set -e

# Configuration
REGION="${1:-${GCP_REGION:-us-central1}}"
SERVICE_NAME="${2:-avatar-forge}"
NEW_APP_URL="https://dreambeesart.com"

echo "🔄 Updating NEXT_PUBLIC_APP_URL on Cloud Run"
echo "Service: ${SERVICE_NAME}"
echo "Region: ${REGION}"
echo "New URL: ${NEW_APP_URL}"
echo ""

# Check if service exists
if ! gcloud run services describe "${SERVICE_NAME}" --region="${REGION}" &>/dev/null; then
  echo "❌ Error: Service '${SERVICE_NAME}' not found in region '${REGION}'"
  echo ""
  echo "Available services:"
  gcloud run services list --format="table(metadata.name,status.url)" 2>/dev/null || echo "  (none found)"
  exit 1
fi

# Get current configuration
echo "📋 Current service configuration:"
CURRENT_URL=$(gcloud run services describe "${SERVICE_NAME}" --region="${REGION}" --format="value(status.url)" 2>/dev/null || echo "")
echo "  Service URL: ${CURRENT_URL}"
echo ""

# Update the environment variable
echo "⚙️  Updating NEXT_PUBLIC_APP_URL to ${NEW_APP_URL}..."
gcloud run services update "${SERVICE_NAME}" \
  --region="${REGION}" \
  --update-env-vars "NEXT_PUBLIC_APP_URL=${NEW_APP_URL}"

if [ $? -eq 0 ]; then
  echo ""
  echo "✅ Successfully updated NEXT_PUBLIC_APP_URL!"
  echo ""
  echo "📋 Updated configuration:"
  echo "  NEXT_PUBLIC_APP_URL: ${NEW_APP_URL}"
  echo ""
  echo "🔍 Verify the update:"
  echo "  gcloud run services describe ${SERVICE_NAME} --region=${REGION} --format='value(spec.template.spec.containers[0].env)'"
  echo ""
  echo "⚠️  Note: The service will restart with the new environment variable."
  echo "    This may cause a brief downtime during the update."
else
  echo ""
  echo "❌ Failed to update environment variable"
  exit 1
fi

