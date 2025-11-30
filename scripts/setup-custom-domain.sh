#!/bin/bash
# Setup custom domain mapping for Cloud Run
# Usage: ./scripts/setup-custom-domain.sh [DOMAIN]

set -e

DOMAIN="${1:-dreambeesart.com}"
SERVICE_NAME="avatar-forge"
REGION="us-central1"
PROJECT_ID="${GCP_PROJECT_ID:-eggplays}"

echo "🌐 Setting up custom domain mapping"
echo "Domain: ${DOMAIN}"
echo "Service: ${SERVICE_NAME}"
echo "Region: ${REGION}"
echo ""

# Check if domain is verified
echo "📋 Checking domain verification status..."
VERIFIED_DOMAINS=$(gcloud domains list-user-verified --format="value(id)" 2>/dev/null || echo "")

if echo "$VERIFIED_DOMAINS" | grep -q "^${DOMAIN}$"; then
  echo "✅ Domain ${DOMAIN} is verified"
else
  echo "⚠️  Domain ${DOMAIN} is NOT verified"
  echo ""
  echo "You need to verify the domain first:"
  echo "1. Go to: https://search.google.com/search-console"
  echo "2. Add property: ${DOMAIN}"
  echo "3. Verify ownership (DNS TXT record or HTML file)"
  echo ""
  echo "Or verify via command:"
  echo "   gcloud domains verify ${DOMAIN}"
  echo ""
  read -p "Press Enter after verifying the domain, or Ctrl+C to cancel..."
fi

echo ""
echo "🔗 Creating domain mapping..."

# Create domain mapping
gcloud beta run domain-mappings create \
  --service="${SERVICE_NAME}" \
  --domain="${DOMAIN}" \
  --region="${REGION}" \
  2>&1 | tee /tmp/domain-mapping-output.txt

if [ ${PIPESTATUS[0]} -eq 0 ]; then
  echo ""
  echo "✅ Domain mapping created!"
  echo ""
  
  # Get DNS records
  echo "📋 DNS Configuration Required:"
  echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
  echo ""
  echo "Add the following DNS records to your domain registrar:"
  echo ""
  
  gcloud beta run domain-mappings describe "${DOMAIN}" \
    --region="${REGION}" \
    --format="get(status.resourceRecords)" 2>/dev/null | while IFS= read -r record; do
    if [ -n "$record" ]; then
      echo "  $record"
    fi
  done
  
  echo ""
  echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
  echo ""
  echo "📝 Next Steps:"
  echo "1. Add the DNS records above to your domain registrar"
  echo "2. Wait for DNS propagation (can take up to 48 hours, usually 15-60 minutes)"
  echo "3. SSL certificate will be provisioned automatically (15 minutes to 24 hours)"
  echo "4. Test: curl https://${DOMAIN}/api/health"
  echo ""
  echo "To check mapping status:"
  echo "   gcloud beta run domain-mappings describe ${DOMAIN} --region=${REGION}"
else
  echo ""
  echo "❌ Failed to create domain mapping"
  echo "Check the output above for details"
  exit 1
fi

