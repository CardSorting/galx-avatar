# Error Boundary System

This directory contains the error boundary system for graceful error handling throughout the application.

## Components

### ErrorBoundary
Global error boundary component for catching React component errors. Wraps the entire application in `Providers.tsx`.

**Usage:**
```tsx
import { ErrorBoundary } from '@/components/errors';

<ErrorBoundary>
  <YourComponent />
</ErrorBoundary>
```

### SectionErrorBoundary
Specialized error boundary for isolated sections that shouldn't crash the entire page (e.g., wallet operations, NFT operations).

**Usage:**
```tsx
import { SectionErrorBoundary } from '@/components/errors';

<SectionErrorBoundary section="wallet-operations">
  <WalletConnection />
</SectionErrorBoundary>
```

### ErrorFallback
Reusable fallback UI component displayed when an error occurs. Used by both ErrorBoundary and SectionErrorBoundary.

**Usage:**
```tsx
import { ErrorFallback } from '@/components/errors';

<ErrorFallback
  error={error}
  resetErrorBoundary={resetFn}
/>
```

## Error Logging

All errors are automatically logged using the centralized `logError` utility from `@/lib/errors/error-logger`. This can be extended to integrate with error tracking services like Sentry or LogRocket.

## Best Practices

1. **Wrap critical sections**: Use `SectionErrorBoundary` for wallet operations, NFT minting, and other critical but isolated features.

2. **Use reset keys**: Pass `resetKeys` to `ErrorBoundary` to automatically reset when specific props change.

3. **Production safety**: Errors are automatically sanitized in production - sensitive information is never exposed to users.

4. **Custom fallbacks**: Provide custom fallback components for specific error scenarios.

## Examples

### Wallet Operations
```tsx
<SectionErrorBoundary 
  section="wallet-connection"
  onError={(error) => {
    // Custom error handling
    analytics.track('wallet_error', { error: error.message });
  }}
>
  <WalletConnection />
</SectionErrorBoundary>
```

### NFT Minting
```tsx
<SectionErrorBoundary 
  section="nft-minting"
  onReset={() => {
    // Reset minting state
    setMintStage('idle');
  }}
>
  <MintButton />
</SectionErrorBoundary>
```

### Auto-resetting Error Boundary
```tsx
<ErrorBoundary
  resetKeys={[userId, dropId]}
  resetOnPropsChange={true}
>
  <DropMintPage />
</ErrorBoundary>
```

