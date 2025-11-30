# Domain Setup Complete - dreambeesart.com

**Date**: November 30, 2024  
**Status**: ✅ Domain Mapping Created  
**Next**: Configure DNS Records

---

## ✅ Completed Steps

1. ✅ Domain verified in Google Cloud
2. ✅ Domain mapping created for Cloud Run service
3. ✅ Environment variable `NEXT_PUBLIC_APP_URL` updated to `https://dreambeesart.com`

---

## 📋 DNS Records Required

**Add these DNS records to your domain registrar for `dreambeesart.com`:**

### A Records (IPv4)
```
Type: A
Name: @ (or root/blank)
Value: 216.239.32.21
Value: 216.239.34.21
Value: 216.239.36.21
Value: 216.239.38.21
```

### AAAA Records (IPv6)
```
Type: AAAA
Name: @ (or root/blank)
Value: 2001:4860:4802:32::15
Value: 2001:4860:4802:34::15
Value: 2001:4860:4802:36::15
Value: 2001:4860:4802:38::15
```

**Note**: Some DNS providers allow multiple values in a single record, while others require separate records for each value.

---

## ⏱️ Timeline

After adding DNS records:
- **DNS Propagation**: 15 minutes to 48 hours (usually 15-60 minutes)
- **SSL Certificate**: 15 minutes to 24 hours (usually 15-30 minutes after DNS propagates)

---

## 🔍 Check Status

### Check DNS Propagation

```bash
# Check A records
dig dreambeesart.com A

# Check AAAA records
dig dreambeesart.com AAAA
```

### Check Domain Mapping Status

```bash
gcloud beta run domain-mappings list --region=us-central1
```

Look for:
- `DomainRoutable: True` - DNS is configured correctly
- `CertificateProvisioned: True` - SSL certificate is ready
- `Ready: True` - Domain is fully configured

### Test Domain

Once DNS propagates and certificate is provisioned:

```bash
curl https://dreambeesart.com/api/health
```

---

## 📝 Remaining Configuration Steps

### 1. Update Supabase Redirect URLs

1. Go to [Supabase Dashboard](https://supabase.com/dashboard)
2. Select your project
3. Navigate to **Authentication → URL Configuration**
4. Add to **Redirect URLs**:
   - `https://dreambeesart.com/auth/callback`
   - `https://dreambeesart.com/**`
5. Update **Site URL** to: `https://dreambeesart.com`
6. Save changes

### 2. Update Stripe Webhook

1. Go to [Stripe Dashboard → Webhooks](https://dashboard.stripe.com/webhooks)
2. Edit your existing webhook endpoint
3. Update **Endpoint URL** to: `https://dreambeesart.com/api/webhooks/stripe`
4. Save changes

**Note**: The webhook secret doesn't need to change, but verify it's working after the update.

### 3. Test All Endpoints

After DNS and certificate are ready, test:

```bash
# Health check
curl https://dreambeesart.com/api/health

# Homepage
curl -I https://dreambeesart.com

# Verify SSL
openssl s_client -connect dreambeesart.com:443 -servername dreambeesart.com
```

---

## 🔄 Current Service URLs

- **Custom Domain**: `https://dreambeesart.com` (pending DNS)
- **Cloud Run URL**: `https://avatar-forge-ko73eq7jya-uc.a.run.app` (still active)

Both URLs will work once DNS is configured.

---

## 🐛 Troubleshooting

### Domain Not Working

1. **Check DNS propagation**:
   ```bash
   dig dreambeesart.com A
   ```
   Should return the A records above.

2. **Check mapping status**:
   ```bash
   gcloud beta run domain-mappings list --region=us-central1
   ```

3. **Check SSL certificate**:
   Wait up to 24 hours for certificate provisioning after DNS propagates.

### Certificate Not Provisioned

- Ensure DNS records are correctly configured
- Wait up to 24 hours
- Check mapping status for errors

### 404 Errors

- Verify service name is correct: `avatar-forge`
- Check service is deployed and running
- Verify region matches: `us-central1`

---

## 📊 Current Status

```
Domain: dreambeesart.com
Mapping: ✅ Created
DNS: ⏳ Pending (add records above)
Certificate: ⏳ Pending (after DNS)
Service: ✅ Running
Environment: ✅ Updated
```

---

## Quick Commands

```bash
# Check domain mapping status
gcloud beta run domain-mappings list --region=us-central1

# Check DNS propagation
dig dreambeesart.com A

# Test domain (after DNS propagates)
curl https://dreambeesart.com/api/health

# View service logs
gcloud run services logs tail avatar-forge --region us-central1
```

---

**Last Updated**: November 30, 2024  
**Next Action**: Add DNS records to your domain registrar

