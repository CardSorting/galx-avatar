/**
 * Request Timeout Handling for Cloud Run
 * 
 * Cloud Run has a 300-second (5-minute) maximum timeout.
 * This module provides utilities for handling request timeouts gracefully.
 */

const CLOUD_RUN_MAX_TIMEOUT_MS = 300000; // 300 seconds
const DEFAULT_REQUEST_TIMEOUT_MS = 240000; // 240 seconds (4 minutes) - leave buffer
const LONG_OPERATION_TIMEOUT_MS = 180000; // 180 seconds (3 minutes) for AI operations

export interface TimeoutConfig {
  timeoutMs?: number;
  onTimeout?: () => void;
  errorMessage?: string;
}

/**
 * Creates a timeout promise that rejects after the specified duration
 */
function createTimeoutPromise(timeoutMs: number, message: string): Promise<never> {
  return new Promise((_, reject) => {
    setTimeout(() => {
      reject(new Error(message));
    }, timeoutMs);
  });
}

/**
 * Wraps an async operation with a timeout
 * 
 * @param operation - The async operation to execute
 * @param config - Timeout configuration
 * @returns The result of the operation or throws timeout error
 */
export async function withTimeout<T>(
  operation: () => Promise<T>,
  config: TimeoutConfig = {}
): Promise<T> {
  const timeoutMs = config.timeoutMs || DEFAULT_REQUEST_TIMEOUT_MS;
  const errorMessage = config.errorMessage || `Operation timed out after ${timeoutMs}ms`;

  return Promise.race([
    operation(),
    createTimeoutPromise(timeoutMs, errorMessage),
  ]);
}

/**
 * Wraps a long-running operation (like AI generation) with appropriate timeout
 */
export async function withLongOperationTimeout<T>(
  operation: () => Promise<T>,
  config: TimeoutConfig = {}
): Promise<T> {
  const timeoutMs = config.timeoutMs || LONG_OPERATION_TIMEOUT_MS;
  const errorMessage = config.errorMessage || `Operation timed out after ${timeoutMs}ms`;

  return withTimeout(operation, {
    ...config,
    timeoutMs,
    errorMessage,
  });
}

/**
 * Validates that a timeout value is within Cloud Run limits
 */
export function validateTimeout(timeoutMs: number): void {
  if (timeoutMs > CLOUD_RUN_MAX_TIMEOUT_MS) {
    throw new Error(
      `Timeout ${timeoutMs}ms exceeds Cloud Run maximum of ${CLOUD_RUN_MAX_TIMEOUT_MS}ms`
    );
  }

  if (timeoutMs <= 0) {
    throw new Error('Timeout must be greater than 0');
  }
}

/**
 * Gets the recommended timeout for a request type
 */
export function getRecommendedTimeout(requestType: 'standard' | 'long' | 'ai'): number {
  switch (requestType) {
    case 'ai':
      return LONG_OPERATION_TIMEOUT_MS;
    case 'long':
      return DEFAULT_REQUEST_TIMEOUT_MS;
    case 'standard':
    default:
      return 30000; // 30 seconds for standard requests
  }
}

/**
 * Creates a timeout error response for Next.js API routes
 */
export function createTimeoutErrorResponse(timeoutMs: number): Response {
  return new Response(
    JSON.stringify({
      error: 'Request timeout',
      message: `The request took longer than ${timeoutMs}ms to complete. Please try again with a simpler request.`,
      timeoutMs,
    }),
    {
      status: 504, // Gateway Timeout
      headers: {
        'Content-Type': 'application/json',
        'Retry-After': '60', // Suggest retry after 60 seconds
      },
    }
  );
}

