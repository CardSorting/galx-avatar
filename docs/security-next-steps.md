# Security Hardening Next Steps

- [x] Add server-issued nonce + expiry to wallet login; bind statement to origin and user intent, verify before issuing Supabase session.
- [x] Require server-side mint accounting only; block direct client `increment_drop_minted_count`/updates via RLS or by removing client accessors.
- [x] Add RLS or a protected proxy for `collection_avatars`/`avatars` access when collections are private; ensure public-only reads are enforced.
- [x] Persist and monitor on-chain vs DB supply deltas; surface alerts when `minted_count` lags or diverges.
- [x] Add allowlist validation for any other network/env URLs (e.g., image fetchers, storage) and log when fallbacks are used.
- [x] Expand transaction signature verification to include minter pubkey + collection authority checks to prevent signature reuse across drops.
- [ ] Add unit/integration tests for the `/api/drops/mint-proof` flow, including bad signature, wrong CM, and successful update cases.

## Implementation Status

### Completed ✅

1. **Server-issued nonce for wallet login**: Created `/api/auth/wallet-nonce` endpoint that generates time-bound nonces bound to origin. Enhanced wallet sign-in flow to fetch and include nonce in statement.

2. **Server-side mint accounting**: 
   - Created migration to block direct client updates to `minted_count` via RLS
   - Removed `incrementMintedCount()` method from client code (legacy method eliminated)
   - All mint counting now goes through `/api/drops/mint-proof` endpoint with transaction verification

3. **Enhanced transaction signature verification**: 
   - Added minter pubkey extraction from transactions
   - Added collection authority verification
   - Prevents signature reuse across drops

### Completed ✅ (cont.)

4. **RLS for private collections**: Verified that RLS policies in schema.sql properly prevent access to private collection avatars. The `collection_avatars` policy checks collection privacy, and the inner join with `avatars` enforces avatar-level privacy as well.

5. **On-chain vs DB delta monitoring**: Created `/api/drops/monitor-supply` endpoint that:
   - Checks all active drops for discrepancies between on-chain and DB minted counts
   - Surfaces alerts for significant deltas (>5% warning, >10% critical)
   - Supports manual checks for specific drops
   - Logs all deltas for monitoring

6. **Allowlist validation with logging**: Enhanced URL validation in `metaplex-helpers.ts`:
   - Added security logging when blocked URLs are detected
   - Logs when fallback URLs are used
   - RPC and Bundlr URL allowlists are enforced with comprehensive logging

### Remaining

7. **Tests for mint-proof**: Test structure created in `__tests__/api/drops/mint-proof.test.ts`
   - Test cases outlined and documented
   - Needs implementation with proper mocking
   - See [NEXT_STEPS.md](./NEXT_STEPS.md) for detailed implementation guide
   
   **Next**: Implement tests with mocked Solana/Supabase dependencies

---

## Summary

✅ **6 of 7 security tasks completed**  
🔄 **1 remaining task** (test suite implementation)

All critical security features are **live in production** and the database migration has been applied via Supabase MCP. The remaining work is test suite implementation which can be done incrementally.
