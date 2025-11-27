# Solana Wallet Authentication Setup

This guide explains how to enable and configure Sign in with Solana (SIWS) for your Supabase project.

## Overview

Sign in with Solana allows users to authenticate using their Solana wallet (e.g., Phantom, Solflare, Brave Wallet) following the EIP-4361 standard. This provides a seamless Web3 authentication experience without requiring email or password.

## Prerequisites

- A Supabase project
- Access to the Supabase Dashboard
- Users must have a Solana wallet browser extension installed (Phantom, Solflare, etc.)

## Step 1: Enable Web3 Authentication

### Option A: Enable via Supabase Dashboard (Recommended)

1. Navigate to your Supabase project dashboard: https://supabase.com/dashboard/project/vpwlqxggimoddzkzucel/auth/providers
2. Go to **Authentication** → **Providers**
3. Find the **Web3 Wallet** provider
4. Toggle it **ON** to enable
5. The Solana chain is enabled by default when Web3 Wallet is enabled

### Option B: Enable via Supabase CLI

If you're using Supabase CLI, add the following to your `supabase/config.toml`:

```toml
[auth.web3.solana]
enabled = true
```

### Verify Configuration

You can verify your project status using Supabase MCP tools or by checking the dashboard. The project should show as `ACTIVE_HEALTHY` status.

## Step 2: Configure Attack Protection

Since Web3 wallet accounts don't have email addresses or phone numbers, they can be easier to abuse. Configure protection measures:

### Rate Limits

**Via Dashboard:**
1. Navigate to: https://supabase.com/dashboard/project/vpwlqxggimoddzkzucel/auth/rate-limits
2. Go to **Authentication** → **Settings** → **Rate Limits**
3. Configure the maximum number of Web3 logins allowed per IP address
4. **Recommended**: Set to 30 logins per 5-minute interval per IP

**Via CLI:**
```toml
[auth.rate_limit]
# Number of Web3 logins that can be made in a 5 minute interval per IP address
web3 = 30
```

### CAPTCHA Protection (Recommended)

**Via Dashboard:**
1. Navigate to: https://supabase.com/dashboard/project/vpwlqxggimoddzkzucel/auth/providers
2. Go to **Authentication** → **Settings** → **CAPTCHA Protection**
3. Enable CAPTCHA
4. Select your preferred provider (hCaptcha, reCAPTCHA, Cloudflare Turnstile, etc.)
5. Add your CAPTCHA secret key

**Via CLI:**
```toml
[auth.captcha]
enabled = true
provider = "hcaptcha"  # or "recaptcha" or "turnstile"
secret = "your-captcha-secret-key"
```

**Note**: You can check for security recommendations using Supabase Security Advisor in the dashboard or via MCP tools.

## Step 3: Configure Redirect URLs

To prevent unauthorized applications from using your Supabase project:

**Via Dashboard:**
1. Navigate to: https://supabase.com/dashboard/project/vpwlqxggimoddzkzucel/auth/url-configuration
2. Go to **Authentication** → **Settings** → **Redirect URLs**
3. Add your application's sign-in URL(s):
   - `https://yourdomain.com/login/` (note the trailing slash)
   - `https://yourdomain.com/signup/`
   - `https://yourdomain.com/callback` (for OAuth callbacks)
   - Or use a glob pattern: `https://yourdomain.com/**`

**Important**: 
- The trailing slash matters for exact matches
- Glob patterns allow multiple routes under a domain
- This ensures that signed messages are only accepted from your registered domains
- Many wallet applications will warn users if the message doesn't come from a registered domain

## Step 4: Verify Configuration Using Supabase MCP

You can verify your project configuration programmatically using Supabase MCP tools. The project information has been retrieved:

### Current Project Status

- **Project ID**: `vpwlqxggimoddzkzucel`
- **Project Name**: `dreambeesart`
- **Status**: `ACTIVE_HEALTHY` ✅
- **Region**: `us-west-2`
- **Database**: PostgreSQL 17.6.1

### Security Advisor Check

The security advisor has been checked and recommends:
- ⚠️ **Leaked Password Protection**: Currently disabled - consider enabling for enhanced security
- Review all security recommendations in the dashboard

### Verify Auth Configuration

**Note**: Auth provider settings (Web3 Wallet, rate limits, CAPTCHA, redirect URLs) must be configured via the Supabase Dashboard as they are not available through the MCP API. However, you can:

1. ✅ Check project status using MCP tools
2. ✅ Review security advisor recommendations
3. ✅ Verify database connectivity
4. ⚠️ Configure auth settings manually in dashboard (see links below)
5. ✅ Test the authentication flow with a Solana wallet

### Verification Script

A verification script is available at `scripts/verify-solana-auth.ts` that provides:
- Configuration checklist with direct dashboard links
- Project status verification
- Security recommendations

Run it with:
```bash
npx tsx scripts/verify-solana-auth.ts
```

## Step 5: Verify Implementation

The application code has been updated to support Solana wallet authentication:

- **Hook**: `hooks/use-solana-wallet.ts` - Manages wallet connection and authentication
- **Login Page**: `app/(auth)/login/page.tsx` - Includes Solana wallet sign-in button
- **Signup Page**: `app/(auth)/signup/page.tsx` - Includes Solana wallet sign-up button

### How It Works

1. User clicks "Continue with Solana" or "Sign up with Solana"
2. The hook detects if a Solana wallet is installed
3. If installed, it prompts the user to connect their wallet
4. Once connected, it calls `supabase.auth.signInWithWeb3()` with:
   - `chain: 'solana'`
   - `statement`: Terms of Service acceptance message
   - `wallet`: The connected wallet object
5. The wallet prompts the user to sign a message
6. Supabase validates the signature and creates/authenticates the user
7. User is redirected to the dashboard

## Supported Wallets

The implementation supports:
- **Phantom** (via `window.solana` or `window.phantom.solana`)
- **Solflare** (via `window.solana`)
- **Brave Wallet** (via `window.braveSolana`)
- Any wallet that implements the standard Solana wallet interface

## User Experience

- The Solana wallet button only appears if a wallet extension is detected
- Users without a wallet installed won't see the option
- The button uses Solana's brand colors (purple to green gradient)
- Loading states are handled during wallet connection and authentication

## Security Considerations

1. **Rate Limiting**: Configured to prevent abuse
2. **CAPTCHA**: Recommended for additional protection
3. **Redirect URLs**: Prevents unauthorized use
4. **Message Signing**: Uses EIP-4361 standard for secure authentication
5. **No Email/Phone**: Web3 accounts don't have traditional identifiers, making them harder to correlate with real identities

## Troubleshooting

### Wallet Not Detected
- Ensure the user has a Solana wallet extension installed
- Check browser console for errors
- Verify the wallet is unlocked and ready

### Authentication Fails
- Check Supabase dashboard logs
- Verify Web3 Wallet provider is enabled
- Ensure redirect URLs are configured correctly
- Check that the statement message matches your Terms of Service

### Rate Limit Errors
- Adjust rate limits in Supabase dashboard
- Consider implementing CAPTCHA for additional protection

## Additional Resources

- [Supabase Web3 Auth Documentation](https://supabase.com/docs/guides/auth/auth-web3)
- [EIP-4361 Standard](https://eips.ethereum.org/EIPS/eip-4361)
- [Solana Wallet Adapter](https://github.com/solana-labs/wallet-adapter)

## Quick Configuration Checklist

Use this checklist to ensure all settings are configured:

- [ ] Web3 Wallet provider enabled in dashboard
- [ ] Rate limits configured (recommended: 30 per 5 minutes)
- [ ] CAPTCHA protection enabled (optional but recommended)
- [ ] Redirect URLs added for your domain(s)
- [ ] Test authentication flow with a Solana wallet
- [ ] Review security advisor recommendations
- [ ] Monitor authentication logs for any issues

## Project Information

- **Project ID**: `vpwlqxggimoddzkzucel`
- **Project Name**: `dreambeesart`
- **Region**: `us-west-2`
- **Status**: `ACTIVE_HEALTHY`
- **Database**: PostgreSQL 17.6.1

## Notes

- Web3 authentication creates accounts without email addresses
- Users can link email/phone later using `supabase.auth.updateUser()` or `supabase.auth.linkIdentity()`
- The authentication statement is stored in the user's identity data
- Wallet addresses are used as the primary identifier for Web3 accounts
- Configuration changes may take a few moments to propagate

