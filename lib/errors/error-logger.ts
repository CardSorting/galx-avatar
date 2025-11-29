/**
 * Centralized error logging utility
 * 
 * Handles error logging with different strategies for development and production.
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
  [key: string]: unknown;
}

/**
 * Logs an error with context information
 */
export function logError(error: Error | unknown, context: ErrorContext = {}): void {
  const errorObj = error instanceof Error ? error : new Error(String(error));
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

