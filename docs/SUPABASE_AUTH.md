# Supabase Authentication Configuration

**Last Updated**: December 2024  
**Project**: dreambeesart.com

---

## Overview

This document outlines the Supabase authentication configuration for the Avatar Forge application. It includes site URLs, redirect URLs, and authentication provider settings.

---

## Site Configuration

### Site URL

**Production Site URL**: `dreambeesart.com`

This is the default redirect URL used when:
- A redirect URL is not specified
- The redirect URL doesn't match one from the allow list

**Note**: This value is also exposed as a template variable in email templates. Wildcards cannot be used for the Site URL.

---

## Redirect URLs

Redirect URLs that auth providers are permitted to redirect to post authentication.

### Current Configuration

| URL | Environment | Notes |
|-----|-------------|-------|
| `localhost:3000` | Development | Local development server |
| `dreambeesart.com` | Production | Primary production domain (via Site URL) |

### Wildcard Support

Wildcards are allowed in Redirect URLs. Examples:
- `https://*.domain.com` - Matches all subdomains
- `https://*.dreambeesart.com/*` - Matches all paths on subdomains

### Adding New Redirect URLs

To add a new redirect URL:

1. Go to Supabase Dashboard → Authentication → URL Configuration
2. Click "Add URL" in the Redirect URLs section
3. Enter the full URL (e.g., `https://staging.dreambeesart.com`)
4. Click "Save changes"

**Important**: Always include the protocol (`http://` or `https://`) and ensure the URL matches exactly what your application uses.

---

## Recommended Redirect URLs

### Development
- `http://localhost:3000`
- `http://localhost:3001` (if using alternate port)
- `http://127.0.0.1:3000`

### Staging (if applicable)
- `https://staging.dreambeesart.com`
- `https://*.staging.dreambeesart.com` (wildcard for all staging subdomains)

### Production
- `https://dreambeesart.com`
- `https://www.dreambeesart.com` (if using www subdomain)
- `https://*.dreambeesart.com` (wildcard for all subdomains)

### Cloud Run (if applicable)
- `https://avatar-forge-XXXXX.run.app` (your Cloud Run service URL)

---

## Authentication Callback URLs

### OAuth Callbacks

When configuring OAuth providers (Google, GitHub, etc.), use these callback URLs:

**Format**: `https://[YOUR_PROJECT_REF].supabase.co/auth/v1/callback`

**Example**: `https://vpwlqxggimoddzkzucel.supabase.co/auth/v1/callback`

### Application Callback Routes

The application handles authentication callbacks at:

- **Route**: `/api/auth/callback`
- **File**: `app/(auth)/callback/route.ts`

This route processes the authentication callback from Supabase and redirects users appropriately.

---

## Email Templates

The Site URL (`dreambeesart.com`) is available as a template variable in email templates:

- **Variable**: `{{ .SiteURL }}`
- **Value**: `dreambeesart.com`

Use this in email templates for:
- Password reset links
- Email confirmation links
- Magic link emails
- Other authentication-related emails

---

## Security Considerations

### Redirect URL Validation

Supabase validates redirect URLs to prevent:
- Open redirect vulnerabilities
- Unauthorized redirects to malicious sites
- Phishing attacks

**Best Practices**:
1. Only add URLs you control
2. Use specific URLs instead of wildcards when possible
3. Regularly review and remove unused redirect URLs
4. Never add redirect URLs for external domains you don't own

### Environment-Specific URLs

- **Development**: Use `localhost` URLs
- **Staging**: Use staging-specific domains
- **Production**: Use production domains only

Never use production URLs in development redirect lists.

---

## Configuration Checklist

### Initial Setup
- [x] Site URL configured: `dreambeesart.com`
- [x] Development redirect URL added: `localhost:3000`
- [ ] Production redirect URLs added (if different from Site URL)
- [ ] Staging redirect URLs added (if applicable)
- [ ] Cloud Run redirect URLs added (if applicable)

### OAuth Providers (Hidden in Test Environments)
- [ ] Google OAuth configured (if used) - **Hidden when `NEXT_PUBLIC_ENABLE_OAUTH=false`**
- [ ] GitHub OAuth configured (if used) - **Hidden when `NEXT_PUBLIC_ENABLE_OAUTH=false`**
- [ ] Other OAuth providers configured
- [ ] Callback URLs verified for each provider

**Note**: OAuth buttons are conditionally rendered based on `NEXT_PUBLIC_ENABLE_OAUTH` environment variable. Set to `false` to hide OAuth options in test environments.

### Email Configuration
- [ ] Email templates updated with Site URL variable
- [ ] SMTP settings configured (if using custom SMTP)
- [ ] Email confirmation flow tested
- [ ] Password reset flow tested

---

## Troubleshooting

### Common Issues

#### "Redirect URL not allowed"
**Problem**: User sees error after authentication attempt.

**Solution**: 
1. Check that the redirect URL is in the allow list
2. Ensure the URL matches exactly (including protocol, port, path)
3. For development, ensure `localhost:3000` is in the list

#### "Invalid redirect URL"
**Problem**: Application redirects fail.

**Solution**:
1. Verify Site URL is set correctly
2. Check that redirect URLs include protocol (`http://` or `https://`)
3. Ensure no trailing slashes unless required
4. Verify wildcard patterns are correct

#### Email Links Not Working
**Problem**: Links in authentication emails don't work.

**Solution**:
1. Verify Site URL is set correctly
2. Check email template uses `{{ .SiteURL }}` variable
3. Ensure redirect URLs include the callback path
4. Test email links in different environments

---

## Related Documentation

- [Supabase Auth Documentation](https://supabase.com/docs/guides/auth)
- [Supabase Redirect URLs Guide](https://supabase.com/docs/guides/auth/redirect-urls)
- [OAuth Provider Setup](https://supabase.com/docs/guides/auth/social-login)

---

## Current Configuration Summary

**Site URL**: `dreambeesart.com`  
**Total Redirect URLs**: 1  
**Redirect URLs**:
- `localhost:3000` (Development)

**Last Updated**: December 2024

---

## Notes

- The Site URL serves as the default redirect URL when no specific redirect is provided
- Wildcards can be used in Redirect URLs but not in Site URL
- All redirect URLs must include the protocol (`http://` or `https://`)
- The configuration is environment-agnostic; use environment variables in code to handle different URLs

