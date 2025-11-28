# IPFS/Decentralized Storage Setup - Comprehensive Analysis & Pre-Launch Guide

**Last Updated**: Current Session  
**Status**: Analysis Complete - Pre-Launch Configuration Required  
**Selected Provider**: ✅ **NFT.Storage**

---

## 🚀 Quick Start (NFT.Storage)

### Immediate Steps
1. **Get API Key**: Sign up at https://nft.storage and generate API key
2. **Install Package**: `npm install nft.storage`
3. **Set Environment Variable**: `NEXT_PUBLIC_NFT_STORAGE_API_KEY=your_key`
4. **Implement Driver**: Create NFT.Storage driver (see Step 2.1)
5. **Configure Metaplex**: Update `metaplex-helpers.ts` to use NFT.Storage

### Key Files to Create/Update
- ✅ `lib/nft/nft-storage-driver.ts` (NEW - custom driver)
- ✅ `lib/nft/storage-config.ts` (NEW - configuration)
- ✅ `lib/nft/metaplex-helpers.ts` (UPDATE - add driver)
- ✅ `lib/nft/asset-upload-service.ts` (UPDATE - add verification)

### Environment Variables Required
```env
NEXT_PUBLIC_NFT_STORAGE_API_KEY=your_api_key_here
NEXT_PUBLIC_IPFS_GATEWAY=https://nftstorage.link/ipfs/  # Optional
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

### Selected Provider: NFT.Storage ✅
**Decision**: NFT.Storage has been selected as the primary storage provider.

**Rationale**:
- ✅ Free tier suitable for development and initial production
- ✅ IPFS-based decentralized storage
- ✅ Simple API integration
- ✅ Good for NFT metadata storage
- ✅ No upfront costs

### Critical Pre-Launch Requirements
1. ✅ **Storage provider selected**: NFT.Storage
2. **Set up NFT.Storage account and API key**
3. **Implement NFT.Storage driver for Metaplex**
4. **Implement upload verification**
5. **Add monitoring and error tracking**
6. **Test upload reliability and performance**
7. **Set up IPFS pinning strategy** (for long-term persistence)

**Estimated Time**: 6-10 hours (reduced from 8-12 with provider decision)  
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
- Default driver typically uses **Bundlr** (Arweave-based)
- No explicit configuration = **unpredictable behavior**
- No control over storage provider
- No way to verify uploads
- No cost control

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

**Required Dependencies** (for NFT.Storage):
- ❌ `nft.storage` - **REQUIRED** - Install with: `npm install nft.storage`

**Optional Dependencies** (for future fallback):
- ⚠️ `@pinata/sdk` (for Pinata fallback - optional)
- ⚠️ `ipfs-http-client` (for direct IPFS - optional)

**Note**: Metaplex doesn't include NFT.Storage driver by default, so we need to create a custom storage driver.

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

### ✅ Selected: NFT.Storage (IPFS)

**Why NFT.Storage?**
- ✅ **Free tier**: 5GB storage, 5GB bandwidth per month (perfect for MVP)
- ✅ **IPFS-based**: Truly decentralized storage
- ✅ **Simple API**: Easy integration
- ✅ **NFT-optimized**: Built specifically for NFT metadata
- ✅ **No upfront costs**: Pay-as-you-scale model
- ✅ **Reliable**: Backed by Protocol Labs

**Limitations to Consider**:
- ⚠️ Free tier limits: 5GB storage/month
- ⚠️ Requires API key (free to get)
- ⚠️ IPFS pinning: Files need to be pinned for long-term persistence
- ⚠️ Custom driver needed: Metaplex doesn't include NFT.Storage driver
- ⚠️ Gateway dependency: Relies on IPFS gateways for retrieval

**Setup Requirements**:
- ✅ NFT.Storage account (free signup at https://nft.storage)
- ✅ API key (generated from account dashboard)
- ✅ Custom Metaplex storage driver implementation
- ✅ IPFS gateway configuration (for verification)

**Cost**: 
- **Free**: Up to 5GB storage, 5GB bandwidth/month
- **Paid**: $0.15/GB storage, $0.10/GB bandwidth (after free tier)

**Best For**: 
- ✅ Development and testing
- ✅ MVP and initial production
- ✅ Cost-effective NFT storage
- ✅ Decentralized IPFS storage

**Migration Path**:
- Start with NFT.Storage free tier
- Monitor usage and costs
- Consider Pinata or Bundlr when scaling beyond free tier
- Can migrate to paid NFT.Storage plan if needed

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

### Option 2: Bundlr (Arweave) - Future Alternative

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

1. **Primary**: NFT.Storage (current selection)
2. **Fallback**: Pinata or Bundlr (for redundancy - future)
3. **Verification**: Check uploads on both

**Benefits**:
- ✅ Redundancy
- ✅ Reliability
- ✅ Cost optimization
- ✅ Provider independence

**Current Plan**: Start with NFT.Storage only, add fallback later if metrics indicate need

---

## 📋 Pre-Launch Configuration Checklist

### Phase 1: Provider Selection & Setup (2-3 hours)

#### 1.1 Provider Selection ✅ COMPLETE
- [x] **Selected**: NFT.Storage
- [x] **Rationale**: Free tier, IPFS-based, NFT-optimized, simple integration
- [x] **Decision documented**: See Executive Summary

#### 1.2 Set Up NFT.Storage Account
- [ ] Create NFT.Storage account at https://nft.storage
- [ ] Verify email address
- [ ] Navigate to account dashboard
- [ ] Generate API key
  - [ ] Go to "API Keys" section
  - [ ] Click "Create API Key"
  - [ ] Name the key (e.g., "Production" or "Devnet")
  - [ ] Copy the API key (shown only once!)
- [ ] Understand free tier limits:
  - [ ] 5GB storage per month
  - [ ] 5GB bandwidth per month
  - [ ] Monitor usage in dashboard
- [ ] Review pricing for scaling (if needed)
- [ ] Set up account notifications (optional)

#### 1.3 Configure Environment Variables
- [ ] Add storage provider API keys to `.env.local`
- [ ] Add to production environment
- [ ] Document all required variables
- [ ] Set up secrets management

**Required Environment Variables** (NFT.Storage):
```env
# NFT.Storage Configuration
NFT_STORAGE_API_KEY=your_nft_storage_api_key_here

# Optional: IPFS Gateway for verification
IPFS_GATEWAY=https://nftstorage.link/ipfs/
# Alternative gateways:
# - https://ipfs.io/ipfs/
# - https://gateway.pinata.cloud/ipfs/
# - https://cloudflare-ipfs.com/ipfs/
```

**Environment Variable Setup**:
1. Add to `.env.local` for development
2. Add to production environment (Vercel, etc.)
3. Never commit API keys to git
4. Use secrets management in production

---

### Phase 2: Code Implementation (4-6 hours)

#### 2.1 Create NFT.Storage Driver for Metaplex

**File**: `lib/nft/nft-storage-driver.ts` (NEW FILE)

```typescript
import { NFTStorage, File as NFTFile } from 'nft.storage';
import type { StorageDriver, MetaplexFile } from '@metaplex-foundation/js';

/**
 * Custom storage driver for Metaplex using NFT.Storage
 */
export class NFTStorageDriver implements StorageDriver {
  private client: NFTStorage;

  constructor(apiKey: string) {
    if (!apiKey) {
      throw new Error('NFT_STORAGE_API_KEY is required');
    }
    this.client = new NFTStorage({ token: apiKey });
  }

  /**
   * Upload a file to NFT.Storage (IPFS)
   */
  async upload(file: MetaplexFile): Promise<string> {
    try {
      // Convert MetaplexFile to NFT.Storage File format
      const nftFile = new NFTFile(
        [file.buffer],
        file.fileName || 'file',
        { type: file.contentType || 'application/octet-stream' }
      );

      // Upload to NFT.Storage
      const cid = await this.client.storeBlob(nftFile);

      // Return IPFS URI
      return `ipfs://${cid}`;
    } catch (error) {
      throw new Error(
        `Failed to upload to NFT.Storage: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  /**
   * Upload multiple files (for batch operations)
   */
  async uploadAll(files: MetaplexFile[]): Promise<string[]> {
    try {
      const nftFiles = files.map(
        (file) =>
          new NFTFile(
            [file.buffer],
            file.fileName || 'file',
            { type: file.contentType || 'application/octet-stream' }
          )
      );

      const cid = await this.client.storeDirectory(nftFiles);

      // Return array of IPFS URIs
      return files.map((_, index) => `ipfs://${cid}/${files[index].fileName || `file-${index}`}`);
    } catch (error) {
      throw new Error(
        `Failed to upload batch to NFT.Storage: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  /**
   * Get upload price (always free for NFT.Storage free tier)
   */
  async getUploadPrice(_files: MetaplexFile[]): Promise<number> {
    return 0; // Free tier
  }
}
```

**File**: `lib/nft/metaplex-helpers.ts` (UPDATE)

```typescript
import { NFTStorageDriver } from './nft-storage-driver';

export async function initializeMetaplexWithWallet(
  connection?: Connection
): Promise<{ metaplex: Metaplex; publicKey: any }> {
  // ... existing wallet setup ...
  
  const metaplex = Metaplex.make(conn);
  
  // Configure NFT.Storage driver
  const apiKey = process.env.NEXT_PUBLIC_NFT_STORAGE_API_KEY;
  if (!apiKey) {
    throw new Error('NEXT_PUBLIC_NFT_STORAGE_API_KEY environment variable is required');
  }
  
  const nftStorageDriver = new NFTStorageDriver(apiKey);
  metaplex.storage().setDriver(nftStorageDriver);
  
  // ... rest of setup ...
}
```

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
    // Convert IPFS URI to HTTP gateway URL
    const gatewayUrl = this.ipfsUriToGateway(uri);
    
    // Try multiple gateways for reliability
    const gateways = [
      process.env.NEXT_PUBLIC_IPFS_GATEWAY || 'https://nftstorage.link/ipfs/',
      'https://ipfs.io/ipfs/',
      'https://gateway.pinata.cloud/ipfs/',
      'https://cloudflare-ipfs.com/ipfs/',
    ];
    
    let verified = false;
    for (const gateway of gateways) {
      try {
        const gatewayUrl = uri.replace('ipfs://', gateway);
        const response = await fetch(gatewayUrl, { 
          method: 'HEAD',
          signal: AbortSignal.timeout(5000) // 5 second timeout
        });
        
        if (response.ok) {
          verified = true;
          break;
        }
      } catch (err) {
        // Try next gateway
        continue;
      }
    }
    
    if (!verified) {
      throw new Error(`Upload verification failed: Could not access file on any IPFS gateway`);
    }
  } catch (error) {
    throw new Error(`Failed to verify upload: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Convert IPFS URI to HTTP gateway URL
 */
private ipfsUriToGateway(uri: string): string {
  if (uri.startsWith('ipfs://')) {
    const cid = uri.replace('ipfs://', '');
    const gateway = process.env.NEXT_PUBLIC_IPFS_GATEWAY || 'https://nftstorage.link/ipfs/';
    return `${gateway}${cid}`;
  }
  return uri;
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

**Note**: For MVP, NFT.Storage alone is sufficient. Fallback can be added later if needed.

```typescript
// Future enhancement: Add Pinata as fallback
async uploadWithFallback(asset: AvatarAsset): Promise<UploadedAsset> {
  const providers = [
    () => this.uploadWithNFTStorage(asset), // Primary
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
- Use NFT.Storage as primary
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

### Step 1: Install NFT.Storage Dependency

```bash
# Install NFT.Storage SDK
npm install nft.storage

# Verify installation
npm list nft.storage
```

**Package Details**:
- Package: `nft.storage`
- Version: Latest stable (check npm for current version)
- TypeScript: Includes type definitions

### Step 2: Update Environment Configuration

Create `.env.example`:
```env
# NFT.Storage Configuration
NEXT_PUBLIC_NFT_STORAGE_API_KEY=your_nft_storage_api_key_here

# Optional: IPFS Gateway for verification
# Default: https://nftstorage.link/ipfs/
NEXT_PUBLIC_IPFS_GATEWAY=https://nftstorage.link/ipfs/
```

**Important Notes**:
- Use `NEXT_PUBLIC_` prefix for client-side access
- Never commit `.env.local` to git
- Add `.env.local` to `.gitignore`
- Store production keys in deployment platform (Vercel, etc.)

### Step 3: Create Storage Configuration Module

**File**: `lib/nft/storage-config.ts` (NEW FILE)

```typescript
/**
 * Storage configuration for NFT.Storage
 */

export interface StorageConfig {
  apiKey: string;
  gateway: string;
}

/**
 * Get NFT.Storage configuration from environment variables
 */
export function getStorageConfig(): StorageConfig {
  const apiKey = process.env.NEXT_PUBLIC_NFT_STORAGE_API_KEY;
  
  if (!apiKey) {
    throw new Error(
      'NEXT_PUBLIC_NFT_STORAGE_API_KEY environment variable is required. ' +
      'Get your API key from https://nft.storage'
    );
  }

  return {
    apiKey,
    gateway: process.env.NEXT_PUBLIC_IPFS_GATEWAY || 'https://nftstorage.link/ipfs/',
  };
}

/**
 * Validate storage configuration
 */
export function validateStorageConfig(): void {
  try {
    getStorageConfig();
  } catch (error) {
    console.error('Storage configuration error:', error);
    throw error;
  }
}
```

### Step 4: Update Metaplex Helpers

**File**: `lib/nft/metaplex-helpers.ts`

Update the `initializeMetaplexWithWallet` function to use NFT.Storage:

```typescript
import { NFTStorageDriver } from './nft-storage-driver';
import { getStorageConfig } from './storage-config';

export async function initializeMetaplexWithWallet(
  connection?: Connection
): Promise<{ metaplex: Metaplex; publicKey: any }> {
  // ... existing wallet setup code ...
  
  const metaplex = Metaplex.make(conn);
  
  // Configure NFT.Storage driver
  try {
    const storageConfig = getStorageConfig();
    const nftStorageDriver = new NFTStorageDriver(storageConfig.apiKey);
    metaplex.storage().setDriver(nftStorageDriver);
  } catch (error) {
    console.error('Failed to configure NFT.Storage:', error);
    throw new Error('NFT.Storage configuration failed. Please check your API key.');
  }
  
  // ... rest of setup ...
}
```

### Step 5: Update Asset Upload Service

**File**: `lib/nft/asset-upload-service.ts`

Update the service to include:
- IPFS URI to gateway conversion
- Upload verification using IPFS gateways
- Enhanced error handling with retry logic
- Monitoring and metrics

**Key Updates**:
1. Add `ipfsUriToGateway()` helper method
2. Update `verifyUpload()` to use IPFS gateways
3. Enhance `uploadAsset()` with retry logic
4. Add upload metrics tracking

### Step 6: Add Upload Verification Endpoint (Optional)

**File**: `app/api/storage/verify/route.ts`

Create API endpoint to verify uploads server-side.

---

## 📊 Cost Analysis - NFT.Storage

### Free Tier (Current Plan)
- **Storage**: 5GB per month
- **Bandwidth**: 5GB per month
- **Cost**: $0 (completely free)
- **Example**: 
  - 1000 NFTs with ~500KB each = ~500MB total
  - Well within free tier limits
  - **Cost: $0**

### Usage Estimates
**Small Drop (100 NFTs)**:
- Images: ~50MB
- Metadata: ~1MB
- **Total: ~51MB** ✅ Free tier

**Medium Drop (500 NFTs)**:
- Images: ~250MB
- Metadata: ~5MB
- **Total: ~255MB** ✅ Free tier

**Large Drop (1000 NFTs)**:
- Images: ~500MB
- Metadata: ~10MB
- **Total: ~510MB** ✅ Free tier

**Very Large Drop (5000 NFTs)**:
- Images: ~2.5GB
- Metadata: ~50MB
- **Total: ~2.55GB** ✅ Free tier

### Paid Tier (When Scaling)
- **Storage**: $0.15 per GB/month
- **Bandwidth**: $0.10 per GB
- **Example**: 10,000 NFTs (~5GB) = ~$0.75/month storage

### Cost Comparison
| Provider | Free Tier | 1000 NFTs | 10,000 NFTs |
|----------|-----------|-----------|-------------|
| **NFT.Storage** | 5GB free | $0 | ~$0.75/mo |
| Bundlr | None | ~$0.50-5.00 | ~$5-50 |
| Pinata | Limited | $20/mo | $50-100/mo |

### Recommendation
- ✅ **Start with NFT.Storage free tier** (perfect for MVP)
- ✅ **Monitor usage** in NFT.Storage dashboard
- ⚠️ **Upgrade to paid** when approaching 5GB limit
- 🔄 **Consider alternatives** only if hitting significant limits

---

## ✅ Pre-Launch Checklist

### Critical (Must Complete)
- [x] Choose storage provider ✅ (NFT.Storage selected)
- [ ] Set up NFT.Storage account
- [ ] Generate and configure API key
- [ ] Install `nft.storage` package
- [ ] Create NFT.Storage driver for Metaplex
- [ ] Update Metaplex helpers to use NFT.Storage
- [ ] Add IPFS gateway verification
- [ ] Test end-to-end upload flow
- [ ] Test error scenarios and retries
- [ ] Set up upload monitoring
- [ ] Verify uploads are accessible via IPFS gateways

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
- Invalid or missing API key
- Network issues
- NFT.Storage rate limits (free tier)
- File size too large
- API key not exposed to client

**Solutions**:
- Verify `NEXT_PUBLIC_NFT_STORAGE_API_KEY` is set
- Check API key is valid in NFT.Storage dashboard
- Check network connectivity
- Verify file sizes are reasonable (< 100MB per file)
- Check browser console for CORS errors
- Ensure API key has `NEXT_PUBLIC_` prefix for client-side access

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
- IPFS gateway timeout
- CID not yet propagated
- Wrong gateway URL
- Gateway is down

**Solutions**:
- Try multiple IPFS gateways (nftstorage.link, ipfs.io, pinata.cloud)
- Add retry logic with exponential backoff
- Increase verification timeout (IPFS can be slow)
- Check CID format (should be `ipfs://Qm...`)
- Verify file is accessible via NFT.Storage dashboard
- Wait a few seconds after upload before verification (propagation delay)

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

## 🎯 Next Steps Priority (NFT.Storage Specific)

1. **Immediate** (This Week):
   - ✅ Storage provider selected (NFT.Storage)
   - [ ] Set up NFT.Storage account at https://nft.storage
   - [ ] Generate API key
   - [ ] Install `nft.storage` package
   - [ ] Create NFT.Storage driver implementation
   - [ ] Configure Metaplex to use NFT.Storage

2. **Short-term** (Next Week):
   - [ ] Add IPFS gateway verification
   - [ ] Enhance error handling with retries
   - [ ] Test upload flow end-to-end
   - [ ] Test with various file sizes
   - [ ] Verify IPFS accessibility

3. **Before Launch**:
   - [ ] Set up upload monitoring
   - [ ] Monitor NFT.Storage usage dashboard
   - [ ] Performance testing (batch uploads)
   - [ ] Load testing (concurrent uploads)
   - [ ] Document IPFS gateway configuration
   - [ ] Set up alerts for usage limits

---

**Status**: ⚠️ Configuration Required Before Launch  
**Provider Selected**: ✅ NFT.Storage  
**Estimated Time to Complete**: 6-10 hours (reduced with provider decision)  
**Priority**: 🔴 CRITICAL

---

## 📝 NFT.Storage Implementation Notes

### Key Considerations

1. **IPFS Pinning**: NFT.Storage automatically pins files, but for long-term persistence, consider:
   - Monitoring pin status
   - Setting up backup pinning (optional)
   - Understanding IPFS permanence

2. **Gateway Reliability**: IPFS gateways can be slow or unavailable:
   - Use multiple gateways for verification
   - Implement gateway fallback
   - Cache gateway responses when possible

3. **Rate Limits**: Free tier has limits:
   - Monitor usage in dashboard
   - Implement rate limiting on client side
   - Consider batching uploads

4. **File Size**: 
   - Individual files should be < 100MB
   - Large batches may need chunking
   - Monitor total storage usage

5. **CID Format**:
   - NFT.Storage returns IPFS CIDs
   - Format: `ipfs://Qm...` or `ipfs://bafy...`
   - Store full URI in database

### Success Metrics

Track these metrics:
- Upload success rate (target: > 99%)
- Average upload time
- Gateway accessibility rate
- Storage usage vs. free tier limit
- Error types and frequency

