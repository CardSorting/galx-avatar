/**
 * Authentication configuration constants
 * Centralized configuration for auth-related settings
 */

/**
 * Maximum number of retries for failed profile fetches
 */
export const MAX_PROFILE_FETCH_RETRIES = 3;

/**
 * Base delay (in milliseconds) for exponential backoff retry strategy
 */
export const RETRY_BASE_DELAY_MS = 1000;

/**
 * Profile cache TTL (Time To Live) in milliseconds
 * Profile data is considered fresh for this duration
 */
export const PROFILE_CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

/**
 * Session refresh threshold (in milliseconds before expiration)
 * Proactively refresh session when it's this close to expiring
 */
export const SESSION_REFRESH_THRESHOLD_MS = 5 * 60 * 1000; // 5 minutes before expiration

/**
 * Debounce delay for profile refresh operations (in milliseconds)
 * Prevents rapid successive refresh calls
 */
export const PROFILE_REFRESH_DEBOUNCE_MS = 500;

/**
 * Request timeout for profile fetch operations (in milliseconds)
 * Fails the request if it takes longer than this
 */
export const PROFILE_FETCH_TIMEOUT_MS = 10 * 1000; // 10 seconds

/**
 * Multi-tab synchronization channel name
 */
export const AUTH_SYNC_CHANNEL = 'auth-sync';

/**
 * Performance metrics threshold (in milliseconds)
 * Logs warning if profile fetch takes longer than this
 */
export const PROFILE_FETCH_SLOW_THRESHOLD_MS = 3 * 1000; // 3 seconds

/**
 * Error messages that indicate retryable failures
 */
export const RETRYABLE_ERROR_PATTERNS = [
  'network',
  'timeout',
  'fetch failed',
  'connection',
  'ECONNREFUSED',
  'ENOTFOUND',
] as const;

/**
 * Supabase error codes that indicate non-critical issues
 */
export const NON_CRITICAL_SUPABASE_ERRORS = [
  'PGRST116', // Not found (profile might not exist for new users)
] as const;

/**
 * Auth event types that should trigger toast notifications
 */
export const AUTH_EVENTS_WITH_TOASTS = [
  'SIGNED_IN',
  'SIGNED_OUT',
  'TOKEN_REFRESHED',
] as const;

