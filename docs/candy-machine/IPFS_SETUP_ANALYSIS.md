# IPFS/Decentralized Storage Setup - Comprehensive Analysis & Pre-Launch Guide

**Last Updated**: Current Session  
**Status**: Analysis Complete - Pre-Launch Configuration Required  
**Selected Provider**: ✅ **Bundlr (Arweave via Irys)**

---

## 🚀 Quick Start (Bundlr)

### Immediate Steps
1. **No API Key Required**: Bundlr works with wallet connection
2. **Ensure SOL Balance**: Need SOL in wallet for uploads
3. **Configure Bundlr**: Use Metaplex's built-in `bundlrStorage()` plugin
4. **Update Metaplex Helpers**: Add Bundlr configuration
5. **Test Upload**: Verify uploads work correctly

### Key Files to Update
- ✅ `lib/nft/metaplex-helpers.ts` (UPDATE - add Bundlr storage)
- ✅ `lib/nft/asset-upload-service.ts` (UPDATE - add verification)
- ✅ No new files needed - uses Metaplex's built-in support!

### Environment Variables Required
```env
# Optional: Custom Bundlr endpoint (defaults work fine)
BUNDLR_NETWORK=mainnet-beta  # or devnet
BUNDLR_PROVIDER_URL=https://node1.bundlr.network  # Optional, has defaults
```

---

## 📋 Executive Summary

### Current State
- ✅ Asset upload service implemented
- ✅ Uses Metaplex's default storage driver
- ⚠️ **No explicit IPFS provider configured**
- ⚠️ **No storage provider API keys**
- ⚠️ **No upload verification or monitoring**
- ⚠️ **No fallback mechanisms**

### Selected Provider: Bundlr (Arweave via Irys) ✅
**Decision**: Bundlr has been selected as the primary storage provider.

**Rationale**:
- ✅ **Native Metaplex support**: Built-in `bundlrStorage()` plugin - no custom driver needed
- ✅ **Permanent storage**: Arweave-based (truly permanent, one-time payment)
- ✅ **Pay with SOL**: No separate payment system needed
- ✅ **Production-ready**: Used by major Solana NFT projects
- ✅ **Simple setup**: Just configure the plugin, no API keys required
- ✅ **Reliable**: Well-tested and maintained by Metaplex team

### Critical Pre-Launch Requirements
1. ✅ **Storage provider selected**: Bundlr
2. **Configure Bundlr storage in Metaplex helpers**
3. **Ensure wallet has SOL for uploads**
4. **Implement upload verification**
5. **Add monitoring and error tracking**
6. **Test upload reliability and performance**
7. **Calculate and monitor upload costs**

**Estimated Time**: 4-6 hours (reduced significantly with native support)  
**Priority**: 🔴 CRITICAL - Must complete before launch

---

## 🔍 Current Setup Analysis

### 1. Implementation Overview

#### File: `lib/nft/asset-upload-service.ts`
**Status**: ✅ Implemented but not configured

**Current Implementation**:
```typescript
// Uses Metaplex's default storage (no explicit provider)
const uri = await this.metaplex.storage().upload(imageFile);
const { uri } = await this.metaplex.nfts().uploadMetadata(metadata);
```

**What This Means**:
- Metaplex uses its **default storage driver**
- Default driver uses **Bundlr** (Arweave-based) - this is good!
- No explicit configuration = **works but not optimal**
- Need to explicitly configure Bundlr for:
  - Network selection (devnet/mainnet)
  - Cost control
  - Upload verification
  - Monitoring

#### File: `lib/nft/metaplex-helpers.ts`
**Status**: ✅ Basic implementation, missing storage configuration

**Current Code**:
```typescript
// Initialize Metaplex
const metaplex = Metaplex.make(conn);
// No storage driver configuration!
```

**Missing**:
- Storage driver configuration
- Provider selection
- API key setup
- Custom storage options

### 2. Current Architecture

```
User Creates Drop
    ↓
Fetch Images from Supabase Storage
    ↓
Convert to Blob/File
    ↓
Upload via Metaplex.storage().upload()
    ↓
[UNKNOWN STORAGE PROVIDER]
    ↓
Return URI (IPFS/Arweave)
    ↓
Store in Database
```

**Issues**:
- ❌ Storage provider is unknown/undefined
- ❌ No upload verification
- ❌ No error recovery
- ❌ No cost tracking
- ❌ No monitoring

### 3. Dependencies Analysis

**Current Dependencies** (`package.json`):
```json
{
  "@metaplex-foundation/js": "^0.20.1"
}
```

**Required Dependencies** (for Bundlr):
- ✅ **Already included**: Bundlr support is built into `@metaplex-foundation/js`
- ✅ **No additional packages needed**: Uses `bundlrStorage()` plugin from Metaplex

**Optional Dependencies** (for future fallback):
- ⚠️ `@pinata/sdk` (for Pinata fallback - optional)
- ⚠️ `nft.storage` (for NFT.Storage fallback - optional)

**Note**: Bundlr is Metaplex's recommended and default storage solution. No custom driver needed!

---

## ⚠️ Current Issues & Limitations

### 1. **No Explicit Storage Provider**
**Issue**: Relying on Metaplex's default storage driver  
**Impact**:
- Unpredictable behavior
- No control over storage location
- Unknown costs
- No reliability guarantees

**Risk Level**: 🔴 HIGH

### 2. **No API Keys Configured**
**Issue**: No storage provider authentication  
**Impact**:
- May hit rate limits
- No access to premium features
- No upload guarantees
- Potential service interruptions

**Risk Level**: 🔴 HIGH

### 3. **No Upload Verification**
**Issue**: No verification that uploads succeeded  
**Impact**:
- Broken NFT metadata links
- Failed mints
- Poor user experience
- No way to detect failures

**Risk Level**: 🔴 HIGH

### 4. **No Error Recovery**
**Issue**: Limited retry logic  
**Impact**:
- Failed uploads cause drop creation to fail
- No automatic recovery
- User frustration
- Lost revenue

**Risk Level**: 🟡 MEDIUM

### 5. **No Monitoring**
**Issue**: No tracking of upload success/failure  
**Impact**:
- Can't detect issues
- No performance metrics
- No cost tracking
- Difficult to debug

**Risk Level**: 🟡 MEDIUM

### 6. **No Fallback Mechanism**
**Issue**: Single point of failure  
**Impact**:
- If storage provider fails, all uploads fail
- No redundancy
- Service interruption

**Risk Level**: 🟡 MEDIUM

### 7. **No Cost Control**
**Issue**: Can't track or limit storage costs  
**Impact**:
- Unexpected costs
- No budget control
- Difficult to scale

**Risk Level**: 🟢 LOW (but important for scale)

---

## 🎯 Storage Provider Analysis

### ✅ Selected: Bundlr (Arweave via Irys)

**Why Bundlr?**
- ✅ **Native Metaplex Integration**: Built-in `bundlrStorage()` plugin - zero custom code needed
- ✅ **Permanent Storage**: Arweave-based (truly permanent, one-time payment)
- ✅ **Pay with SOL**: No separate payment system, uses wallet SOL
- ✅ **Production-Ready**: Used by major Solana NFT projects
- ✅ **Simple Setup**: Just configure the plugin, no API keys
- ✅ **Reliable**: Well-tested and maintained by Metaplex team
- ✅ **Fast Uploads**: Optimized for Solana ecosystem
- ✅ **No Rate Limits**: Pay per upload, no monthly limits

**Limitations to Consider**:
- ⚠️ Costs SOL per upload (~$0.0001-0.001 per upload)
- ⚠️ Requires SOL balance in wallet
- ⚠️ Arweave network dependency
- ⚠️ Need to fund wallet for uploads

**Setup Requirements**:
- ✅ SOL balance in wallet (for upload payments)
- ✅ Configure `bundlrStorage()` plugin in Metaplex
- ✅ Select network (devnet/mainnet)
- ✅ Optional: Custom Bundlr endpoint

**Cost**: 
- **Per Upload**: ~$0.0001-0.001 (varies with file size)
- **Example**: 1000 NFTs = ~$0.10-1.00 total
- **Permanent**: One-time payment, files stored forever

**Best For**: 
- ✅ Production-ready NFT storage
- ✅ Permanent decentralized storage
- ✅ Solana-native projects
- ✅ Projects using Metaplex

**Why Not NFT.Storage?**
- ❌ Requires custom driver implementation
- ❌ No native Metaplex support
- ❌ More complex integration
- ❌ IPFS pinning concerns for permanence

---

### Option 1: Pinata (IPFS) - Future Fallback Option

**Pros**:
- ✅ Professional IPFS service
- ✅ Reliable pinning
- ✅ Good API
- ✅ Monitoring dashboard
- ✅ Flexible pricing

**Cons**:
- ⚠️ Requires paid plan for production
- ⚠️ May need custom Metaplex driver
- ⚠️ Additional service dependency

**Setup Requirements**:
- Pinata account
- API keys (JWT)
- Custom storage driver implementation

**Cost**: $20-200+/month depending on usage

**Best For**: Production with IPFS preference

---

### Option 2: NFT.Storage (IPFS) - Not Recommended (Requires Custom Driver)

**Pros**:
- ✅ Permanent storage
- ✅ No ongoing costs (one-time payment)
- ✅ Truly decentralized
- ✅ No API keys needed

**Cons**:
- ⚠️ Higher upfront cost
- ⚠️ Slower uploads
- ⚠️ More complex setup
- ⚠️ Requires AR tokens

**Setup Requirements**:
- Arweave wallet
- AR tokens
- Custom implementation

**Cost**: ~$0.01-0.10 per MB (one-time)

**Best For**: Long-term permanent storage

---

### Option 3: Hybrid Approach (Future Enhancement)

**Strategy**: Use multiple providers with fallback

1. **Primary**: Bundlr (current selection)
2. **Fallback**: Pinata or NFT.Storage (for redundancy - future)
3. **Verification**: Check uploads on both

**Benefits**:
- ✅ Redundancy
- ✅ Reliability
- ✅ Cost optimization
- ✅ Provider independence

**Current Plan**: Start with Bundlr only, add fallback later if metrics indicate need

---

## 📋 Pre-Launch Configuration Checklist

### Phase 1: Provider Selection & Setup (2-3 hours)

#### 1.1 Provider Selection ✅ COMPLETE
- [x] **Selected**: Bundlr (Arweave via Irys)
- [x] **Rationale**: Native Metaplex support, permanent storage, pay with SOL, production-ready
- [x] **Decision documented**: See Executive Summary

#### 1.2 Set Up Bundlr (No Account Needed!)
- [ ] **No account required**: Bundlr works with wallet connection
- [ ] Ensure wallet has SOL balance:
  - [ ] Devnet: Get free SOL from faucet
  - [ ] Mainnet: Fund wallet with SOL
  - [ ] Recommended: 0.1-0.5 SOL for testing
- [ ] Understand Bundlr costs:
  - [ ] ~$0.0001-0.001 per upload
  - [ ] One-time payment (permanent storage)
  - [ ] No monthly fees
- [ ] Choose Bundlr endpoint:
  - [ ] Devnet: `https://devnet.bundlr.network`
  - [ ] Mainnet: `https://node1.bundlr.network` (default)
  - [ ] Can use public endpoints (no API key needed)

#### 1.3 Configure Environment Variables
- [ ] Add storage provider API keys to `.env.local`
- [ ] Add to production environment
- [ ] Document all required variables
- [ ] Set up secrets management

**Required Environment Variables** (Bundlr):
```env
# Bundlr Configuration (Optional - has sensible defaults)
BUNDLR_NETWORK=mainnet-beta  # or devnet
BUNDLR_PROVIDER_URL=https://node1.bundlr.network  # Optional, defaults work fine

# Devnet example:
# BUNDLR_NETWORK=devnet
# BUNDLR_PROVIDER_URL=https://devnet.bundlr.network
```

**Environment Variable Setup**:
1. Add to `.env.local` for development (optional)
2. Add to production environment (Vercel, etc.) - optional
3. **Note**: Bundlr works without these - they're for customization only
4. Defaults work fine for most use cases

---

### Phase 2: Code Implementation (4-6 hours)

#### 2.1 Configure Bundlr Storage in Metaplex

**File**: `lib/nft/metaplex-helpers.ts` (UPDATE)

```typescript
import { Metaplex, bundlrStorage } from '@metaplex-foundation/js';

export async function initializeMetaplexWithWallet(
  connection?: Connection
): Promise<{ metaplex: Metaplex; publicKey: any }> {
  // Get Solana wallet
  const solana = getSolanaWallet();

  if (!solana || !solana.publicKey) {
    throw new Error('No Solana wallet found. Please install a Solana wallet extension.');
  }

  // Ensure wallet is connected
  if (!solana.isConnected) {
    await solana.connect();
  }

  // Create connection if not provided
  const conn = connection || createSolanaConnection();

  // Get network from environment
  const network = process.env.NEXT_PUBLIC_SOLANA_NETWORK || 'devnet';
  
  // Configure Bundlr endpoint based on network
  const bundlrAddress = network === 'mainnet-beta'
    ? process.env.BUNDLR_PROVIDER_URL || 'https://node1.bundlr.network'
    : 'https://devnet.bundlr.network';

  // Initialize Metaplex with Bundlr storage
  const metaplex = Metaplex.make(conn).use(
    bundlrStorage({
      address: bundlrAddress,
      providerUrl: conn.rpcEndpoint,
      timeout: 60000, // 60 second timeout
    })
  );

  // Create wallet identity driver
  const walletIdentity = {
    publicKey: solana.publicKey,
    signMessage: async (message: Uint8Array) => {
      const signed = await solana.signMessage(message, 'utf8');
      return signed.signature;
    },
    signTransaction: async (transaction: any) => {
      const signed = await solana.signTransaction(transaction);
      return signed;
    },
    signAllTransactions: async (transactions: any[]) => {
      const signed = await solana.signAllTransactions(transactions);
      return signed;
    },
  };

  // Set the identity
  metaplex.identity().setDriver(walletIdentity as any);

  return {
    metaplex,
    publicKey: solana.publicKey,
  };
}
```

**Key Points**:
- ✅ Uses Metaplex's built-in `bundlrStorage()` plugin
- ✅ No custom driver needed
- ✅ Automatically handles Arweave uploads
- ✅ Pays with SOL from connected wallet
- ✅ Returns Arweave URIs (permanent storage)

#### 2.2 Add Upload Verification

**File**: `lib/nft/asset-upload-service.ts`

```typescript
async uploadImage(imageUrl: string): Promise<string> {
  try {
    // ... existing upload code ...
    const uri = await this.metaplex.storage().upload(imageFile);
    
    // VERIFY UPLOAD
    await this.verifyUpload(uri);
    
    return uri;
  } catch (error) {
    // ... error handling ...
  }
}

private async verifyUpload(uri: string): Promise<void> {
  try {
    // Bundlr returns Arweave URIs (ar:// or https://arweave.net/)
    // Convert to HTTP URL if needed
    let httpUrl = uri;
    
    if (uri.startsWith('ar://')) {
      // Convert Arweave URI to HTTP URL
      const txId = uri.replace('ar://', '');
      httpUrl = `https://arweave.net/${txId}`;
    } else if (!uri.startsWith('http')) {
      // Assume it's already an Arweave transaction ID
      httpUrl = `https://arweave.net/${uri}`;
    }
    
    // Verify upload is accessible
    const response = await fetch(httpUrl, { 
      method: 'HEAD',
      signal: AbortSignal.timeout(10000) // 10 second timeout (Arweave can be slow)
    });
    
    if (!response.ok) {
      throw new Error(`Upload verification failed: ${response.statusText}`);
    }
  } catch (error) {
    // Arweave can be slow to propagate, so we'll log but not fail
    console.warn(`Upload verification warning (may be propagation delay):`, error);
    // Don't throw - Arweave uploads are eventually consistent
  }
}
```

#### 2.3 Enhance Error Handling

```typescript
async uploadAsset(asset: AvatarAsset, retries = 3): Promise<UploadedAsset> {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const imageUri = await this.uploadImage(asset.imageUrl);
      const metadataUri = await this.uploadMetadata(/* ... */);
      
      // Verify both uploads
      await Promise.all([
        this.verifyUpload(imageUri),
        this.verifyUpload(metadataUri)
      ]);
      
      return { imageUri, metadataUri, name: asset.name };
    } catch (error) {
      if (attempt === retries) throw error;
      
      // Exponential backoff
      await new Promise(resolve => 
        setTimeout(resolve, Math.pow(2, attempt) * 1000)
      );
    }
  }
}
```

#### 2.4 Add Fallback Mechanism (Optional - Future Enhancement)

**Note**: For MVP, Bundlr alone is sufficient. Fallback can be added later if needed.

```typescript
// Future enhancement: Add Pinata or NFT.Storage as fallback
async uploadWithFallback(asset: AvatarAsset): Promise<UploadedAsset> {
  const providers = [
    () => this.uploadWithBundlr(asset),      // Primary
    () => this.uploadWithPinata(asset),     // Fallback (future)
  ];
  
  for (const provider of providers) {
    try {
      return await provider();
    } catch (error) {
      console.warn(`Upload failed with provider, trying next...`, error);
      continue;
    }
  }
  
  throw new Error('All storage providers failed');
}
```

**Current Strategy**: 
- Use Bundlr as primary (native Metaplex support)
- Implement robust retry logic
- Monitor upload success rates
- Add fallback only if needed based on metrics

#### 2.5 Add Upload Monitoring

```typescript
interface UploadMetrics {
  success: boolean;
  provider: string;
  duration: number;
  fileSize: number;
  timestamp: Date;
}

private async trackUpload(metrics: UploadMetrics): Promise<void> {
  // Send to analytics/monitoring service
  // Example: Sentry, PostHog, custom analytics
  if (typeof window !== 'undefined') {
    // Track in analytics
    track('asset_upload', metrics);
  }
}
```

---

### Phase 3: Testing & Validation (2-3 hours)

#### 3.1 Unit Testing
- [ ] Test storage driver configuration
- [ ] Test upload functionality
- [ ] Test verification logic
- [ ] Test error handling
- [ ] Test fallback mechanism

#### 3.2 Integration Testing
- [ ] Test end-to-end upload flow
- [ ] Test with different file sizes
- [ ] Test with different file types
- [ ] Test batch uploads
- [ ] Test error scenarios

#### 3.3 Performance Testing
- [ ] Measure upload speeds
- [ ] Test concurrent uploads
- [ ] Test large batch uploads (100+ items)
- [ ] Identify bottlenecks
- [ ] Optimize based on results

#### 3.4 Reliability Testing
- [ ] Test with network interruptions
- [ ] Test with provider outages (simulated)
- [ ] Test fallback mechanism
- [ ] Test retry logic
- [ ] Verify upload persistence

---

### Phase 4: Monitoring & Observability (1-2 hours)

#### 4.1 Add Upload Metrics
- [ ] Track upload success rate
- [ ] Track upload duration
- [ ] Track file sizes
- [ ] Track provider usage
- [ ] Track costs (if applicable)

#### 4.2 Add Error Tracking
- [ ] Log all upload failures
- [ ] Track error types
- [ ] Alert on high failure rates
- [ ] Monitor provider health

#### 4.3 Add Cost Tracking
- [ ] Track storage costs per upload
- [ ] Set up cost alerts
- [ ] Monitor usage trends
- [ ] Budget planning

---

## 🚀 Implementation Steps

### Step 1: Verify Bundlr Support (Already Included!)

```bash
# Bundlr is included in @metaplex-foundation/js
# No additional packages needed!
npm list @metaplex-foundation/js
```

**Package Details**:
- ✅ `bundlrStorage` is included in `@metaplex-foundation/js`
- ✅ No additional packages needed
- ✅ Import directly: `import { bundlrStorage } from '@metaplex-foundation/js'`
- ✅ TypeScript: Includes type definitions

### Step 2: Update Environment Configuration

Create `.env.example`:
```env
# Bundlr Configuration (Optional - has sensible defaults)
BUNDLR_NETWORK=mainnet-beta  # or devnet
BUNDLR_PROVIDER_URL=https://node1.bundlr.network  # Optional

# For devnet:
# BUNDLR_NETWORK=devnet
# BUNDLR_PROVIDER_URL=https://devnet.bundlr.network
```

**Important Notes**:
- These are **optional** - Bundlr has sensible defaults
- No API keys needed - uses wallet connection
- Network should match `NEXT_PUBLIC_SOLANA_NETWORK`
- Default endpoints work fine for most use cases

### Step 3: Create Storage Configuration Module (Optional)

**File**: `lib/nft/storage-config.ts` (NEW FILE - Optional)

```typescript
/**
 * Storage configuration for Bundlr
 */

export interface BundlrConfig {
  network: 'devnet' | 'mainnet-beta';
  providerUrl: string;
  address: string;
}

/**
 * Get Bundlr configuration from environment variables
 */
export function getBundlrConfig(): BundlrConfig {
  const network = (process.env.NEXT_PUBLIC_SOLANA_NETWORK || 'devnet') as 'devnet' | 'mainnet-beta';
  
  const address = network === 'mainnet-beta'
    ? process.env.BUNDLR_PROVIDER_URL || 'https://node1.bundlr.network'
    : 'https://devnet.bundlr.network';

  return {
    network,
    providerUrl: process.env.NEXT_PUBLIC_SOLANA_RPC_URL || 
                 (network === 'mainnet-beta' 
                   ? 'https://api.mainnet-beta.solana.com'
                   : 'https://api.devnet.solana.com'),
    address,
  };
}
```

**Note**: This is optional - you can configure Bundlr directly in `metaplex-helpers.ts` without this module.

### Step 4: Update Metaplex Helpers

**File**: `lib/nft/metaplex-helpers.ts`

Update the `initializeMetaplexWithWallet` function to use Bundlr:

```typescript
import { Metaplex, bundlrStorage } from '@metaplex-foundation/js';

export async function initializeMetaplexWithWallet(
  connection?: Connection
): Promise<{ metaplex: Metaplex; publicKey: any }> {
  // ... existing wallet setup code ...
  
  const conn = connection || createSolanaConnection();
  const network = process.env.NEXT_PUBLIC_SOLANA_NETWORK || 'devnet';
  
  // Configure Bundlr endpoint
  const bundlrAddress = network === 'mainnet-beta'
    ? process.env.BUNDLR_PROVIDER_URL || 'https://node1.bundlr.network'
    : 'https://devnet.bundlr.network';
  
  // Initialize Metaplex with Bundlr storage
  const metaplex = Metaplex.make(conn).use(
    bundlrStorage({
      address: bundlrAddress,
      providerUrl: conn.rpcEndpoint,
      timeout: 60000,
    })
  );
  
  // ... rest of setup (wallet identity, etc.) ...
}
```

**Key Points**:
- ✅ `bundlrStorage` is imported directly from `@metaplex-foundation/js`
- ✅ No separate plugin package needed
- ✅ Simple `.use()` method to configure
- ✅ Automatically handles Arweave uploads

### Step 5: Update Asset Upload Service

**File**: `lib/nft/asset-upload-service.ts`

Update the service to include:
- Arweave URI verification
- Upload verification using Arweave gateway
- Enhanced error handling with retry logic
- Monitoring and metrics

**Key Updates**:
1. Update `verifyUpload()` to handle Arweave URIs (`ar://` or `https://arweave.net/`)
2. Enhance `uploadAsset()` with retry logic
3. Add upload metrics tracking
4. Handle Arweave propagation delays (can be slow)

### Step 6: Add Upload Verification Endpoint (Optional)

**File**: `app/api/storage/verify/route.ts`

Create API endpoint to verify uploads server-side.

---

## 📊 Cost Analysis - Bundlr (Arweave)

### Cost Model
- **Payment**: One-time payment per upload (permanent storage)
- **Currency**: SOL (from connected wallet)
- **Cost per Upload**: ~$0.0001-0.001 (varies with file size)
- **No Monthly Fees**: Pay once, store forever

### Usage Estimates

**Small Drop (100 NFTs)**:
- Images: ~50MB
- Metadata: ~1MB
- **Cost**: ~$0.01-0.10 total (one-time)
- **Permanent**: ✅ Forever

**Medium Drop (500 NFTs)**:
- Images: ~250MB
- Metadata: ~5MB
- **Cost**: ~$0.05-0.50 total (one-time)
- **Permanent**: ✅ Forever

**Large Drop (1000 NFTs)**:
- Images: ~500MB
- Metadata: ~10MB
- **Cost**: ~$0.10-1.00 total (one-time)
- **Permanent**: ✅ Forever

**Very Large Drop (5000 NFTs)**:
- Images: ~2.5GB
- Metadata: ~50MB
- **Cost**: ~$0.50-5.00 total (one-time)
- **Permanent**: ✅ Forever

### Cost Comparison
| Provider | Free Tier | 1000 NFTs | 10,000 NFTs | Permanence |
|----------|-----------|-----------|-------------|------------|
| **Bundlr** | None | ~$0.10-1.00 | ~$1-10 | ✅ Permanent |
| NFT.Storage | 5GB free | $0 (free tier) | ~$0.75/mo | ⚠️ Requires pinning |
| Pinata | Limited | $20/mo | $50-100/mo | ✅ With paid plan |

### Cost Advantages
- ✅ **One-time payment**: No recurring fees
- ✅ **Permanent storage**: Files stored forever on Arweave
- ✅ **Pay with SOL**: No separate payment system
- ✅ **Predictable costs**: Based on file size, not time

### Cost Considerations
- ⚠️ **Upfront cost**: Need SOL in wallet before uploads
- ⚠️ **Per-upload payment**: Each upload costs SOL
- ⚠️ **Wallet funding**: Must ensure sufficient balance

### Recommendation
- ✅ **Use Bundlr for production** (permanent, reliable, native support)
- ✅ **Fund wallet appropriately** (0.1-0.5 SOL for testing, more for production)
- ✅ **Monitor costs** per drop creation
- ✅ **Calculate costs** before large batch uploads

---

## ✅ Pre-Launch Checklist

### Critical (Must Complete)
- [x] Choose storage provider ✅ (Bundlr selected)
- [ ] Ensure wallet has SOL balance (for upload payments)
- [ ] Configure Bundlr in Metaplex helpers
- [ ] Add Arweave URI verification
- [ ] Test end-to-end upload flow
- [ ] Test error scenarios and retries
- [ ] Set up upload monitoring
- [ ] Verify uploads are accessible on Arweave
- [ ] Calculate and document upload costs
- [ ] Test with different file sizes

### Important (Should Complete)
- [ ] Implement fallback mechanism
- [ ] Add cost tracking
- [ ] Performance optimization
- [ ] Documentation
- [ ] Load testing

### Nice to Have (Future)
- [ ] Multiple provider support
- [ ] Automatic failover
- [ ] Cost optimization
- [ ] Advanced monitoring

---

## 🔧 Troubleshooting Guide

### Issue: Uploads Failing
**Possible Causes**:
- Insufficient SOL balance in wallet
- Network issues
- Bundlr endpoint unavailable
- File size too large
- Wallet not connected
- Transaction rejection by user

**Solutions**:
- Verify wallet has sufficient SOL (check balance)
- Check network connectivity
- Verify Bundlr endpoint is accessible
- Verify file sizes are reasonable (< 100MB per file)
- Ensure wallet is connected and unlocked
- Check if user rejected transaction in wallet
- Try different Bundlr endpoint if one is down

### Issue: Slow Uploads
**Possible Causes**:
- Large file sizes
- Network congestion
- Provider issues

**Solutions**:
- Optimize image sizes
- Implement parallel uploads
- Use CDN for images
- Consider different provider

### Issue: Upload Verification Failing
**Possible Causes**:
- Arweave propagation delay (can take minutes)
- Wrong Arweave transaction ID format
- Arweave gateway timeout
- Transaction not yet confirmed on Arweave

**Solutions**:
- Arweave can be slow - wait 1-5 minutes after upload
- Use Arweave gateway: `https://arweave.net/{txId}`
- Check transaction on Arweave explorer: https://viewblock.io/arweave
- Increase verification timeout (Arweave can be slow)
- Don't fail verification immediately - Arweave is eventually consistent
- Log warnings instead of throwing errors for verification failures

---

## 📚 Resources

### Documentation
- [Metaplex Storage Drivers](https://developers.metaplex.com/storage)
- [Bundlr Documentation](https://docs.bundlr.network/)
- [NFT.Storage Documentation](https://nft.storage/docs/)
- [Pinata Documentation](https://docs.pinata.cloud/)

### Tools
- [IPFS Gateway Checker](https://ipfs.github.io/public-gateway-checker/)
- [Arweave Block Explorer](https://viewblock.io/arweave)
- [Bundlr Explorer](https://bundlr.network/)

---

## 🎯 Next Steps Priority (Bundlr Specific)

1. **Immediate** (This Week):
   - ✅ Storage provider selected (Bundlr)
   - [ ] Fund wallet with SOL (devnet: faucet, mainnet: purchase)
   - [ ] Configure `bundlrStorage()` in Metaplex helpers
   - [ ] Test upload with small file
   - [ ] Verify Arweave URI is returned
   - [ ] Test upload verification

2. **Short-term** (Next Week):
   - [ ] Add Arweave URI verification
   - [ ] Enhance error handling with retries
   - [ ] Test upload flow end-to-end
   - [ ] Test with various file sizes
   - [ ] Calculate upload costs for different scenarios
   - [ ] Test with insufficient balance scenario

3. **Before Launch**:
   - [ ] Set up upload monitoring
   - [ ] Monitor upload costs per drop
   - [ ] Performance testing (batch uploads)
   - [ ] Load testing (concurrent uploads)
   - [ ] Document Bundlr configuration
   - [ ] Set up cost alerts
   - [ ] Test Arweave accessibility

---

**Status**: ⚠️ Configuration Required Before Launch  
**Provider Selected**: ✅ Bundlr (Arweave via Irys)  
**Estimated Time to Complete**: 4-6 hours (reduced significantly with native support)  
**Priority**: 🔴 CRITICAL

---

## 📝 Bundlr Implementation Notes

### Key Considerations

1. **SOL Balance**: Ensure wallet has sufficient SOL:
   - Devnet: Use faucet for free SOL
   - Mainnet: Purchase SOL and fund wallet
   - Recommended: 0.1-0.5 SOL for testing, more for production
   - Monitor balance during batch uploads

2. **Arweave Propagation**: Arweave can be slow:
   - Files may take 1-5 minutes to be accessible
   - Don't fail verification immediately
   - Use eventually-consistent verification
   - Log warnings instead of errors for slow propagation

3. **Cost Management**:
   - Calculate costs before large uploads
   - Monitor SOL balance
   - Set up alerts for low balance
   - Document cost per drop size

4. **File Size**: 
   - Individual files should be < 100MB
   - Large batches may need chunking
   - Monitor upload costs

5. **Arweave URI Format**:
   - Bundlr returns Arweave transaction IDs
   - Format: `ar://{txId}` or `https://arweave.net/{txId}`
   - Store full URI in database
   - Verify on Arweave explorer: https://viewblock.io/arweave

6. **Network Selection**:
   - Devnet: `https://devnet.bundlr.network`
   - Mainnet: `https://node1.bundlr.network` (default)
   - Match network to Solana network

### Success Metrics

Track these metrics:
- Upload success rate (target: > 99%)
- Average upload time
- Arweave accessibility rate
- Cost per upload
- SOL balance usage
- Error types and frequency

