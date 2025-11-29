/**
 * Centralized error logging utility
 * 
 * Handles error logging with different strategies for development and production.
 * Enhanced with rate limiting and deduplication to prevent error spam.
 * Can be extended to integrate with error tracking services like Sentry, LogRocket, etc.
 */

const isProduction = process.env.NODE_ENV === 'production';

export interface ErrorContext {
  componentStack?: string;
  errorBoundary?: boolean;
  userId?: string;
  userAgent?: string;
  url?: string;
  timestamp?: string;
  errorCount?: number;
  [key: string]: unknown;
}

// Rate limiting and deduplication
interface ErrorRecord {
  message: string;
  stack?: string;
  timestamp: number;
  count: number;
}

const errorHistory: Map<string, ErrorRecord> = new Map();
const RATE_LIMIT_MS = 5000; // 5 seconds
const MAX_DUPLICATE_COUNT = 10; // Max times to log same error
const HISTORY_CLEANUP_INTERVAL = 60000; // Clean up after 1 minute

// Clean up old error history periodically
if (typeof window !== 'undefined') {
  setInterval(() => {
    const now = Date.now();
    for (const [key, record] of errorHistory.entries()) {
      if (now - record.timestamp > HISTORY_CLEANUP_INTERVAL) {
        errorHistory.delete(key);
      }
    }
  }, HISTORY_CLEANUP_INTERVAL);
}

/**
 * Creates a unique key for error deduplication
 */
function getErrorKey(error: Error): string {
  const stack = error.stack || '';
  // Use first few lines of stack trace for deduplication
  const stackLines = stack.split('\n').slice(0, 3).join('|');
  return `${error.name}:${error.message}:${stackLines}`;
}

/**
 * Checks if error should be logged based on rate limiting and deduplication
 */
function shouldLogError(error: Error): boolean {
  const key = getErrorKey(error);
  const now = Date.now();
  const record = errorHistory.get(key);

  if (!record) {
    // First occurrence - log it
    errorHistory.set(key, {
      message: error.message,
      stack: error.stack,
      timestamp: now,
      count: 1,
    });
    return true;
  }

  // Check rate limit
  if (now - record.timestamp < RATE_LIMIT_MS) {
    record.count++;
    // Update record but don't log if over limit
    if (record.count > MAX_DUPLICATE_COUNT) {
      return false;
    }
    return true;
  }

  // Reset if enough time has passed
  record.timestamp = now;
  record.count = 1;
  return true;
}

/**
 * Logs an error with context information
 * Enhanced with rate limiting and deduplication
 */
export function logError(error: Error | unknown, context: ErrorContext = {}): void {
  try {
    const errorObj = error instanceof Error ? error : new Error(String(error));
    
    // Check rate limiting and deduplication
    if (!shouldLogError(errorObj)) {
      // Silently skip if rate limited
      return;
    }

    const timestamp = new Date().toISOString();

    // Build error context
    const errorContext: ErrorContext = {
      ...context,
      message: errorObj.message,
      stack: errorObj.stack,
      name: errorObj.name,
      timestamp,
      url: typeof window !== 'undefined' ? window.location.href : undefined,
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : undefined,
    };

    // In development, always log to console with full details
    if (!isProduction) {
      console.group('🚨 Error Logged');
      console.error('Error:', errorObj);
      console.log('Context:', errorContext);
      console.groupEnd();
    }

    // In production, log to console (will be captured by browser dev tools / monitoring)
    if (isProduction) {
      // Use console.error for production logging
      // This can be captured by error monitoring services
      console.error('Error:', {
        message: errorObj.message,
        name: errorObj.name,
        ...errorContext,
      });

      // TODO: Integrate with error tracking service
      // Example: Sentry integration
      // if (typeof window !== 'undefined' && window.Sentry) {
      //   window.Sentry.captureException(errorObj, {
      //     contexts: { custom: errorContext },
      //   });
      // }

      // Example: LogRocket integration
      // if (typeof window !== 'undefined' && window.LogRocket) {
      //   window.LogRocket.captureException(errorObj, {
      //     tags: errorContext,
      //   });
      // }

      // Example: Custom error reporting endpoint
      // reportErrorToBackend(errorObj, errorContext);
    }
  } catch (loggingError) {
    // If logging itself fails, use basic console.error as last resort
    console.error('Failed to log error:', loggingError);
    console.error('Original error:', error);
  }
}

/**
 * Logs a warning (non-fatal)
 */
export function logWarning(message: string, context: ErrorContext = {}): void {
  const timestamp = new Date().toISOString();

  if (!isProduction) {
    console.warn('⚠️ Warning:', message, context);
  }

  // In production, optionally log warnings
  // Most error tracking services have warning levels
}

/**
 * Logs informational messages
 */
export function logInfo(message: string, context: ErrorContext = {}): void {
  if (!isProduction) {
    console.info('ℹ️ Info:', message, context);
  }
}

/**
 * Reports an error to a backend endpoint (optional)
 */
async function reportErrorToBackend(
  error: Error,
  context: ErrorContext
): Promise<void> {
  try {
    // Only report in production
    if (!isProduction) {
      return;
    }

    // Optional: Report to your own error tracking endpoint
    // await fetch('/api/errors/report', {
    //   method: 'POST',
    //   headers: { 'Content-Type': 'application/json' },
    //   body: JSON.stringify({
    //     error: {
    //       message: error.message,
    //       stack: error.stack,
    //       name: error.name,
    //     },
    //     context,
    //   }),
    // });
  } catch (reportError) {
    // Silently fail error reporting to avoid infinite loops
    console.error('Failed to report error:', reportError);
  }
}

/**
 * Creates a safe error handler that logs errors
 */
export function createErrorHandler(context: ErrorContext = {}) {
  return (error: Error | unknown) => {
    logError(error, context);
  };
}

