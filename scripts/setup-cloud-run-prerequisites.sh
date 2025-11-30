#!/bin/bash
# Setup Cloud Run prerequisites (APIs, service account, Artifact Registry)
# Usage: ./scripts/setup-cloud-run-prerequisites.sh [PROJECT_ID] [REGION]

set -e

# Configuration
PROJECT_ID="${1:-${GCP_PROJECT_ID:-your-project-id}}"
REGION="${2:-${GCP_REGION:-us-central1}}"
SERVICE_ACCOUNT_NAME="cloud-run-sa"
SERVICE_ACCOUNT="${SERVICE_ACCOUNT_NAME}@${PROJECT_ID}.iam.gserviceaccount.com"
REPO_NAME="avatar-forge-repo"

echo "🚀 Setting up Cloud Run prerequisites"
echo "Project: ${PROJECT_ID}"
echo "Region: ${REGION}"
echo ""

# Set the project
gcloud config set project "${PROJECT_ID}"

# Enable required APIs
echo "📡 Enabling required APIs..."
gcloud services enable \
  run.googleapis.com \
  cloudbuild.googleapis.com \
  artifactregistry.googleapis.com \
  secretmanager.googleapis.com \
  logging.googleapis.com \
  monitoring.googleapis.com \
  --quiet

echo "✅ APIs enabled"
echo ""

# Create service account if it doesn't exist
if ! gcloud iam service-accounts describe "${SERVICE_ACCOUNT}" &>/dev/null; then
  echo "👤 Creating service account: ${SERVICE_ACCOUNT_NAME}"
  gcloud iam service-accounts create "${SERVICE_ACCOUNT_NAME}" \
    --display-name="Cloud Run Service Account for Avatar Forge" \
    --description="Service account for Avatar Forge Cloud Run service" \
    --quiet
  echo "✅ Service account created"
else
  echo "✅ Service account already exists: ${SERVICE_ACCOUNT}"
fi
echo ""

# Grant necessary roles to service account
echo "🔑 Granting roles to service account..."
ROLES=(
  "roles/run.invoker"
  "roles/secretmanager.secretAccessor"
  "roles/logging.logWriter"
  "roles/monitoring.metricWriter"
)

for ROLE in "${ROLES[@]}"; do
  echo "   Granting ${ROLE}..."
  gcloud projects add-iam-policy-binding "${PROJECT_ID}" \
    --member="serviceAccount:${SERVICE_ACCOUNT}" \
    --role="${ROLE}" \
    --condition=None \
    --quiet || echo "   ⚠️  Role may already be granted"
done

echo "✅ Roles granted"
echo ""

# Create Artifact Registry repository if it doesn't exist
if ! gcloud artifacts repositories describe "${REPO_NAME}" --location="${REGION}" &>/dev/null; then
  echo "📦 Creating Artifact Registry repository: ${REPO_NAME}"
  gcloud artifacts repositories create "${REPO_NAME}" \
    --repository-format=docker \
    --location="${REGION}" \
    --description="Docker repository for Avatar Forge" \
    --quiet
  echo "✅ Artifact Registry repository created"
else
  echo "✅ Artifact Registry repository already exists: ${REPO_NAME}"
fi
echo ""

# Configure Docker authentication
echo "🐳 Configuring Docker authentication..."
gcloud auth configure-docker "${REGION}-docker.pkg.dev" --quiet
echo "✅ Docker authentication configured"
echo ""

echo "✅ All prerequisites set up!"
echo ""
echo "📋 Summary:"
echo "   - APIs enabled: ✅"
echo "   - Service account: ${SERVICE_ACCOUNT}"
echo "   - Artifact Registry: ${REPO_NAME} (${REGION})"
echo ""
echo "Next steps:"
echo "1. Run: ./scripts/setup-stripe-secrets.sh ${PROJECT_ID}"
echo "2. Run: ./scripts/deploy-cloud-run.sh"
echo ""

