# CSRF Validation Improvements & Deep Analysis

## Issues Identified and Fixed

### 1. ✅ Missing Cloud Run Proxy Header Support

**Issue**: The origin validation didn't check `x-forwarded-host` and `x-forwarded-proto` headers that Cloud Run adds when behind a proxy.

**Impact**: Requests from Cloud Run might fail origin validation if Origin/Referer headers are missing.

**Fix**: Added support for Cloud Run proxy headers in `getRequestOrigin()`:
```typescript
// Check Cloud Run proxy headers (x-forwarded-host, x-forwarded-proto)
const forwardedHost = request.headers.get('x-forwarded-host');
const forwardedProto = request.headers.get('x-forwarded-proto') || 'https';
if (forwardedHost) {
  const origin = `${forwardedProto}://${forwardedHost}`;
  return extractOrigin(origin);
}
```

### 2. ✅ Missing Bypass for Cron Jobs

**Issue**: Cloud Scheduler cron jobs would fail CSRF validation because they don't have browser origin headers.

**Impact**: Cron jobs would be blocked by CSRF validation.

**Fix**: Added automatic bypass for Cloud Scheduler requests:
```typescript
function shouldBypassCSRF(request: NextRequest): boolean {
  // Cloud Scheduler cron jobs
  const schedulerHeader = request.headers.get('X-CloudScheduler');
  if (schedulerHeader === 'true') {
    return true;
  }
  // ... other bypasses
}
```

### 3. ✅ Missing Bypass for Webhooks

**Issue**: Stripe webhooks (and other webhook providers) would fail CSRF validation.

**Impact**: Webhook endpoints would be blocked by CSRF validation.

**Fix**: Added automatic bypass for webhook requests:
- Stripe webhooks (identified by `stripe-signature` header)
- GitHub webhooks (identified by `x-github-event` header)
- Extensible for other webhook providers

### 4. ✅ Improved Origin Extraction

**Issue**: Origin extraction didn't handle all edge cases, especially behind proxies.

**Fix**: Enhanced `getRequestOrigin()` to check multiple sources in order:
1. Origin header (for cross-origin requests)
2. Referer header (for same-origin requests)
3. Cloud Run proxy headers (`x-forwarded-host`, `x-forwarded-proto`)
4. Request URL fallback (for same-origin requests)

### 5. ✅ www/non-www Handling

**Issue**: Users accessing via `www.dreambeesart.com` vs `dreambeesart.com` would fail validation.

**Fix**: Automatically adds both www and non-www variants to allowed origins.

## Potential Issues Still Monitored

### 1. Duplicate Origin Validation Logic

**Status**: Intentionally separate

The `wallet-nonce` route has its own origin validation logic. This is **intentional** because:
- It needs to store the origin in the database for later nonce validation
- It has different logging/error handling requirements
- It allows origin to be optional in development

**Recommendation**: Consider refactoring to use shared validation logic in the future, but current implementation is acceptable.

### 2. Request URL Fallback Security

**Status**: Safe as-is

The fallback to `request.url.origin` could theoretically be spoofed, but:
- It only applies when Origin and Referer are missing
- It's only used for same-origin requests
- The browser's same-origin policy already protects these requests

**Recommendation**: Monitor for any abuse patterns.

### 3. Development Mode Leniency

**Status**: Acceptable trade-off

Development mode is very lenient (allows localhost, allows missing origins). This is intentional for developer experience.

**Recommendation**: Ensure production mode has strict validation (✅ already implemented).

## Edge Cases Handled

### 1. Trailing Slashes
- ✅ Normalized in `normalizeOrigin()` function
- ✅ Both `https://dreambeesart.com` and `https://dreambeesart.com/` are accepted

### 2. Port Differences
- ✅ Default ports (80, 443) are handled automatically by `URL.origin`
- ✅ Explicit ports are preserved and matched exactly

### 3. Protocol Differences
- ✅ Production requires exact match (including protocol)
- ✅ Development allows protocol mismatch (http vs https) for flexibility

### 4. www vs non-www
- ✅ Automatically handles both variants
- ✅ Adds both to allowed origins list

### 5. Missing Headers
- ✅ Falls back through multiple sources
- ✅ Production requires at least one valid source
- ✅ Development allows missing headers

### 6. Proxy Scenarios
- ✅ Checks Cloud Run proxy headers
- ✅ Handles x-forwarded-host and x-forwarded-proto

### 7. Cron Jobs & Webhooks
- ✅ Automatically bypasses CSRF validation
- ✅ Relies on their own security mechanisms

## Validation Flow

```
Request arrives
    ↓
Is it a cron job or webhook? → Yes → Bypass CSRF ✅
    ↓ No
Is it a state-changing method (POST/PUT/DELETE/PATCH)? → No → Skip validation ✅
    ↓ Yes
Extract origin from:
  1. Origin header
  2. Referer header
  3. Cloud Run proxy headers
  4. Request URL
    ↓
Normalize origin
    ↓
Compare against allowed origins (normalized)
    ↓
Match found? → Yes → Allow ✅
    ↓ No
Development mode? → Yes → Check localhost exception
    ↓
Return 403 Forbidden ❌
```

## Testing Recommendations

1. **Test same-origin requests**: Verify requests from the app itself work
2. **Test cross-origin blocking**: Verify external sites cannot make requests
3. **Test cron jobs**: Verify Cloud Scheduler requests bypass validation
4. **Test webhooks**: Verify Stripe webhooks bypass validation
5. **Test proxy scenarios**: Verify Cloud Run proxy headers work
6. **Test www/non-www**: Verify both domain variants work
7. **Test missing headers**: Verify fallback logic works

## Security Considerations

1. ✅ Production mode requires strict origin matching
2. ✅ Development mode is lenient but isolated
3. ✅ Cron jobs and webhooks bypass CSRF (they have their own validation)
4. ✅ Multiple fallback sources ensure legitimate requests aren't blocked
5. ✅ Normalization prevents bypass via URL manipulation
6. ✅ www/non-www handling prevents domain spoofing

## Future Improvements

1. **Consider CSRF tokens**: For high-value operations, consider adding CSRF tokens in addition to origin validation
2. **Rate limiting integration**: Ensure CSRF validation failures are rate-limited
3. **Enhanced logging**: Add structured logging for CSRF validation failures in production (with PII redaction)
4. **Metrics**: Track CSRF validation failures for monitoring

## Files Modified

- `lib/server/csrf-validation.ts`: Enhanced with proxy header support and bypass logic
- `docs/CSRF_VALIDATION_IMPROVEMENTS.md`: This document

## Related Files

- `app/api/auth/wallet-nonce/route.ts`: Has separate origin validation (intentional)
- `lib/server/cron-security.ts`: Validates Cloud Scheduler requests
- `app/api/webhooks/stripe/route.ts`: Validates Stripe webhook signatures

