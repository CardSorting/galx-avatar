/**
 * Transaction Retry Utility
 * Handles retry logic for blockchain transactions with transient failure detection
 */

export interface RetryOptions {
  maxRetries?: number;
  initialDelay?: number;
  maxDelay?: number;
  backoffMultiplier?: number;
  onRetry?: (attempt: number, error: Error) => void;
}

export interface RetryResult<T> {
  success: boolean;
  result?: T;
  error?: Error;
  attempts: number;
}

/**
 * Check if an error is a transient failure that can be retried
 */
export function isTransientFailure(error: Error | unknown): boolean {
  if (!(error instanceof Error)) {
    return false;
  }

  const errorMessage = error.message.toLowerCase();
  const errorName = error.name.toLowerCase();

  // Network errors - can be retried
  if (
    errorMessage.includes('network') ||
    errorMessage.includes('connection') ||
    errorMessage.includes('fetch') ||
    errorMessage.includes('timeout') ||
    errorMessage.includes('econnrefused') ||
    errorMessage.includes('enotfound') ||
    errorName === 'networkerror' ||
    errorName === 'timeouterror'
  ) {
    return true;
  }

  // RPC errors - can be retried
  if (
    errorMessage.includes('rpc') ||
    errorMessage.includes('rate limit') ||
    errorMessage.includes('too many requests') ||
    errorMessage.includes('service unavailable') ||
    errorMessage.includes('bad gateway') ||
    errorMessage.includes('gateway timeout')
  ) {
    return true;
  }

  // Transaction errors that might be transient
  if (
    errorMessage.includes('transaction') &&
    (errorMessage.includes('timeout') ||
      errorMessage.includes('failed') ||
      errorMessage.includes('expired') ||
      errorMessage.includes('not confirmed'))
  ) {
    return true;
  }

  // Solana-specific transient errors
  if (
    errorMessage.includes('blockhash') ||
    errorMessage.includes('slot') ||
    errorMessage.includes('leader') ||
    errorMessage.includes('validator') ||
    errorMessage.includes('node')
  ) {
    return true;
  }

  // User rejection or wallet errors - NOT retryable
  if (
    errorMessage.includes('reject') ||
    errorMessage.includes('denied') ||
    errorMessage.includes('user cancelled') ||
    errorMessage.includes('user rejected') ||
    errorMessage.includes('wallet not connected') ||
    errorMessage.includes('no wallet') ||
    errorMessage.includes('insufficient') ||
    errorMessage.includes('balance')
  ) {
    return false;
  }

  // Other errors - conservative approach: don't retry by default
  return false;
}

/**
 * Check if wallet is disconnected during operation
 */
export function isWalletDisconnected(error: Error | unknown): boolean {
  if (!(error instanceof Error)) {
    return false;
  }

  const errorMessage = error.message.toLowerCase();

  return (
    errorMessage.includes('wallet not connected') ||
    errorMessage.includes('wallet disconnected') ||
    errorMessage.includes('no wallet') ||
    errorMessage.includes('publickey is required') ||
    errorMessage.includes('wallet is required')
  );
}

/**
 * Retry an operation with exponential backoff
 */
export async function retryWithBackoff<T>(
  operation: () => Promise<T>,
  options: RetryOptions = {}
): Promise<RetryResult<T>> {
  const {
    maxRetries = 3,
    initialDelay = 1000,
    maxDelay = 30000,
    backoffMultiplier = 2,
    onRetry,
  } = options;

  let lastError: Error | undefined;
  let delay = initialDelay;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const result = await operation();
      return {
        success: true,
        result,
        attempts: attempt,
      };
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));

      // Don't retry if it's not a transient failure
      if (!isTransientFailure(lastError)) {
        return {
          success: false,
          error: lastError,
          attempts: attempt,
        };
      }

      // Don't retry if wallet is disconnected
      if (isWalletDisconnected(lastError)) {
        return {
          success: false,
          error: lastError,
          attempts: attempt,
        };
      }

      // If this was the last attempt, return error
      if (attempt === maxRetries) {
        return {
          success: false,
          error: lastError,
          attempts: attempt,
        };
      }

      // Call retry callback if provided
      if (onRetry) {
        onRetry(attempt, lastError);
      }

      // Calculate delay with exponential backoff
      delay = Math.min(delay * backoffMultiplier, maxDelay);

      // Wait before retrying
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }

  // Should never reach here, but TypeScript needs it
  return {
    success: false,
    error: lastError || new Error('Unknown error'),
    attempts: maxRetries,
  };
}

/**
 * Check if wallet is still connected
 */
export function checkWalletConnection(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }

  const solana =
    (window as any).solana ||
    (window as any).phantom?.solana ||
    (window as any).braveSolana;

  return solana?.isConnected === true && solana?.publicKey !== null;
}

/**
 * Wait for wallet to reconnect (with timeout)
 */
export async function waitForWalletReconnect(
  timeout = 30000
): Promise<boolean> {
  return new Promise((resolve) => {
    const startTime = Date.now();

    const checkConnection = () => {
      if (checkWalletConnection()) {
        resolve(true);
        return;
      }

      if (Date.now() - startTime >= timeout) {
        resolve(false);
        return;
      }

      // Check again in 500ms
      setTimeout(checkConnection, 500);
    };

    checkConnection();
  });
}

