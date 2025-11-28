# Candy Machine Implementation - Next Steps

## Overview

This document outlines the immediate next steps to complete the Candy Machine V3 implementation. The foundation is complete (UI, database, types), but blockchain integration needs to be implemented.

---

## Phase 1: Research & Setup (2-4 hours)

### 1.1 Understand Candy Machine V3 SDK
- [ ] Review Metaplex Candy Machine V3 documentation
- [ ] Understand UMI framework (if required)
- [ ] Review SDK API surface
- [ ] Check for breaking changes or updates

**Resources**:
- [Metaplex Candy Machine Docs](https://developers.metaplex.com/candy-machine)
- [Candy Machine V3 Announcement](https://www.metaplex.com/blog/articles/announcing-candy-machine-v3)
- SDK examples and tutorials

### 1.2 Set Up Development Environment
- [ ] Configure devnet wallet with test SOL
- [ ] Set up test RPC endpoint (optional, for better performance)
- [ ] Create test collection with sample avatars
- [ ] Verify wallet connection works

### 1.3 Create Proof of Concept
- [ ] Write simple test script to create Candy Machine
- [ ] Test minting from Candy Machine
- [ ] Verify transaction flow works
- [ ] Document any issues or gotchas

**Deliverable**: Working POC that creates and mints from a Candy Machine

---

## Phase 2: Asset Upload Implementation (4-6 hours)

### 2.1 Choose Storage Solution
- [ ] Evaluate options:
  - Bundlr (via Metaplex - recommended)
  - IPFS (Pinata, NFT.Storage)
  - Arweave (direct)
- [ ] Test upload performance and costs
- [ ] Make decision based on requirements

### 2.2 Implement Batch Image Upload
- [ ] Create upload service for avatar images
- [ ] Implement batch upload with progress tracking
- [ ] Handle upload errors and retries
- [ ] Store uploaded URIs

**File to create**: `lib/nft/asset-upload-service.ts`

### 2.3 Create Metadata Files
- [ ] Generate metadata JSON for each avatar
- [ ] Include all required fields (name, description, image, properties)
- [ ] Upload metadata files
- [ ] Store metadata URIs

**Integration**: Update `use-candy-machine.ts` → `createDrop()`

---

## Phase 3: Candy Machine Creation (6-8 hours)

### 3.1 Implement Candy Machine Account Creation
- [ ] Use SDK to create Candy Machine account
- [ ] Configure Candy Machine settings:
  - Price (in lamports)
  - Supply
  - Start/end dates
  - Creators
  - Royalties
- [ ] Deploy to blockchain
- [ ] Get actual Candy Machine address

**File to update**: `hooks/use-candy-machine.ts` → `createDrop()`

### 3.2 Add Items to Candy Machine
- [ ] Upload all avatar images (from Phase 2)
- [ ] Create metadata files (from Phase 2)
- [ ] Add items to Candy Machine using SDK
- [ ] Verify all items added correctly

### 3.3 Set Up Candy Guard (Optional)
- [ ] Determine if Candy Guard is needed
- [ ] Configure guard settings (if using)
- [ ] Deploy guard
- [ ] Link to Candy Machine

### 3.4 Store Real Address
- [ ] Update database with actual Candy Machine address
- [ ] Verify address is correct
- [ ] Test retrieval by address

---

## Phase 4: Minting Implementation (4-6 hours)

### 4.1 Fetch Candy Machine Account
- [ ] Use SDK to fetch Candy Machine by address
- [ ] Verify Candy Machine is active
- [ ] Check remaining supply
- [ ] Validate minting conditions

**File to update**: `hooks/use-candy-machine.ts` → `mintFromDrop()`

### 4.2 Create Mint Transaction
- [ ] Use SDK to create mint instruction
- [ ] Build transaction with:
  - Mint instruction
  - Payment (if price > 0)
  - Metadata creation
- [ ] Calculate fees
- [ ] Estimate confirmation time

### 4.3 Sign and Send Transaction
- [ ] Sign transaction with wallet
- [ ] Send to network
- [ ] Get transaction signature
- [ ] Wait for confirmation

### 4.4 Extract Results
- [ ] Get mint address from transaction
- [ ] Get transaction signature
- [ ] Verify NFT was minted
- [ ] Update database with real values

### 4.5 Error Handling
- [ ] Handle insufficient funds
- [ ] Handle network errors
- [ ] Handle sold out scenario
- [ ] Handle user rejection
- [ ] Implement retry logic

---

## Phase 5: Friction Reduction (4-6 hours)

### 5.1 Critical Fixes (30 min)
- [ ] Fix two-step connect flow
- [ ] Add balance check and display
- [ ] Add pre-validation
- [ ] Show total cost breakdown

**Files to update**:
- `app/(app)/drops/[dropId]/page.tsx`
- `hooks/use-candy-machine.ts`

### 5.2 High-Impact Features (45 min)
- [ ] Add granular loading states
- [ ] Implement optimistic updates
- [ ] Add contextual error messages
- [ ] Auto-connect on page load

### 5.3 Polish Features (60 min)
- [ ] Add transaction preview modal
- [ ] Implement success celebration
- [ ] Add real-time supply updates
- [ ] Fix countdown timer bug

**Reference**: See [03-DROP_LIFECYCLE.md](./03-DROP_LIFECYCLE.md) for detailed implementation

---

## Phase 6: Testing & Optimization (4-6 hours)

### 6.1 Unit Tests
- [ ] Test service layer methods
- [ ] Test status calculation
- [ ] Test validation logic
- [ ] Mock blockchain calls

### 6.2 Integration Tests
- [ ] Test drop creation flow
- [ ] Test minting flow
- [ ] Test error scenarios
- [ ] Test edge cases

### 6.3 Manual Testing
- [ ] Create test drop on devnet
- [ ] Mint multiple NFTs
- [ ] Test sold out scenario
- [ ] Test date-based activation
- [ ] Test error recovery
- [ ] Test on mobile

### 6.4 Performance Optimization
- [ ] Optimize asset uploads
- [ ] Cache Candy Machine data
- [ ] Optimize transaction building
- [ ] Reduce API calls

---

## Phase 7: Monetization Implementation (4-6 hours)

### 7.1 Fee Calculation Logic
- [ ] Implement creation fee calculation
- [ ] Implement mint fee calculation
- [ ] Add subscription tier detection
- [ ] Create fee utility functions

**Reference**: See [04-COST_ANALYSIS_AND_MONETIZATION.md](./04-COST_ANALYSIS_AND_MONETIZATION.md) for pricing models

### 7.2 Payment Integration
- [ ] Integrate Stripe for creation fees
- [ ] Add payment confirmation flow
- [ ] Implement refund logic (if needed)
- [ ] Add payment history tracking

### 7.3 Database Updates
- [ ] Add fee columns to `nft_drops` table
- [ ] Create `drop_transactions` table for fee tracking
- [ ] Add subscription tier to user profiles
- [ ] Create fee calculation functions

### 7.4 UI Updates
- [ ] Show creation fee in drop creation modal
- [ ] Display mint fee in minting page
- [ ] Add subscription upgrade prompts
- [ ] Create pricing/billing page
- [ ] Add fee breakdown in drop details

**Files to create/modify**:
- `lib/nft/fee-calculator.ts` - Fee calculation logic
- `app/api/drops/[dropId]/payment/route.ts` - Payment processing
- `components/drops/FeeDisplay.tsx` - Fee UI component
- `app/(app)/drops/pricing/page.tsx` - Pricing page

---

## Phase 8: Production Readiness (2-4 hours)

### 7.1 Mainnet Configuration
- [ ] Update environment variables
- [ ] Configure mainnet RPC
- [ ] Test with small amounts
- [ ] Verify costs

### 7.2 Monitoring & Analytics
- [ ] Add error tracking (Sentry)
- [ ] Add analytics events
- [ ] Track conversion metrics
- [ ] Monitor transaction success rate

### 7.3 Documentation
- [ ] Update API documentation
- [ ] Create deployment guide
- [ ] Document environment variables
- [ ] Create troubleshooting guide

### 7.4 Security Review
- [ ] Review transaction signing
- [ ] Verify RLS policies
- [ ] Check input validation
- [ ] Review error messages (no sensitive data)

---

## Implementation Checklist

### Immediate (This Week)
- [ ] Phase 1: Research & Setup
- [ ] Phase 2: Asset Upload (start)
- [ ] Phase 5.1: Critical Friction Fixes

### Short-term (Next 2 Weeks)
- [ ] Phase 2: Complete Asset Upload
- [ ] Phase 3: Candy Machine Creation
- [ ] Phase 4: Minting Implementation
- [ ] Phase 5: Friction Reduction

### Medium-term (Next Month)
- [ ] Phase 6: Testing & Optimization
- [ ] Phase 7: Production Readiness
- [ ] Launch to mainnet

---

## Blockers & Dependencies

### Current Blockers
- None - foundation is complete

### Dependencies Needed
- [ ] Understanding of Candy Machine V3 SDK
- [ ] Test wallet with devnet SOL
- [ ] Storage solution decision (Bundlr vs IPFS)
- [ ] RPC endpoint (optional, for better performance)

### Risks
- SDK complexity may require more time
- Asset upload costs for large collections
- Network congestion on Solana
- Transaction failures requiring retry logic

---

## Success Criteria

### Phase 1 Complete When:
- ✅ POC successfully creates and mints from Candy Machine
- ✅ Understanding of SDK confirmed
- ✅ Development environment ready

### Phase 2 Complete When:
- ✅ Images upload successfully
- ✅ Metadata files created
- ✅ URIs stored correctly

### Phase 3 Complete When:
- ✅ Candy Machine created on blockchain
- ✅ Real address stored in database
- ✅ Items added successfully

### Phase 4 Complete When:
- ✅ Users can mint NFTs successfully
- ✅ Real mint addresses returned
- ✅ Database updates correctly

### Phase 5 Complete When:
- ✅ All friction fixes implemented
- ✅ UX improvements visible
- ✅ Conversion metrics improved

### Phase 6 Complete When:
- ✅ All tests passing
- ✅ Manual testing complete
- ✅ Performance acceptable

### Phase 7 Complete When:
- ✅ Fee calculation working
- ✅ Payment integration complete
- ✅ UI shows fees correctly
- ✅ Subscription tiers implemented

### Phase 8 Complete When:
- ✅ Ready for mainnet
- ✅ Monitoring in place
- ✅ Documentation complete

---

## Estimated Timeline

| Phase | Time | Priority |
|-------|------|----------|
| Phase 1: Research | 2-4 hours | Critical |
| Phase 2: Asset Upload | 4-6 hours | Critical |
| Phase 3: CM Creation | 6-8 hours | Critical |
| Phase 4: Minting | 4-6 hours | Critical |
| Phase 5: Friction Reduction | 4-6 hours | High |
| Phase 6: Testing | 4-6 hours | High |
| Phase 7: Monetization | 4-6 hours | High |
| Phase 8: Production | 2-4 hours | Medium |
| **Total** | **30-46 hours** | |

---

## Getting Help

### Documentation
- Review [02-IMPLEMENTATION_STATUS.md](./02-IMPLEMENTATION_STATUS.md) for current state
- Check [03-DROP_LIFECYCLE.md](./03-DROP_LIFECYCLE.md) for UX patterns
- See [01-IMPLEMENTATION_TASKS.md](./01-IMPLEMENTATION_TASKS.md) for completed work
- Review [04-COST_ANALYSIS_AND_MONETIZATION.md](./04-COST_ANALYSIS_AND_MONETIZATION.md) for pricing and monetization strategy

### External Resources
- [Metaplex Discord](https://discord.gg/metaplex)
- [Solana Discord](https://discord.gg/solana)
- [Metaplex GitHub](https://github.com/metaplex-foundation)

### Code References
- `hooks/use-candy-machine.ts` - Main hook (needs blockchain integration)
- `lib/nft/candy-machine-service.ts` - Database service (complete)
- `app/(app)/drops/[dropId]/page.tsx` - Minting page (needs friction fixes)

---

## Notes

- All foundation work is complete
- Focus should be on blockchain integration (Phases 2-4)
- Friction reduction (Phase 5) can be done in parallel
- Testing should be thorough before mainnet launch

