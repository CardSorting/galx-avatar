# DreamBeesArt Avatar Forge — Execution Playbook

> Single source of truth for launch and post-launch execution.  
> Scope locked. No feature creep. Ship fast, iterate based on data.

---

## Executive Summary

**Product:** AI avatar generation SaaS with social community  
**Stack:** Next.js 15, Supabase, Stripe, Gemini AI  
**Monetization:** Freemium (Free → Pro $9/mo → Studio $29/mo)  
**Target Launch:** 2 weeks from now  

**Non-Goals (Explicitly Out of Scope):**
- Mobile native apps
- Video/animated avatars
- NFT/blockchain integration
- Marketplace/selling avatars
- White-label/enterprise
- API for external developers
- Internationalization (English only at launch)

---

## Phase 0: Launch Blockers

> Must complete before any user touches production.

### 0.1 Supabase Setup

**Time Estimate:** 2 hours

#### Step 1: Create Project
1. Go to [supabase.com/dashboard](https://supabase.com/dashboard)
2. Click "New Project"
3. Region: Choose closest to target users (e.g., `us-east-1`)
4. Database password: Generate strong password, save in password manager

#### Step 2: Run Schema
1. Open SQL Editor in Supabase Dashboard
2. Paste entire contents of `supabase/schema.sql`
3. Click "Run"
4. Verify tables created: `profiles`, `avatars`, `likes`, `comments`, `follows`, `notifications`, `messages`, `conversations`, `subscriptions`, `generation_usage`, `collections`, `collection_avatars`

#### Step 3: Configure Auth

**Email Provider:**
```
Dashboard → Authentication → Providers → Email
- Enable Email provider: ON
- Confirm email: ON
- Secure email change: ON
```

**Email Templates:**
```
Dashboard → Authentication → Email Templates

Confirm signup:
Subject: "Verify your DreamBeesArt account"
Body: Keep default, update branding

Magic Link:
Subject: "Your DreamBeesArt login link"  
Body: Keep default, update branding
```

**Google OAuth:**
```
1. Google Cloud Console → APIs & Services → Credentials
2. Create OAuth 2.0 Client ID (Web application)
3. Authorized JavaScript origins: 
   - http://localhost:3000
   - https://dreambeesart.xyz
4. Authorized redirect URIs:
   - https://YOUR_PROJECT_REF.supabase.co/auth/v1/callback
5. Copy Client ID and Client Secret
6. Supabase Dashboard → Authentication → Providers → Google
7. Paste credentials, save
```

**Discord OAuth:**
```
1. Discord Developer Portal → Applications → New Application
2. OAuth2 → Add Redirect:
   - https://YOUR_PROJECT_REF.supabase.co/auth/v1/callback
3. Copy Client ID and Client Secret
4. Supabase Dashboard → Authentication → Providers → Discord
5. Paste credentials, save
```

#### Step 4: Create Storage Buckets

**Run in SQL Editor:**
```sql
-- Create buckets
INSERT INTO storage.buckets (id, name, public) VALUES 
  ('avatars-public', 'avatars-public', true),
  ('avatars-private', 'avatars-private', false),
  ('profile-images', 'profile-images', true);

-- Public avatars: anyone can view
CREATE POLICY "Public avatar images are viewable by everyone"
ON storage.objects FOR SELECT
USING (bucket_id = 'avatars-public');

-- Public avatars: authenticated users can upload to their folder
CREATE POLICY "Users can upload public avatars"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'avatars-public' 
  AND auth.role() = 'authenticated'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

-- Public avatars: users can delete their own
CREATE POLICY "Users can delete their public avatars"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'avatars-public' 
  AND (storage.foldername(name))[1] = auth.uid()::text
);

-- Private avatars: only owner can access
CREATE POLICY "Users can manage their private avatars"
ON storage.objects FOR ALL
USING (
  bucket_id = 'avatars-private' 
  AND (storage.foldername(name))[1] = auth.uid()::text
);

-- Profile images: anyone can view
CREATE POLICY "Profile images are viewable by everyone"
ON storage.objects FOR SELECT
USING (bucket_id = 'profile-images');

-- Profile images: users can upload their own
CREATE POLICY "Users can upload their profile image"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'profile-images' 
  AND auth.role() = 'authenticated'
  AND (storage.foldername(name))[1] = auth.uid()::text
);
```

#### Step 5: Enable Realtime

```
Dashboard → Database → Replication → Supabase Realtime

Enable for:
☑ notifications
☑ messages

DO NOT enable for high-write tables:
☐ likes (too many writes)
☐ avatars (not needed)
```

---

### 0.2 Stripe Setup

**Time Estimate:** 1 hour

#### Step 1: Create Products

```
Stripe Dashboard → Products → Add Product

Product 1:
- Name: Pro Plan
- Description: 200 generations/month, unlimited private avatars, HD exports
- Pricing: $9.00 USD / month, recurring
- Save → Copy Price ID → STRIPE_PRO_PRICE_ID

Product 2:
- Name: Studio Plan  
- Description: Unlimited generations, API access, priority support
- Pricing: $29.00 USD / month, recurring
- Save → Copy Price ID → STRIPE_STUDIO_PRICE_ID
```

#### Step 2: Configure Webhook

```
Stripe Dashboard → Developers → Webhooks → Add endpoint

Endpoint URL: https://dreambeesart.xyz/api/webhooks/stripe
Events to send:
☑ checkout.session.completed
☑ customer.subscription.created
☑ customer.subscription.updated
☑ customer.subscription.deleted
☑ invoice.payment_succeeded
☑ invoice.payment_failed

Save → Copy Signing Secret → STRIPE_WEBHOOK_SECRET
```

#### Step 3: Customer Portal

```
Stripe Dashboard → Settings → Billing → Customer portal

Business information:
- Business name: DreamBeesArt
- Support email: support@dreambeesart.xyz
- Privacy policy: https://dreambeesart.xyz/privacy
- Terms of service: https://dreambeesart.xyz/terms

Features:
☑ Allow customers to update subscriptions
☑ Allow customers to cancel subscriptions
☐ Allow customers to update payment methods (enable later)

Cancellation:
☑ Collect cancellation reason
- Options: Too expensive, Not using it, Switched to competitor, Other

Save
```

---

### 0.3 Environment Variables

**Create `.env.local` for local development:**

```bash
# Supabase
NEXT_PUBLIC_SUPABASE_URL="https://xxxxxxxxxxxx.supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
SUPABASE_SERVICE_ROLE_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."

# Stripe (use test keys for local)
STRIPE_SECRET_KEY="sk_test_..."
STRIPE_WEBHOOK_SECRET="whsec_..."
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY="pk_test_..."
STRIPE_PRO_PRICE_ID="price_..."
STRIPE_STUDIO_PRICE_ID="price_..."

# Gemini
GEMINI_API_KEY="..."

# App
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

**Vercel Environment Variables (Production):**

| Variable | Value | Environment |
|----------|-------|-------------|
| `NEXT_PUBLIC_SUPABASE_URL` | Production URL | Production |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Anon key | Production |
| `SUPABASE_SERVICE_ROLE_KEY` | Service role key | Production |
| `STRIPE_SECRET_KEY` | `sk_live_...` | Production |
| `STRIPE_WEBHOOK_SECRET` | Production webhook secret | Production |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | `pk_live_...` | Production |
| `STRIPE_PRO_PRICE_ID` | Production price ID | Production |
| `STRIPE_STUDIO_PRICE_ID` | Production price ID | Production |
| `GEMINI_API_KEY` | API key | Production |
| `NEXT_PUBLIC_APP_URL` | `https://dreambeesart.xyz` | Production |

---

### 0.4 Deployment

**Time Estimate:** 30 minutes

#### Deploy to Vercel

```bash
# Install Vercel CLI
npm i -g vercel

# Login
vercel login

# Deploy (follow prompts)
vercel

# Deploy to production
vercel --prod
```

#### Post-Deploy Checklist

| Check | How to Verify |
|-------|---------------|
| Landing page loads | Visit https://dreambeesart.xyz |
| Auth works | Sign up with email, verify email received |
| Google OAuth works | Click "Continue with Google" |
| Avatar generation works | Create avatar, check it appears |
| Stripe checkout works | Upgrade to Pro, complete payment |
| Webhooks working | Check Stripe Dashboard → Webhooks → Events |

---

### 0.5 Launch Smoke Tests

**Critical Path Tests (Must Pass):**

```
Test 1: New User Signup
1. Visit /signup
2. Enter email, password
3. Check email for verification
4. Click verification link
5. Redirected to /dashboard
✓ Pass if: Dashboard shows, user in database

Test 2: Avatar Generation
1. Login as test user
2. Go to /create
3. Enter prompt: "A cyberpunk hacker with neon hair"
4. Click Generate
5. Wait for generation (< 30 seconds)
✓ Pass if: Avatar appears, saved to vault

Test 3: Subscription Upgrade
1. Login as free user
2. Go to /pricing
3. Click "Upgrade to Pro"
4. Complete Stripe checkout (use test card 4242...)
5. Return to app
✓ Pass if: Dashboard shows "Pro" badge, limits updated

Test 4: Social Features
1. Login as User A
2. Create and publish avatar
3. Login as User B
4. Find User A's avatar in /explore
5. Like avatar
6. Follow User A
✓ Pass if: User A receives notifications for both actions
```

---

## Phase 1: Week 1 Post-Launch

> Focus: Stability, error reduction, user feedback collection

### 1.1 Error Monitoring

**Install Sentry (Day 1):**

```bash
npx @sentry/wizard@latest -i nextjs
```

**Configure in `sentry.client.config.ts`:**
```typescript
import * as Sentry from "@sentry/nextjs";

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  tracesSampleRate: 0.1, // 10% of transactions
  replaysSessionSampleRate: 0.1,
  replaysOnErrorSampleRate: 1.0,
  
  // Ignore expected errors
  ignoreErrors: [
    'ResizeObserver loop',
    'Network request failed',
  ],
});
```

**Alert Rules:**
| Condition | Action |
|-----------|--------|
| Error rate > 5% for 5 min | Slack alert |
| Generation API failure | Page on-call |
| Stripe webhook failure | Email + Slack |

---

### 1.2 Critical Bug Fixes

**Reserved capacity for firefighting:**
- 50% of engineering time in Week 1 reserved for bug fixes
- Track all issues in GitHub Issues with `critical` label
- Daily triage at 9 AM

**Common issues to watch:**
| Issue | Symptom | Likely Cause |
|-------|---------|--------------|
| Auth redirect loop | Can't login | Callback URL misconfigured |
| Generation timeout | Spinner forever | Gemini API rate limit |
| Subscription not updating | Still shows Free | Webhook not reaching app |
| Images not loading | Broken image | Storage bucket policy |

---

### 1.3 User Feedback Collection

**Feedback Widget (Day 2):**

Add to `app/(app)/layout.tsx`:
```typescript
// Simple feedback button in footer
<button 
  onClick={() => window.open('https://forms.gle/YOUR_FORM_ID')}
  className="fixed bottom-4 right-4 bg-accent text-surface px-4 py-2 rounded-full"
>
  Feedback
</button>
```

**Feedback Form Questions:**
1. What brought you to DreamBeesArt? (Open text)
2. What's the ONE thing we should improve? (Open text)
3. How likely to recommend? (1-10)
4. Can we contact you for a 15-min call? (Email optional)

---

## Phase 2: Week 2-4 Post-Launch

> Focus: Retention, core loop optimization

### 2.1 Identify Drop-off Points

**Funnel to track:**
```
Signup → First Avatar → Share Avatar → Return Visit → Subscribe
```

**Expected conversion (healthy):**
| Step | Target |
|------|--------|
| Signup → First Avatar | > 60% |
| First Avatar → Share | > 30% |
| Share → Return (D7) | > 40% |
| Return → Subscribe | > 5% |

**If below target, prioritize fixing that step.**

---

### 2.2 Reduce Time-to-Value

**Current flow:** Signup → Dashboard → Navigate to Create → Write prompt → Generate

**Optimized flow:** Signup → Onboarding with prompt suggestions → Generate → Success!

**Implementation:**

1. **Skip dashboard for new users**
   ```typescript
   // In auth callback
   if (isNewUser) {
     redirect('/onboarding');
   } else {
     redirect('/dashboard');
   }
   ```

2. **Pre-fill prompt suggestions in onboarding**
   Already implemented in `/app/(app)/onboarding/page.tsx`

3. **Auto-share first avatar**
   After first generation, show modal:
   "Your first avatar! Share it to the community?"
   [Share Publicly] [Keep Private]

---

### 2.3 Notification Optimization

**Problem:** Users forget about the app.

**Solution:** Strategic email notifications (via Supabase Edge Function + Resend).

| Trigger | Timing | Email |
|---------|--------|-------|
| Sign up | Immediate | Welcome + first creation tips |
| First avatar created | + 5 min | "Share your creation to get likes!" |
| Received first like | Immediate | "Someone liked your avatar!" |
| 3 days inactive | D+3 | "Your avatar is waiting — 5 people viewed it" |
| 7 days inactive | D+7 | "New trending styles this week" |

**Do NOT send:**
- Daily digests (too noisy)
- Every like/comment (in-app only)
- Marketing promotions (not yet)

---

## Phase 3: Week 5-8 Post-Launch

> Focus: Growth, monetization optimization

### 3.1 Search & Discovery

**Why now:** Users can't find content they want → lower engagement.

**Scope (strict):**
- Search by prompt keywords only
- Filter by: Trending / New / Following
- No advanced filters (complexity not justified yet)

**Implementation:**

```sql
-- Add to existing avatars table
ALTER TABLE avatars ADD COLUMN IF NOT EXISTS 
  search_vector tsvector 
  GENERATED ALWAYS AS (to_tsvector('english', prompt)) STORED;

CREATE INDEX IF NOT EXISTS idx_avatars_search 
ON avatars USING GIN(search_vector);
```

```typescript
// Search API
const { data } = await supabase
  .from('avatars')
  .select('*')
  .textSearch('search_vector', query)
  .eq('is_public', true)
  .order('likes_count', { ascending: false })
  .limit(20);
```

---

### 3.2 Upgrade Prompts

**Current:** User hits limit → sees "Upgrade" button → maybe clicks.

**Optimized:** Strategic friction at high-intent moments.

| Moment | Prompt |
|--------|--------|
| 80% of limit used | Banner: "5 generations left this month" |
| Limit reached | Modal: "Upgrade to continue creating" with one-click checkout |
| Try private (at limit) | "Upgrade to Pro for unlimited private avatars" |
| Download HD | "HD export is a Pro feature — upgrade?" |

**Implementation:**

```typescript
// In create page, before generation
const usage = await usageService.canGenerate(userId, tier);

if (!usage.canGenerate) {
  openModal('upgrade', { 
    reason: 'limit_reached',
    remaining: 0 
  });
  return;
}

if (usage.remaining <= 5 && tier === 'free') {
  showBanner(`Only ${usage.remaining} generations left`);
}
```

---

### 3.3 Reduce Churn

**Track churn reasons (from Stripe):**
| Reason | Action |
|--------|--------|
| Too expensive | Consider annual discount |
| Not using it | Improve onboarding, add email nudges |
| Missing feature | Prioritize in roadmap |
| Found alternative | Competitive analysis |

**Cancellation save flow:**
```typescript
// When user clicks "Cancel" in settings
const reason = await showCancellationModal();

if (reason === 'too_expensive') {
  offer50PercentOffNextMonth();
} else if (reason === 'not_using') {
  offerPauseInsteadOfCancel();
} else {
  proceedWithCancellation();
}
```

---

## Metrics Dashboard

### North Star Metric
**Monthly Active Creators (MAC):** Users who created ≥1 avatar in last 30 days

### Supporting Metrics

| Metric | Target | Cadence |
|--------|--------|---------|
| MAC | 1,000 by Month 3 | Weekly |
| MRR | $5,000 by Month 3 | Weekly |
| Signup → First Avatar | > 60% | Daily |
| D7 Retention | > 40% | Weekly |
| Free → Paid | > 5% | Weekly |
| Churn Rate | < 5% | Monthly |
| NPS | > 40 | Monthly |

### Tracking Implementation

```typescript
// lib/analytics.ts
export function track(event: string, properties?: Record<string, any>) {
  // PostHog or Mixpanel
  posthog.capture(event, properties);
}

// Usage
track('avatar_created', { 
  prompt_length: prompt.length,
  generation_time_ms: duration,
  is_first: isFirstAvatar,
});

track('subscription_started', {
  plan: 'pro',
  source: 'upgrade_modal',
  previous_generations: usageCount,
});
```

---

## Risk Register

| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| Gemini API rate limits | High | High | Implement queue, show wait time |
| Stripe webhook failures | Medium | High | Retry logic, manual recovery process |
| Supabase outage | Low | Critical | Status page monitoring, user communication plan |
| Content moderation issues | Medium | High | Pre-launch: Add report button, manual review queue |
| Cost overrun (AI) | Medium | Medium | Usage limits, cost monitoring alerts |

---

## Decision Log

> Decisions made and rationale. Do not revisit unless data proves wrong.

| Decision | Rationale | Date |
|----------|-----------|------|
| No mobile app | PWA sufficient, reduces scope by 50% | Nov 2025 |
| No annual plans at launch | Simplicity, add later if requested | Nov 2025 |
| No API access for Pro | Studio differentiator, reduces support burden | Nov 2025 |
| English only | 80% of target market, i18n is expensive | Nov 2025 |
| No image editing (crop, filter) | Out of scope, users can use external tools | Nov 2025 |
| Supabase over Firebase | Better DX, SQL, RLS built-in | Nov 2025 |
| Stripe over Paddle | Better docs, larger ecosystem | Nov 2025 |

---

## Team Capacity Allocation

**Assuming 1 full-time engineer:**

| Phase | Duration | Focus | Time Split |
|-------|----------|-------|------------|
| Phase 0 | 2 weeks | Launch prep | 100% setup |
| Phase 1 | 1 week | Stability | 50% bugs, 30% monitoring, 20% feedback |
| Phase 2 | 3 weeks | Retention | 60% features, 30% bugs, 10% ops |
| Phase 3 | 4 weeks | Growth | 70% features, 20% bugs, 10% ops |

---

## Out of Scope (Permanent)

These will **never** be built. Remove from all discussions.

| Feature | Reason |
|---------|--------|
| NFT minting | Legal complexity, market uncertainty |
| Cryptocurrency payments | Regulatory burden, niche demand |
| Video avatars | 10x compute cost, different product |
| Marketplace (user-to-user sales) | Requires escrow, disputes, legal |
| Desktop app | Web is sufficient |
| Plugins/Extensions | Premature, no ecosystem |

---

## Appendix: Quick Reference

### Supabase CLI Commands
```bash
supabase login
supabase link --project-ref PROJECT_REF
supabase db push  # Push migrations
supabase gen types typescript --project-id PROJECT_REF > types/supabase.ts
```

### Stripe CLI Commands
```bash
stripe login
stripe listen --forward-to localhost:3000/api/webhooks/stripe
stripe trigger checkout.session.completed
stripe logs tail  # Watch live events
```

### Useful Queries
```sql
-- Active users in last 30 days
SELECT COUNT(DISTINCT user_id) 
FROM avatars 
WHERE created_at > NOW() - INTERVAL '30 days';

-- MRR calculation
SELECT SUM(CASE tier 
  WHEN 'pro' THEN 9 
  WHEN 'studio' THEN 29 
  ELSE 0 END) as mrr
FROM subscriptions 
WHERE status = 'active';

-- Conversion funnel
WITH funnel AS (
  SELECT 
    COUNT(*) as total_users,
    COUNT(*) FILTER (WHERE first_avatar_at IS NOT NULL) as created_avatar,
    COUNT(*) FILTER (WHERE first_public_at IS NOT NULL) as shared_avatar,
    COUNT(*) FILTER (WHERE subscribed_at IS NOT NULL) as subscribed
  FROM (
    SELECT 
      p.id,
      MIN(a.created_at) as first_avatar_at,
      MIN(a.created_at) FILTER (WHERE a.is_public) as first_public_at,
      MIN(s.created_at) FILTER (WHERE s.tier != 'free') as subscribed_at
    FROM profiles p
    LEFT JOIN avatars a ON a.user_id = p.id
    LEFT JOIN subscriptions s ON s.user_id = p.id
    GROUP BY p.id
  ) user_events
)
SELECT 
  total_users,
  created_avatar,
  ROUND(100.0 * created_avatar / total_users, 1) as pct_created,
  shared_avatar,
  ROUND(100.0 * shared_avatar / created_avatar, 1) as pct_shared,
  subscribed,
  ROUND(100.0 * subscribed / total_users, 1) as pct_subscribed
FROM funnel;
```

---

*Version: 2.0*  
*Scope: LOCKED*  
*Last Updated: November 2025*
