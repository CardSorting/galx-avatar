/**
 * Request deduplication utility
 * Prevents duplicate requests for the same data within a time window
 */

interface RequestCacheEntry<T> {
  promise: Promise<T>;
  timestamp: number;
  abortController?: AbortController;
}

const requestCache = new Map<string, RequestCacheEntry<any>>();
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes
const CLEANUP_INTERVAL = 60 * 1000; // Clean up every minute

// Cleanup old entries periodically
if (typeof window !== 'undefined') {
  setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of requestCache.entries()) {
      if (now - entry.timestamp > CACHE_TTL) {
        requestCache.delete(key);
      }
    }
  }, CLEANUP_INTERVAL);
}

/**
 * Deduplicates requests by caching in-flight promises
 * If the same request is made multiple times, returns the same promise
 * 
 * @param key - Unique key for the request
 * @param requestFn - Function that returns a promise
 * @param options - Optional configuration
 * @returns Promise that resolves to the request result
 */
export async function deduplicateRequest<T>(
  key: string,
  requestFn: (signal?: AbortSignal) => Promise<T>,
  options: {
    ttl?: number;
    abortController?: AbortController;
  } = {}
): Promise<T> {
  const cacheKey = key;
  const existing = requestCache.get(cacheKey);
  const now = Date.now();

  // Return existing promise if it's still valid
  if (existing && (now - existing.timestamp < (options.ttl || CACHE_TTL))) {
    return existing.promise;
  }

  // Create new request
  const abortController = options.abortController || new AbortController();
  const promise = requestFn(abortController.signal)
    .then((result) => {
      // Keep result in cache for a short time
      return result;
    })
    .catch((error) => {
      // Remove from cache on error so it can be retried
      requestCache.delete(cacheKey);
      throw error;
    })
    .finally(() => {
      // Clean up after TTL expires
      setTimeout(() => {
        requestCache.delete(cacheKey);
      }, options.ttl || CACHE_TTL);
    });

  // Cache the promise
  requestCache.set(cacheKey, {
    promise,
    timestamp: now,
    abortController,
  });

  return promise;
}

/**
 * Clear a specific cached request
 */
export function clearCachedRequest(key: string): void {
  const entry = requestCache.get(key);
  if (entry?.abortController) {
    entry.abortController.abort();
  }
  requestCache.delete(key);
}

/**
 * Clear all cached requests
 */
export function clearAllCachedRequests(): void {
  for (const entry of requestCache.values()) {
    if (entry.abortController) {
      entry.abortController.abort();
    }
  }
  requestCache.clear();
}

/**
 * Creates a unique request key from a prefix and parameters
 * @param prefix - Prefix for the key
 * @param params - Parameters to include in the key
 * @returns Unique string key
 */
export function createRequestKey(prefix: string, params: Record<string, any>): string {
  const sortedParams = Object.keys(params)
    .sort()
    .map(key => `${key}:${JSON.stringify(params[key])}`)
    .join('|');
  return `${prefix}:${sortedParams}`;
}
