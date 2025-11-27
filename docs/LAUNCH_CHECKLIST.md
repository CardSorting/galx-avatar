# DreamBeesArt Launch Checklist

> Remaining tasks to complete before launch.  
> Database schema ✅ complete — focus on configuration and integration.

---

## ✅ Completed

- [x] Supabase project created
- [x] Database schema deployed (12 tables)
- [x] Row Level Security (RLS) policies configured
- [x] Storage buckets created (avatars-public, avatars-private, profile-images)
- [x] Functions & triggers for auto-counts and notifications
- [x] Full-text search for avatars
- [x] Security advisories resolved
- [x] Stripe products created (Pro Plan $9/mo, Studio Plan $29/mo)

---

## 🔐 Authentication Setup

### Email Provider
- [ ] Go to **Dashboard → Authentication → Providers → Email**
- [ ] Enable Email provider: `ON`
- [ ] Confirm email: `ON`
- [ ] Secure email change: `ON`

### Email Templates
- [ ] Go to **Dashboard → Authentication → Email Templates**
- [ ] Customize "Confirm signup" template with DreamBeesArt branding
- [ ] Customize "Magic Link" template with DreamBeesArt branding

### Google OAuth
- [ ] Go to [Google Cloud Console](https://console.cloud.google.com) → APIs & Services → Credentials
- [ ] Create OAuth 2.0 Client ID (Web application)
- [ ] Add authorized JavaScript origins:
  - `http://localhost:3000`
  - `https://dreambeesart.com` (your production domain)
- [ ] Add authorized redirect URI:
  - `https://vpwlqxggimoddzkzucel.supabase.co/auth/v1/callback`
- [ ] Copy Client ID and Client Secret
- [ ] Go to **Supabase Dashboard → Authentication → Providers → Google**
- [ ] Paste credentials and save

### Discord OAuth
- [ ] Go to [Discord Developer Portal](https://discord.com/developers/applications) → New Application
- [ ] Go to OAuth2 → Add Redirect:
  - `https://vpwlqxggimoddzkzucel.supabase.co/auth/v1/callback`
- [ ] Copy Client ID and Client Secret
- [ ] Go to **Supabase Dashboard → Authentication → Providers → Discord**
- [ ] Paste credentials and save

---

## 📡 Realtime Setup

- [ ] Go to **Dashboard → Database → Replication → Supabase Realtime**
- [ ] Enable realtime for:
  - [x] `notifications`
  - [x] `messages`
- [ ] DO NOT enable for high-write tables:
  - [ ] `likes` (too many writes)
  - [ ] `avatars` (not needed)

---

## 💳 Stripe Setup

### ✅ Products Created (via Stripe MCP)

**Product 1: Pro Plan** ✅
- Product ID: `prod_TVAbXqlaG2JarG`
- Price ID: `price_1SYAGWIA2zQnWbn5EtmdJRPx`
- Description: `200 generations/month, unlimited private avatars, HD exports`
- Pricing: `$9.00 USD / month`, recurring

**Product 2: Studio Plan** ✅
- Product ID: `prod_TVAbrNKYaNwnky`
- Price ID: `price_1SYAGXIA2zQnWbn5QXp4xCTq`
- Description: `Unlimited generations, API access, priority support`
- Pricing: `$29.00 USD / month`, recurring

### Configure Webhook
- [ ] Go to **Stripe Dashboard → Developers → Webhooks → Add endpoint**
- [ ] Endpoint URL: `https://dreambeesart.com/api/webhooks/stripe`
- [ ] Select events:
  - [x] `checkout.session.completed`
  - [x] `customer.subscription.created`
  - [x] `customer.subscription.updated`
  - [x] `customer.subscription.deleted`
  - [x] `invoice.payment_succeeded`
  - [x] `invoice.payment_failed`
- [ ] Save and copy Signing Secret → `STRIPE_WEBHOOK_SECRET`

### Customer Portal
- [ ] Go to **Stripe Dashboard → Settings → Billing → Customer portal**
- [ ] Business information:
  - Business name: `DreamBeesArt`
  - Support email: `support@dreambeesart.com`
  - Privacy policy: `https://dreambeesart.com/privacy`
  - Terms of service: `https://dreambeesart.com/terms`
- [ ] Enable features:
  - [x] Allow customers to update subscriptions
  - [x] Allow customers to cancel subscriptions
- [ ] Cancellation reasons:
  - Too expensive
  - Not using it
  - Switched to competitor
  - Other
- [ ] Save

---

## 🔑 Environment Variables

### Local Development (`.env.local`)
- [ ] Create `.env.local` file with:

```bash
# Supabase (already have these)
NEXT_PUBLIC_SUPABASE_URL="https://vpwlqxggimoddzkzucel.supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
SUPABASE_SERVICE_ROLE_KEY="[GET FROM DASHBOARD → SETTINGS → API]"

# Stripe (use test keys for local dev, live keys shown below for production)
STRIPE_SECRET_KEY="sk_test_..." # or sk_live_... for production
STRIPE_WEBHOOK_SECRET="whsec_..."
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY="pk_test_..." # or pk_live_... for production
STRIPE_PRO_PRICE_ID="price_1SYAGWIA2zQnWbn5EtmdJRPx"
STRIPE_STUDIO_PRICE_ID="price_1SYAGXIA2zQnWbn5QXp4xCTq"

# Gemini
GEMINI_API_KEY="..."

# App
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

### Get Service Role Key
- [ ] Go to **Supabase Dashboard → Settings → API**
- [ ] Copy `service_role` key (keep secret!)
- [ ] Add to `.env.local` as `SUPABASE_SERVICE_ROLE_KEY`

---

## 🚀 Vercel Deployment

### Deploy
- [ ] Install Vercel CLI: `npm i -g vercel`
- [ ] Login: `vercel login`
- [ ] Deploy: `vercel`
- [ ] Deploy to production: `vercel --prod`

### Production Environment Variables
- [ ] Add all environment variables in Vercel Dashboard
- [ ] Use production Stripe keys (`sk_live_...`, `pk_live_...`)
- [ ] Update `NEXT_PUBLIC_APP_URL` to production domain

---

## ✅ Post-Deploy Smoke Tests

### Test 1: New User Signup
- [ ] Visit `/signup`
- [ ] Enter email and password
- [ ] Check email for verification
- [ ] Click verification link
- [ ] Verify redirect to `/dashboard`

### Test 2: Avatar Generation
- [ ] Login as test user
- [ ] Go to `/create`
- [ ] Enter prompt: "A cyberpunk hacker with neon hair"
- [ ] Click Generate
- [ ] Verify avatar appears and saves to vault

### Test 3: Subscription Upgrade
- [ ] Login as free user
- [ ] Go to `/pricing`
- [ ] Click "Upgrade to Pro"
- [ ] Complete checkout with test card `4242 4242 4242 4242`
- [ ] Verify dashboard shows "Pro" badge

### Test 4: Social Features
- [ ] Login as User A, create and publish avatar
- [ ] Login as User B
- [ ] Find User A's avatar in `/explore`
- [ ] Like avatar and follow User A
- [ ] Verify User A receives notifications

---

## 📊 Monitoring (Post-Launch)

- [ ] Install Sentry: `npx @sentry/wizard@latest -i nextjs`
- [ ] Configure error tracking
- [ ] Set up alert rules for critical errors
- [ ] Add feedback widget to app

---

## 📝 Notes

**Supabase Project Details:**
- Project ID: `vpwlqxggimoddzkzucel`
- Region: `us-west-2`
- URL: `https://vpwlqxggimoddzkzucel.supabase.co`

**Stripe Account Details:**
- Account ID: `acct_1QUxquIA2zQnWbn5`
- Display Name: `DreamBeesArt`
- Pro Plan Price: `price_1SYAGWIA2zQnWbn5EtmdJRPx` ($9/month)
- Studio Plan Price: `price_1SYAGXIA2zQnWbn5QXp4xCTq` ($29/month)

**Quick Links:**
- [Supabase Dashboard](https://supabase.com/dashboard/project/vpwlqxggimoddzkzucel)
- [Stripe Dashboard](https://dashboard.stripe.com)
- [Stripe Products](https://dashboard.stripe.com/products)
- [Stripe Webhooks](https://dashboard.stripe.com/webhooks)
- [Google Cloud Console](https://console.cloud.google.com)
- [Discord Developer Portal](https://discord.com/developers/applications)

---

*Last Updated: November 2025*

