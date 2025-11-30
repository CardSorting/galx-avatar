# Cloud Run Deployment Checklist

This document outlines all tasks required to deploy the Next.js Avatar Forge application to Google Cloud Run.

## Table of Contents
1. [Prerequisites](#prerequisites)
2. [Docker Configuration](#docker-configuration)
3. [Next.js Configuration](#nextjs-configuration)
4. [Environment Variables & Secrets](#environment-variables--secrets)
5. [Build & Deployment](#build--deployment)
6. [External Services Configuration](#external-services-configuration)
7. [Security & Compliance](#security--compliance)
8. [Monitoring & Logging](#monitoring--logging)
9. [Performance Optimization](#performance-optimization)
10. [Testing & Validation](#testing--validation)
11. [Post-Deployment](#post-deployment)

---

## Prerequisites

### Google Cloud Setup
- [ ] Create Google Cloud Project (or use existing)
- [ ] Enable Cloud Run API: `gcloud services enable run.googleapis.com`
- [ ] Enable Cloud Build API: `gcloud services enable cloudbuild.googleapis.com`
- [ ] Enable Artifact Registry API: `gcloud services enable artifactregistry.googleapis.com`
- [ ] Enable Secret Manager API: `gcloud services enable secretmanager.googleapis.com`
- [ ] Set up billing account and link to project
- [ ] Install Google Cloud SDK (`gcloud` CLI)
- [ ] Authenticate: `gcloud auth login`
- [ ] Set project: `gcloud config set project YOUR_PROJECT_ID`

### Local Development Tools
- [ ] Install Docker Desktop (for local testing)
- [ ] Verify Node.js 18+ is installed
- [ ] Verify npm/yarn is installed

### Service Accounts & Permissions
- [ ] Create service account for Cloud Run: `gcloud iam service-accounts create cloud-run-sa`
- [ ] Grant necessary roles:
  - [ ] `roles/run.invoker` (for Cloud Run)
  - [ ] `roles/secretmanager.secretAccessor` (for Secret Manager)
  - [ ] `roles/logging.logWriter` (for Cloud Logging)
  - [ ] `roles/monitoring.metricWriter` (for Cloud Monitoring)

---

## Docker Configuration

### Create Dockerfile
- [ ] Create `Dockerfile` in project root with multi-stage build:
  - [ ] Stage 1: Dependencies installation
  - [ ] Stage 2: Build Next.js application
  - [ ] Stage 3: Production runtime with minimal image
- [ ] Use Node.js 18+ LTS base image
- [ ] Set working directory
- [ ] Copy `package.json` and `package-lock.json` first (for layer caching)
- [ ] Run `npm ci --only=production` for production dependencies
- [ ] Copy source files
- [ ] Run `npm run build`
- [ ] Expose port 8080 (Cloud Run default)
- [ ] Set `PORT` environment variable to 8080
- [ ] Use `next start` as CMD
- [ ] **Note**: A sample Dockerfile has been created. Verify it works with your Next.js version by testing locally before deployment.

### Create .dockerignore
- [ ] Create `.dockerignore` file
- [ ] Exclude `node_modules`
- [ ] Exclude `.next` (will be rebuilt)
- [ ] Exclude `.git`
- [ ] Exclude `.env*` files (secrets managed separately)
- [ ] Exclude `__tests__`
- [ ] Exclude `docs`
- [ ] Exclude IDE files (`.vscode`, `.idea`)

### Dockerfile Health Check
- [ ] Add HEALTHCHECK instruction to Dockerfile
- [ ] Configure health check endpoint (see Next.js Configuration section)
- [ ] Set appropriate interval and timeout

### Test Docker Build Locally
- [ ] Build image: `docker build -t avatar-forge:local .`
- [ ] Test run: `docker run -p 8080:8080 avatar-forge:local`
- [ ] Verify application starts correctly
- [ ] Test API endpoints
- [ ] Check logs for errors

---

## Next.js Configuration

### Update next.config.ts
- [ ] Configure `output: 'standalone'` for optimized Cloud Run deployment
- [ ] Set `outputFileTracing: true` for minimal Docker image
- [ ] Configure `experimental.outputFileTracingIncludes` if needed
- [ ] Ensure `reactStrictMode: true` (already set)
- [ ] Verify image optimization settings are Cloud Run compatible
- [ ] Add production environment checks

### Port Configuration
- [ ] Ensure application listens on `process.env.PORT || 8080`
- [ ] Update `package.json` start script if needed
- [ ] Verify Next.js respects PORT environment variable (Next.js 15+ should handle this automatically)

### Health Check Endpoint
- [ ] Create `/api/health` route for Cloud Run health checks
- [ ] Return 200 status with simple JSON response
- [ ] Optionally check database connectivity
- [ ] Keep response lightweight (< 1KB)

### Static Assets
- [ ] Verify static files in `public/` are included in build
- [ ] Test that images load correctly
- [ ] Ensure service worker (`sw.js`) is accessible

### Middleware Configuration
- [ ] Verify middleware works with Cloud Run's request handling
- [ ] Test Supabase session refresh in middleware
- [ ] Ensure middleware doesn't block health checks

---

## Environment Variables & Secrets

### Required Environment Variables

#### Public Variables (NEXT_PUBLIC_*)
- [ ] `NEXT_PUBLIC_SUPABASE_URL` - Supabase project URL
- [ ] `NEXT_PUBLIC_SUPABASE_ANON_KEY` - Supabase anonymous key
- [ ] `NEXT_PUBLIC_APP_URL` - Production app URL (e.g., `https://your-app.run.app`)
- [ ] `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` - Stripe publishable key
- [ ] `NEXT_PUBLIC_SOLANA_NETWORK` - `devnet` or `mainnet-beta`
- [ ] `NEXT_PUBLIC_SOLANA_RPC_URL` - Optional custom RPC URL
- [ ] `NEXT_PUBLIC_POSTHOG_KEY` - Optional PostHog analytics key
- [ ] `NEXT_PUBLIC_POSTHOG_HOST` - Optional PostHog host URL
- [ ] `NEXT_PUBLIC_ANALYTICS_PROVIDER` - Analytics provider (`posthog` or `console`)

#### Server-Only Secrets
- [ ] `SUPABASE_SERVICE_ROLE_KEY` - Supabase service role key (keep secret!)
- [ ] `GEMINI_API_KEY` - Google Gemini API key
- [ ] `STRIPE_SECRET_KEY` - Stripe secret key
- [ ] `STRIPE_WEBHOOK_SECRET` - Stripe webhook signing secret
- [ ] `STRIPE_PRO_PRICE_ID` - Stripe Pro plan price ID
- [ ] `STRIPE_STUDIO_PRICE_ID` - Stripe Studio plan price ID
- [ ] `BUNDLR_PROVIDER_URL` - Optional Bundlr storage URL

### Secret Manager Setup
- [ ] Create secrets in Secret Manager for each server-only variable:
  ```bash
  echo -n "your-secret-value" | gcloud secrets create SUPABASE_SERVICE_ROLE_KEY --data-file=-
  echo -n "your-secret-value" | gcloud secrets create GEMINI_API_KEY --data-file=-
  echo -n "your-secret-value" | gcloud secrets create STRIPE_SECRET_KEY --data-file=-
  echo -n "your-secret-value" | gcloud secrets create STRIPE_WEBHOOK_SECRET --data-file=-
  ```
- [ ] Grant Secret Manager access to Cloud Run service account:
  ```bash
  gcloud secrets add-iam-policy-binding SECRET_NAME \
    --member="serviceAccount:cloud-run-sa@PROJECT_ID.iam.gserviceaccount.com" \
    --role="roles/secretmanager.secretAccessor"
  ```

### Environment Variable Configuration
- [ ] Create `cloudbuild.yaml` or deployment script
- [ ] Configure Cloud Run to read secrets from Secret Manager
- [ ] Set public environment variables in Cloud Run service configuration
- [ ] Document all environment variables in deployment script

---

## Build & Deployment

### Artifact Registry Setup
- [ ] Create Artifact Registry repository:
  ```bash
  gcloud artifacts repositories create avatar-forge-repo \
    --repository-format=docker \
    --location=REGION \
    --description="Docker repository for Avatar Forge"
  ```
- [ ] Configure Docker authentication:
  ```bash
  gcloud auth configure-docker REGION-docker.pkg.dev
  ```

### Cloud Build Configuration
- [ ] Create `cloudbuild.yaml` for automated builds:
  - [ ] Define build steps
  - [ ] Configure Docker build
  - [ ] Push to Artifact Registry
  - [ ] Deploy to Cloud Run
- [ ] Set up Cloud Build triggers (optional, for CI/CD)
- [ ] Test build process locally

### Manual Deployment Steps
- [ ] Build Docker image:
  ```bash
  docker build -t REGION-docker.pkg.dev/PROJECT_ID/avatar-forge-repo/avatar-forge:VERSION .
  ```
- [ ] Push to Artifact Registry:
  ```bash
  docker push REGION-docker.pkg.dev/PROJECT_ID/avatar-forge-repo/avatar-forge:VERSION
  ```
- [ ] Deploy to Cloud Run:
  ```bash
  gcloud run deploy avatar-forge \
    --image REGION-docker.pkg.dev/PROJECT_ID/avatar-forge-repo/avatar-forge:VERSION \
    --platform managed \
    --region REGION \
    --allow-unauthenticated \
    --service-account cloud-run-sa@PROJECT_ID.iam.gserviceaccount.com \
    --set-env-vars "NEXT_PUBLIC_APP_URL=https://avatar-forge-XXXXX.run.app" \
    --set-secrets "SUPABASE_SERVICE_ROLE_KEY=SUPABASE_SERVICE_ROLE_KEY:latest,GEMINI_API_KEY=GEMINI_API_KEY:latest,STRIPE_SECRET_KEY=STRIPE_SECRET_KEY:latest,STRIPE_WEBHOOK_SECRET=STRIPE_WEBHOOK_SECRET:latest"
  ```

### Cloud Run Service Configuration
- [ ] Set minimum instances: 0 (for cost optimization) or 1 (for faster cold starts)
- [ ] Set maximum instances: 10+ (adjust based on expected traffic)
- [ ] Configure CPU: 1-2 vCPU (Next.js can be CPU-intensive)
- [ ] Configure memory: 2-4 GiB (adjust based on build size and usage)
- [ ] Set timeout: 300 seconds (5 minutes) for long-running requests
- [ ] Configure concurrency: 80 (Next.js default, adjust if needed)
- [ ] Enable request timeout: 300 seconds
- [ ] Set CPU allocation: CPU always allocated (for better performance)

---

## External Services Configuration

### Supabase
- [ ] Verify Supabase project is accessible from Cloud Run
- [ ] Test database connection from Cloud Run environment
- [ ] Verify RLS policies are correctly configured
- [ ] Test authentication flow
- [ ] Verify storage buckets are accessible
- [ ] Test realtime subscriptions (if used)

### Stripe
- [ ] Update Stripe webhook endpoint to Cloud Run URL:
  - [ ] Go to Stripe Dashboard → Webhooks
  - [ ] Update endpoint: `https://your-app.run.app/api/webhooks/stripe`
  - [ ] Verify webhook secret matches `STRIPE_WEBHOOK_SECRET`
- [ ] Test webhook delivery from Stripe
- [ ] Verify Stripe API keys are production keys (not test keys)
- [ ] Test checkout flow end-to-end

### Google Gemini API
- [ ] Verify Gemini API key has proper quotas
- [ ] Test API calls from Cloud Run environment
- [ ] Monitor API usage and costs
- [ ] Set up rate limiting if needed

### Solana Network
- [ ] Verify RPC endpoint is accessible from Cloud Run
- [ ] Test Solana wallet connections
- [ ] Verify Metaplex operations work
- [ ] Test NFT minting flow (if applicable)
- [ ] Configure network (devnet vs mainnet) appropriately

### Bundlr/IPFS (if used)
- [ ] Verify Bundlr endpoints are accessible
- [ ] Test file uploads from Cloud Run
- [ ] Verify storage configuration

---

## Security & Compliance

### Security Headers
- [ ] Configure security headers in `next.config.ts`:
  - [ ] Content-Security-Policy
  - [ ] X-Frame-Options
  - [ ] X-Content-Type-Options
  - [ ] Referrer-Policy
  - [ ] Permissions-Policy
- [ ] Test headers with security scanner

### Authentication & Authorization
- [ ] Verify Supabase auth middleware works correctly
- [ ] Test CSRF protection
- [ ] Verify rate limiting is active
- [ ] Test unauthorized access is blocked

### Secrets Management
- [ ] Verify no secrets are hardcoded in code
- [ ] Ensure all secrets are in Secret Manager
- [ ] Rotate secrets regularly
- [ ] Use least privilege for service accounts

### Network Security
- [ ] Configure Cloud Run ingress: Allow all traffic (or restrict to specific sources)
- [ ] Set up Cloud Armor (optional, for DDoS protection)
- [ ] Configure VPC connector if needed (for private resources)

### Data Protection
- [ ] Verify HTTPS is enforced (Cloud Run default)
- [ ] Ensure sensitive data is encrypted at rest
- [ ] Verify database connections use SSL/TLS

---

## Monitoring & Logging

### Cloud Logging
- [ ] Verify logs are being written to Cloud Logging
- [ ] Set up log-based metrics for errors
- [ ] Create log sinks for long-term storage (optional)
- [ ] Configure log retention policies

### Cloud Monitoring
- [ ] Set up uptime checks for health endpoint
- [ ] Create alerting policies for:
  - [ ] High error rates
  - [ ] High latency
  - [ ] Low availability
  - [ ] Resource exhaustion
- [ ] Configure notification channels (email, Slack, etc.)

### Application Monitoring
- [ ] Verify PostHog/Mixpanel analytics work (if configured)
- [ ] Set up error tracking
- [ ] Monitor API response times
- [ ] Track user sessions

### Performance Monitoring
- [ ] Monitor Cloud Run metrics:
  - [ ] Request count
  - [ ] Request latency
  - [ ] CPU utilization
  - [ ] Memory utilization
  - [ ] Instance count
- [ ] Set up dashboards in Cloud Console

---

## Performance Optimization

### Build Optimization
- [ ] Enable Next.js standalone output
- [ ] Optimize bundle size (analyze with `@next/bundle-analyzer`)
- [ ] Enable compression (gzip/brotli)
- [ ] Optimize images (Next.js Image component)
- [ ] Minimize dependencies

### Runtime Optimization
- [ ] Configure appropriate CPU and memory
- [ ] Set minimum instances to reduce cold starts (if budget allows)
- [ ] Optimize database queries
- [ ] Implement caching where appropriate
- [ ] Use CDN for static assets (Cloud CDN with Cloud Run)

### Cold Start Mitigation
- [ ] Minimize Docker image size
- [ ] Use multi-stage builds
- [ ] Lazy load heavy dependencies
- [ ] Consider keeping minimum instances > 0

---

## Testing & Validation

### Pre-Deployment Testing
- [ ] Run full test suite: `npm test` (if tests exist)
- [ ] Test Docker build locally
- [ ] Test all API endpoints
- [ ] Test authentication flows
- [ ] Test payment flows (with test cards)
- [ ] Test file uploads/downloads
- [ ] Test error handling

### Smoke Tests
- [ ] Health check endpoint returns 200
- [ ] Homepage loads correctly
- [ ] User can sign up/login
- [ ] Avatar generation works
- [ ] Stripe checkout works (test mode)
- [ ] Webhooks are received

### Load Testing
- [ ] Run load tests with realistic traffic
- [ ] Monitor resource usage under load
- [ ] Verify auto-scaling works
- [ ] Test failure scenarios

### Security Testing
- [ ] Run security scan on Docker image
- [ ] Test for common vulnerabilities
- [ ] Verify secrets are not exposed
- [ ] Test rate limiting
- [ ] Test CSRF protection

---

## Post-Deployment

### Domain Configuration
- [ ] Set up custom domain (optional):
  ```bash
  gcloud run domain-mappings create \
    --service avatar-forge \
    --domain your-domain.com \
    --region REGION
  ```
- [ ] Update DNS records
- [ ] Configure SSL certificate (automatic with Cloud Run)
- [ ] Update `NEXT_PUBLIC_APP_URL` with custom domain

### CDN Configuration (Optional)
- [ ] Set up Cloud CDN for static assets
- [ ] Configure cache policies
- [ ] Test CDN performance

### Backup & Recovery
- [ ] Document rollback procedure
- [ ] Test rollback process
- [ ] Set up automated backups (if applicable)
- [ ] Document disaster recovery plan

### Documentation
- [ ] Update deployment documentation
- [ ] Document environment variables
- [ ] Create runbook for common issues
- [ ] Document monitoring and alerting setup

### Team Access
- [ ] Grant team members appropriate IAM roles
- [ ] Set up CI/CD access (if using Cloud Build)
- [ ] Document access procedures

---

## Troubleshooting Checklist

### Common Issues
- [ ] **Cold starts too slow**: Increase minimum instances or optimize image size
- [ ] **Out of memory**: Increase memory allocation
- [ ] **Timeout errors**: Increase timeout or optimize slow endpoints
- [ ] **Database connection issues**: Verify network connectivity and credentials
- [ ] **Secret access denied**: Check IAM permissions for Secret Manager
- [ ] **Build failures**: Check Cloud Build logs and Dockerfile
- [ ] **Environment variables not set**: Verify Cloud Run service configuration

### Debugging Commands
```bash
# View Cloud Run logs
gcloud run services logs read avatar-forge --region REGION

# Check service configuration
gcloud run services describe avatar-forge --region REGION

# Test health endpoint
curl https://your-app.run.app/api/health

# View build logs
gcloud builds list --limit=10
```

---

## Cost Optimization

### Resource Optimization
- [ ] Right-size CPU and memory based on actual usage
- [ ] Set appropriate min/max instances
- [ ] Use minimum instances = 0 if acceptable cold starts
- [ ] Monitor and optimize request timeouts

### Monitoring Costs
- [ ] Set up billing alerts
- [ ] Monitor Cloud Run costs
- [ ] Track external API costs (Gemini, Stripe, etc.)
- [ ] Review and optimize unused resources

---

## Next Steps After Deployment

1. [ ] Monitor application for 24-48 hours
2. [ ] Gather performance metrics
3. [ ] Optimize based on real-world usage
4. [ ] Set up automated deployments (CI/CD)
5. [ ] Schedule regular security audits
6. [ ] Plan for scaling based on growth

---

## Additional Resources

- [Cloud Run Documentation](https://cloud.google.com/run/docs)
- [Next.js Deployment Guide](https://nextjs.org/docs/deployment)
- [Docker Best Practices](https://docs.docker.com/develop/dev-best-practices/)
- [Google Cloud Security Best Practices](https://cloud.google.com/security/best-practices)

---

**Last Updated**: [Date]
**Deployment Target**: Google Cloud Run
**Application**: Next.js 15 Avatar Forge
**Status**: Pre-Deployment

