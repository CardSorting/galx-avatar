# Custom Domain Setup for dreambeesart.com

**Last Updated**: November 2024  
**Service**: avatar-forge  
**Region**: us-central1

---

## Overview

This guide walks you through setting up `dreambeesart.com` as a custom domain for your Cloud Run service.

---

## Prerequisites

- Domain `dreambeesart.com` registered and DNS managed
- Access to domain registrar's DNS settings
- Google Cloud project with Cloud Run service deployed

---

## Step 1: Verify Domain Ownership

Before mapping a custom domain to Cloud Run, you must verify domain ownership in Google Cloud.

### Option A: Google Search Console (Recommended)

1. Go to [Google Search Console](https://search.google.com/search-console)
2. Click **"Add Property"**
3. Select **"Domain"** property type
4. Enter: `dreambeesart.com`
5. Choose verification method:
   - **DNS Record** (Recommended): Add a TXT record to your DNS
   - **HTML File**: Upload an HTML file to your web server
   - **HTML Tag**: Add a meta tag to your homepage
6. Complete verification

### Option B: Google Cloud Console

1. Go to [Google Cloud Console - Domains](https://console.cloud.google.com/domains)
2. Click **"Verify Domain"**
3. Enter: `dreambeesart.com`
4. Follow the verification steps

### Verify Domain is Verified

```bash
gcloud domains list-user-verified
```

You should see `dreambeesart.com` in the list.

---

## Step 2: Create Domain Mapping

Once the domain is verified, create the mapping:

### Using the Script

```bash
./scripts/setup-custom-domain.sh dreambeesart.com
```

### Manual Command

```bash
gcloud beta run domain-mappings create \
  --service=avatar-forge \
  --domain=dreambeesart.com \
  --region=us-central1
```

---

## Step 3: Configure DNS Records

After creating the mapping, Google Cloud will provide DNS records to add to your domain registrar.

### Get DNS Records

```bash
gcloud beta run domain-mappings describe dreambeesart.com \
  --region=us-central1 \
  --format="get(status.resourceRecords)"
```

### Add Records to Your DNS

Add the provided A and AAAA records to your domain's DNS settings at your registrar:

**Example DNS Records:**
```
Type    Name    Value
A       @       34.143.78.2
AAAA    @       2600:1901:81d4:200::
```

**Common DNS Providers:**
- **Cloudflare**: DNS → Records → Add record
- **Google Domains**: DNS → Custom records → Add
- **Namecheap**: Advanced DNS → Add new record
- **GoDaddy**: DNS Management → Add record

---

## Step 4: Wait for Propagation

- **DNS Propagation**: 15 minutes to 48 hours (usually 15-60 minutes)
- **SSL Certificate**: 15 minutes to 24 hours (usually 15-30 minutes)

### Check DNS Propagation

```bash
# Check A record
dig dreambeesart.com A

# Check AAAA record
dig dreambeesart.com AAAA
```

### Check Mapping Status

```bash
gcloud beta run domain-mappings describe dreambeesart.com \
  --region=us-central1 \
  --format="yaml(status)"
```

Look for:
- `DomainRoutable: True` - DNS is configured correctly
- `CertificateProvisioned: True` - SSL certificate is ready
- `Ready: True` - Domain is fully configured

---

## Step 5: Update Environment Variables

After the domain is active, update the `NEXT_PUBLIC_APP_URL`:

```bash
gcloud run services update avatar-forge \
  --region=us-central1 \
  --set-env-vars NEXT_PUBLIC_APP_URL=https://dreambeesart.com
```

---

## Step 6: Update Supabase Redirect URLs

Add the new domain to Supabase allowed redirect URLs:

1. Go to [Supabase Dashboard](https://supabase.com/dashboard)
2. Select your project
3. Go to **Authentication → URL Configuration**
4. Add to **Redirect URLs**:
   - `https://dreambeesart.com/auth/callback`
   - `https://dreambeesart.com/**`

---

## Step 7: Update Stripe Webhook

Update your Stripe webhook endpoint:

1. Go to [Stripe Dashboard → Webhooks](https://dashboard.stripe.com/webhooks)
2. Edit your webhook endpoint
3. Update URL to: `https://dreambeesart.com/api/webhooks/stripe`
4. Save changes

---

## Testing

### Test Health Endpoint

```bash
curl https://dreambeesart.com/api/health
```

### Test SSL Certificate

```bash
curl -I https://dreambeesart.com
```

Should return `200 OK` with valid SSL certificate.

---

## Troubleshooting

### Domain Not Verified

**Error**: `The provided domain does not appear to be verified`

**Solution**: Complete Step 1 (Domain Verification) first.

### DNS Not Propagated

**Symptom**: Domain mapping shows `DomainRoutable: False`

**Solution**: 
- Verify DNS records are correct
- Wait for DNS propagation (can take up to 48 hours)
- Check DNS with `dig` or `nslookup`

### SSL Certificate Not Provisioned

**Symptom**: `CertificateProvisioned: False`

**Solution**:
- Ensure DNS is correctly configured
- Wait up to 24 hours for certificate provisioning
- Check that domain is verified

### 404 Not Found

**Symptom**: Domain works but returns 404

**Solution**:
- Verify service name is correct
- Check that service is deployed and running
- Verify region matches

---

## Current Status

**Service**: avatar-forge  
**Current URL**: https://avatar-forge-ko73eq7jya-uc.a.run.app  
**Target Domain**: dreambeesart.com  
**Status**: ⚠️ Domain verification required

---

## Quick Reference

```bash
# List verified domains
gcloud domains list-user-verified

# Create domain mapping
gcloud beta run domain-mappings create \
  --service=avatar-forge \
  --domain=dreambeesart.com \
  --region=us-central1

# Check mapping status
gcloud beta run domain-mappings describe dreambeesart.com \
  --region=us-central1

# List all mappings
gcloud beta run domain-mappings list --region=us-central1

# Delete mapping (if needed)
gcloud beta run domain-mappings delete dreambeesart.com \
  --region=us-central1
```

---

**Last Updated**: November 2024  
**Next Steps**: Verify domain ownership, then run `./scripts/setup-custom-domain.sh`

