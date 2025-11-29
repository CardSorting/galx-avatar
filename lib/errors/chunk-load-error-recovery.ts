/**
 * Chunk Loading Error Recovery Utility
 * 
 * Handles webpack chunk loading errors that can occur when:
 * - Build cache is stale
 * - Network issues during chunk loading
 * - Module resolution failures
 * - Client/server component mismatches
 */

/**
 * Detects if an error is a chunk loading error
 */
export function isChunkLoadError(error: unknown): boolean {
  if (!error) return false;
  
  const errorMessage = error instanceof Error 
    ? error.message 
    : String(error);
  
  const errorString = errorMessage.toLowerCase();
  
  return (
    errorString.includes('chunkloaderror') ||
    errorString.includes('loading chunk') ||
    errorString.includes('failed to fetch dynamically imported module') ||
    errorString.includes("cannot read properties of undefined (reading 'call')") ||
    errorString.includes('webpack') ||
    (error instanceof TypeError && errorMessage.includes('call'))
  );
}

/**
 * Attempts to recover from a chunk loading error by reloading the page
 * 
 * @param error - The error that occurred
 * @param maxRetries - Maximum number of retry attempts (default: 3)
 * @returns true if recovery was attempted, false otherwise
 */
export function recoverFromChunkLoadError(
  error: unknown,
  maxRetries: number = 3
): boolean {
  if (!isChunkLoadError(error)) {
    return false;
  }

  // Check if we've exceeded max retries
  const retryCount = parseInt(
    sessionStorage.getItem('chunk-load-retry-count') || '0',
    10
  );

  if (retryCount >= maxRetries) {
    console.error('Max chunk load retries reached. Clearing cache and reloading...');
    sessionStorage.removeItem('chunk-load-retry-count');
    
    // Clear service worker cache if available
    if ('serviceWorker' in navigator && 'caches' in window) {
      caches.keys().then((cacheNames) => {
        return Promise.all(
          cacheNames.map((cacheName) => caches.delete(cacheName))
        );
      }).catch(() => {
        // Ignore cache clearing errors
      });
    }
    
    // Force reload with cache bypass
    window.location.reload();
    return true;
  }

  // Increment retry count
  sessionStorage.setItem('chunk-load-retry-count', String(retryCount + 1));

  console.warn(`Chunk load error detected (attempt ${retryCount + 1}/${maxRetries}). Reloading...`);

  // Reload after a short delay
  setTimeout(() => {
    window.location.reload();
  }, 1000 * (retryCount + 1)); // Exponential backoff

  return true;
}

/**
 * Resets the chunk load retry counter
 * Call this after a successful page load
 */
export function resetChunkLoadRetryCount(): void {
  sessionStorage.removeItem('chunk-load-retry-count');
}

/**
 * Initializes chunk load error recovery
 * Should be called on app mount
 */
export function initializeChunkLoadErrorRecovery(): void {
  if (typeof window === 'undefined') {
    return;
  }

  // Reset retry count on successful load
  resetChunkLoadRetryCount();

  // Listen for chunk loading errors
  window.addEventListener('error', (event) => {
    if (isChunkLoadError(event.error || event.message)) {
      recoverFromChunkLoadError(event.error || event.message);
    }
  });

  window.addEventListener('unhandledrejection', (event) => {
    if (isChunkLoadError(event.reason)) {
      recoverFromChunkLoadError(event.reason);
      event.preventDefault();
    }
  });
}

