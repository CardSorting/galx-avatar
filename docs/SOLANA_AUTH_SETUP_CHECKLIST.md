# Solana Authentication Setup Checklist

Follow this step-by-step checklist to enable and configure Sign in with Solana for your Supabase project.

## Prerequisites

- [ ] You have access to your Supabase project dashboard
- [ ] Your project is active and healthy (Project ID: `vpwlqxggimoddzkzucel`)
- [ ] You know your application's domain/URL
- [ ] Users will have Solana wallet extensions installed (Phantom, Solflare, etc.)

---

## Step 1: Enable Web3 Wallet Provider

### Option A: Via Dashboard (Recommended)

- [ ] Navigate to: https://supabase.com/dashboard/project/vpwlqxggimoddzkzucel/auth/providers
- [ ] Scroll down to find the **Web3 Wallet** provider section
- [ ] Toggle the **Web3 Wallet** provider **ON**
- [ ] Verify that Solana is enabled (it's enabled by default when Web3 Wallet is turned on)
- [ ] Save any changes if prompted

### Option B: Via Supabase CLI (Alternative)

- [ ] Open your `supabase/config.toml` file
- [ ] Add the following configuration:
  ```toml
  [auth.web3.solana]
  enabled = true
  ```
- [ ] Save the file
- [ ] Apply the configuration (if using local development)

**Verification:**
- [ ] Go back to the providers page and confirm Web3 Wallet shows as **Enabled**

---

## Step 2: Configure Rate Limits

- [ ] Navigate to: https://supabase.com/dashboard/project/vpwlqxggimoddzkzucel/auth/rate-limits
- [ ] Find the **Web3** rate limit section
- [ ] Set the rate limit to **30** logins per **5 minutes** per IP address
  - This prevents abuse while allowing legitimate users
- [ ] Save the changes

**Verification:**
- [ ] Confirm the rate limit is set to 30 per 5-minute interval
- [ ] Note: You can adjust this later based on your traffic patterns

---

## Step 3: Configure CAPTCHA Protection (Recommended)

- [ ] Navigate to: https://supabase.com/dashboard/project/vpwlqxggimoddzkzucel/auth/providers
- [ ] Scroll to the **CAPTCHA Protection** section
- [ ] Toggle **Enable CAPTCHA** to **ON**
- [ ] Select your CAPTCHA provider:
  - [ ] **hCaptcha** (recommended)
  - [ ] **reCAPTCHA**
  - [ ] **Cloudflare Turnstile**
- [ ] Enter your CAPTCHA **Site Key** (public key)
- [ ] Enter your CAPTCHA **Secret Key** (private key)
- [ ] Save the configuration

**Getting CAPTCHA Keys:**
- [ ] If using hCaptcha: Sign up at https://www.hcaptcha.com/
- [ ] If using reCAPTCHA: Get keys from https://www.google.com/recaptcha/admin
- [ ] If using Turnstile: Get keys from Cloudflare dashboard

**Verification:**
- [ ] Test that CAPTCHA appears on your login/signup forms
- [ ] Verify CAPTCHA validation works correctly

---

## Step 4: Configure Redirect URLs

- [ ] Navigate to: https://supabase.com/dashboard/project/vpwlqxggimoddzkzucel/auth/url-configuration
- [ ] Find the **Redirect URLs** section
- [ ] Add your application URLs (one per line or comma-separated):

  **For exact routes:**
  - [ ] `https://yourdomain.com/login/` (note the trailing slash)
  - [ ] `https://yourdomain.com/signup/`
  - [ ] `https://yourdomain.com/callback` (for OAuth callbacks)

  **OR use glob patterns:**
  - [ ] `https://yourdomain.com/**` (allows all routes under your domain)

- [ ] Add your local development URL if needed:
  - [ ] `http://localhost:3000/login/`
  - [ ] `http://localhost:3000/signup/`
  - [ ] `http://localhost:3000/callback`

- [ ] Save the redirect URLs

**Important Notes:**
- [ ] Trailing slashes matter for exact matches
- [ ] Glob patterns (`**`) allow multiple routes
- [ ] Only add domains you control to prevent unauthorized use
- [ ] Remove any test/development URLs before going to production

**Verification:**
- [ ] Confirm all your application URLs are listed
- [ ] Test that authentication redirects work correctly

---

## Step 5: Verify Implementation

### Code Verification

- [ ] Confirm `hooks/use-solana-wallet.ts` exists and is properly implemented
- [ ] Confirm `app/(auth)/login/page.tsx` includes the Solana wallet button
- [ ] Confirm `app/(auth)/signup/page.tsx` includes the Solana wallet button
- [ ] Verify the hook is exported in `hooks/index.ts`

### Testing

- [ ] Install a Solana wallet extension (Phantom, Solflare, or Brave Wallet)
- [ ] Navigate to your login page: `https://yourdomain.com/login`
- [ ] Verify the "Continue with Solana" button appears
- [ ] Click the Solana wallet button
- [ ] Verify the wallet connection prompt appears
- [ ] Connect your wallet
- [ ] Verify the signature request appears
- [ ] Sign the message
- [ ] Verify you are redirected to the dashboard after successful authentication
- [ ] Test the signup flow as well

### Error Handling

- [ ] Test with wallet not installed (button should not appear)
- [ ] Test canceling the wallet connection
- [ ] Test canceling the signature request
- [ ] Verify error messages are displayed appropriately

---

## Step 6: Security Review

- [ ] Review security advisor recommendations:
  - [ ] Navigate to: https://supabase.com/dashboard/project/vpwlqxggimoddzkzucel/database/security-advisor
  - [ ] Address any security warnings
  - [ ] Consider enabling "Leaked Password Protection" if not already enabled

- [ ] Verify Row Level Security (RLS) policies are in place for your tables
- [ ] Review authentication logs for any suspicious activity
- [ ] Monitor rate limit usage to ensure limits are appropriate

---

## Step 7: Production Readiness

### Before Going Live

- [ ] Remove any localhost/development redirect URLs
- [ ] Verify production domain is added to redirect URLs
- [ ] Test the complete authentication flow in production
- [ ] Verify CAPTCHA is working in production
- [ ] Check that rate limits are appropriate for expected traffic
- [ ] Review and update Terms of Service link in the authentication statement
- [ ] Set up monitoring/alerts for authentication failures

### Documentation

- [ ] Update your application documentation with Solana wallet authentication instructions
- [ ] Provide user guidance on installing Solana wallets
- [ ] Document any custom authentication flows

---

## Troubleshooting

If you encounter issues, check:

- [ ] **Wallet not detected**: Ensure user has a Solana wallet extension installed
- [ ] **Authentication fails**: 
  - [ ] Check Supabase dashboard logs
  - [ ] Verify Web3 Wallet provider is enabled
  - [ ] Verify redirect URLs are configured correctly
  - [ ] Check that the statement message matches your Terms of Service
- [ ] **Rate limit errors**: 
  - [ ] Adjust rate limits in dashboard if needed
  - [ ] Consider implementing CAPTCHA for additional protection
- [ ] **Redirect errors**:
  - [ ] Verify redirect URLs match exactly (including trailing slashes)
  - [ ] Check that your domain is in the allowed list

---

## Quick Reference Links

- **Project Dashboard**: https://supabase.com/dashboard/project/vpwlqxggimoddzkzucel
- **Auth Providers**: https://supabase.com/dashboard/project/vpwlqxggimoddzkzucel/auth/providers
- **Rate Limits**: https://supabase.com/dashboard/project/vpwlqxggimoddzkzucel/auth/rate-limits
- **Redirect URLs**: https://supabase.com/dashboard/project/vpwlqxggimoddzkzucel/auth/url-configuration
- **Security Advisor**: https://supabase.com/dashboard/project/vpwlqxggimoddzkzucel/database/security-advisor
- **Auth Logs**: https://supabase.com/dashboard/project/vpwlqxggimoddzkzucel/logs/explorer

---

## Completion Checklist

Once all steps are complete:

- [ ] ✅ Web3 Wallet provider is enabled
- [ ] ✅ Rate limits are configured
- [ ] ✅ CAPTCHA protection is enabled (optional but recommended)
- [ ] ✅ Redirect URLs are configured
- [ ] ✅ Authentication flow is tested and working
- [ ] ✅ Security review is complete
- [ ] ✅ Production readiness checklist is complete

**Congratulations!** Your Solana wallet authentication is now configured and ready to use. 🎉

---

## Additional Resources

- [Full Setup Documentation](./SOLANA_AUTH_SETUP.md)
- [Supabase Web3 Auth Docs](https://supabase.com/docs/guides/auth/auth-web3)
- [EIP-4361 Standard](https://eips.ethereum.org/EIPS/eip-4361)
- [Solana Wallet Adapter](https://github.com/solana-labs/wallet-adapter)

