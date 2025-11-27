# Supabase Setup Checklist

Quick reference checklist for setting up Supabase for DreamBeesArt Avatar Forge.

## Prerequisites
- [ ] Supabase account created
- [ ] Access to Supabase dashboard

## Step 1: Create Project
- [ ] Go to [supabase.com/dashboard](https://supabase.com/dashboard)
- [ ] Click "New Project"
- [ ] Choose region closest to target users (e.g., `us-east-1`)
- [ ] Generate strong database password and save in password manager
- [ ] Wait for project to be provisioned (~2 minutes)

## Step 2: Run Database Schema
- [ ] Open SQL Editor in Supabase Dashboard
- [ ] Copy entire contents of `supabase/schema.sql`
- [ ] Paste into SQL Editor
- [ ] Click "Run"
- [ ] Verify tables created:
  - [ ] `profiles`
  - [ ] `avatars`
  - [ ] `likes`
  - [ ] `comments`
  - [ ] `follows`
  - [ ] `notifications`
  - [ ] `messages`
  - [ ] `conversations`
  - [ ] `subscriptions`
  - [ ] `generation_usage`
  - [ ] `collections`
  - [ ] `collection_avatars`

## Step 3: Configure Authentication

### Email Provider
- [ ] Navigate to: Dashboard → Authentication → Providers → Email
- [ ] Enable Email provider: **ON**
- [ ] Confirm email: **ON**
- [ ] Secure email change: **ON**

### Email Templates
- [ ] Navigate to: Dashboard → Authentication → Email Templates
- [ ] Update "Confirm signup" template:
  - [ ] Subject: "Verify your DreamBeesArt account"
  - [ ] Update branding in body
- [ ] Update "Magic Link" template:
  - [ ] Subject: "Your DreamBeesArt login link"
  - [ ] Update branding in body

### Google OAuth (Optional but Recommended)
- [ ] Go to [Google Cloud Console](https://console.cloud.google.com/)
- [ ] Navigate to: APIs & Services → Credentials
- [ ] Create OAuth 2.0 Client ID (Web application)
- [ ] Add authorized JavaScript origins:
  - [ ] `http://localhost:3000`
  - [ ] `https://dreambeesart.com` (or your production domain)
- [ ] Add authorized redirect URI:
  - [ ] `https://YOUR_PROJECT_REF.supabase.co/auth/v1/callback`
- [ ] Copy Client ID and Client Secret
- [ ] In Supabase: Dashboard → Authentication → Providers → Google
- [ ] Paste credentials and save

### Discord OAuth (Optional)
- [ ] Go to [Discord Developer Portal](https://discord.com/developers/applications)
- [ ] Create new application
- [ ] Navigate to OAuth2 → Add Redirect:
  - [ ] `https://YOUR_PROJECT_REF.supabase.co/auth/v1/callback`
- [ ] Copy Client ID and Client Secret
- [ ] In Supabase: Dashboard → Authentication → Providers → Discord
- [ ] Paste credentials and save

## Step 4: Create Storage Buckets

### Create Buckets in Dashboard
- [ ] Navigate to: Dashboard → Storage
- [ ] Create bucket: `avatars-public`
  - [ ] Set as **Public bucket**
- [ ] Create bucket: `avatars-private`
  - [ ] Set as **Private bucket**
- [ ] Create bucket: `profile-images`
  - [ ] Set as **Public bucket**

### Apply Storage Policies
- [ ] Open SQL Editor in Supabase Dashboard
- [ ] Copy entire contents of `supabase/storage-policies.sql`
- [ ] Paste into SQL Editor
- [ ] Click "Run"
- [ ] Verify policies created (check Storage → Policies)

## Step 5: Enable Realtime
- [ ] Navigate to: Dashboard → Database → Replication
- [ ] Enable Supabase Realtime for:
  - [ ] `notifications` table
  - [ ] `messages` table
- [ ] **Do NOT** enable for:
  - [ ] `likes` (too many writes)
  - [ ] `avatars` (not needed)

## Step 6: Get API Keys
- [ ] Navigate to: Dashboard → Settings → API
- [ ] Copy the following values (save for `.env.local`):
  - [ ] Project URL → `NEXT_PUBLIC_SUPABASE_URL`
  - [ ] anon/public key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
  - [ ] service_role key → `SUPABASE_SERVICE_ROLE_KEY` (keep secret!)

## Verification
- [ ] Test email signup works
- [ ] Test OAuth providers (if configured)
- [ ] Verify storage buckets are accessible
- [ ] Check that RLS policies are active on all tables

## Next Steps
1. Configure Stripe (see `docs/NEXT_STEPS.md` section 0.2)
2. Set up environment variables (see `.env.example` or `docs/NEXT_STEPS.md` section 0.3)
3. Deploy to Vercel (see `docs/NEXT_STEPS.md` section 0.4)

