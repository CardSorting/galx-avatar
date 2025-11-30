/**
 * Graceful Shutdown Handler for Cloud Run
 * 
 * Cloud Run sends SIGTERM signals when scaling down or updating services.
 * This module handles graceful shutdown by:
 * - Draining in-flight requests
 * - Closing database connections
 * - Cleaning up resources
 */

let isShuttingDown = false;
let shutdownTimeout: NodeJS.Timeout | null = null;

const SHUTDOWN_TIMEOUT_MS = 30000; // 30 seconds max for graceful shutdown
const DRAIN_TIMEOUT_MS = 10000; // 10 seconds to drain requests

interface ShutdownHook {
  name: string;
  handler: () => Promise<void> | void;
  timeout?: number; // Custom timeout for this hook
}

const shutdownHooks: ShutdownHook[] = [];

/**
 * Registers a shutdown hook that will be called during graceful shutdown
 * 
 * @param name - Name of the hook (for logging)
 * @param handler - Async function to execute during shutdown
 * @param timeout - Optional custom timeout for this hook
 */
export function registerShutdownHook(
  name: string,
  handler: () => Promise<void> | void,
  timeout?: number
): void {
  shutdownHooks.push({ name, handler, timeout });
}

/**
 * Executes all registered shutdown hooks
 */
async function executeShutdownHooks(): Promise<void> {
  const results = await Promise.allSettled(
    shutdownHooks.map(async (hook) => {
      const timeout = hook.timeout || 5000; // Default 5s per hook
      
      try {
        await Promise.race([
          Promise.resolve(hook.handler()),
          new Promise<void>((_, reject) =>
            setTimeout(() => reject(new Error(`Hook ${hook.name} timed out`)), timeout)
          ),
        ]);
        console.log(`[Shutdown] Hook ${hook.name} completed successfully`);
      } catch (error) {
        console.error(`[Shutdown] Hook ${hook.name} failed:`, error);
        // Continue with other hooks even if one fails
      }
    })
  );

  const failed = results.filter((r) => r.status === 'rejected').length;
  if (failed > 0) {
    console.warn(`[Shutdown] ${failed} shutdown hook(s) failed`);
  }
}

/**
 * Initiates graceful shutdown
 * 
 * @param signal - The signal received (SIGTERM, SIGINT, etc.)
 */
async function handleShutdown(signal: string): Promise<void> {
  if (isShuttingDown) {
    console.warn(`[Shutdown] Already shutting down, ignoring ${signal}`);
    return;
  }

  isShuttingDown = true;
  console.log(`[Shutdown] Received ${signal}, initiating graceful shutdown...`);

  // Set overall timeout to prevent hanging
  shutdownTimeout = setTimeout(() => {
    console.error('[Shutdown] Shutdown timeout exceeded, forcing exit');
    if (typeof process.exit === 'function') {
      process.exit(1);
    }
  }, SHUTDOWN_TIMEOUT_MS) as NodeJS.Timeout;

  try {
    // Execute all shutdown hooks
    await executeShutdownHooks();
    
    console.log('[Shutdown] Graceful shutdown completed');
    
    // Clear timeout and exit
    if (shutdownTimeout) {
      clearTimeout(shutdownTimeout);
    }
    
    if (typeof process.exit === 'function') {
      process.exit(0);
    }
  } catch (error) {
    console.error('[Shutdown] Error during shutdown:', error);
    if (typeof process.exit === 'function') {
      process.exit(1);
    }
  }
}

/**
 * Initializes graceful shutdown handlers
 * Should be called early in application startup
 * Only works in Node.js runtime, not Edge Runtime
 */
export function initializeGracefulShutdown(): void {
  // Check if we're in a Node.js runtime (not Edge Runtime)
  if (typeof process === 'undefined' || typeof process.on !== 'function') {
    console.log('[Shutdown] Graceful shutdown not available in Edge Runtime');
    return;
  }

  // Handle SIGTERM (Cloud Run sends this)
  process.on('SIGTERM', () => {
    handleShutdown('SIGTERM').catch((error) => {
      console.error('[Shutdown] Error handling SIGTERM:', error);
      if (typeof process.exit === 'function') {
        process.exit(1);
      }
    });
  });

  // Handle SIGINT (Ctrl+C, for local development)
  process.on('SIGINT', () => {
    handleShutdown('SIGINT').catch((error) => {
      console.error('[Shutdown] Error handling SIGINT:', error);
      if (typeof process.exit === 'function') {
        process.exit(1);
      }
    });
  });

  console.log('[Shutdown] Graceful shutdown handlers initialized');
}

/**
 * Checks if the application is currently shutting down
 * Useful for rejecting new requests during shutdown
 */
export function isShuttingDownState(): boolean {
  return isShuttingDown;
}

