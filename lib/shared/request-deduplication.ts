/**
 * Request Deduplication Utility
 * Prevents duplicate requests for the same data
 * Returns the same promise for concurrent requests with the same key
 */

type RequestKey = string;

interface PendingRequest<T> {
  promise: Promise<T>;
  timestamp: number;
}

// Cache of in-flight requests
const pendingRequests = new Map<RequestKey, PendingRequest<any>>();

// Cleanup old requests after 5 minutes
const REQUEST_TIMEOUT = 5 * 60 * 1000;

/**
 * Deduplicates requests by key
 * If a request with the same key is already in flight, returns the existing promise
 * Otherwise, executes the request function and caches the promise
 * 
 * @param key - Unique identifier for the request
 * @param requestFn - Function that returns a promise
 * @returns Promise that resolves/rejects with the same result as requestFn
 */
export async function deduplicateRequest<T>(
  key: RequestKey,
  requestFn: () => Promise<T>
): Promise<T> {
  // Check if request is already in flight
  const existing = pendingRequests.get(key);
  
  if (existing) {
    // Check if request is still valid (not too old)
    const age = Date.now() - existing.timestamp;
    if (age < REQUEST_TIMEOUT) {
      return existing.promise;
    } else {
      // Request is too old, remove it
      pendingRequests.delete(key);
    }
  }

  // Create new request
  const promise = requestFn()
    .then(result => {
      // Remove from cache on success
      pendingRequests.delete(key);
      return result;
    })
    .catch(error => {
      // Remove from cache on error
      pendingRequests.delete(key);
      throw error;
    });

  // Cache the promise
  pendingRequests.set(key, {
    promise,
    timestamp: Date.now(),
  });

  return promise;
}

/**
 * Creates a deduplication key from parameters
 * Useful for creating consistent keys from query parameters
 */
export function createRequestKey(prefix: string, params: Record<string, unknown>): string {
  const sortedParams = Object.keys(params)
    .sort()
    .map(key => `${key}:${JSON.stringify(params[key])}`)
    .join('|');
  return `${prefix}|${sortedParams}`;
}

/**
 * Clears all pending requests
 * Useful for cleanup or testing
 */
export function clearPendingRequests(): void {
  pendingRequests.clear();
}

/**
 * Cleans up old requests (older than REQUEST_TIMEOUT)
 * Should be called periodically
 */
export function cleanupOldRequests(): void {
  const now = Date.now();
  for (const [key, request] of pendingRequests.entries()) {
    if (now - request.timestamp > REQUEST_TIMEOUT) {
      pendingRequests.delete(key);
    }
  }
}

// Auto-cleanup every minute
if (typeof window !== 'undefined') {
  setInterval(cleanupOldRequests, 60 * 1000);
}

