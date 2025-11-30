// This file can be used to configure instrumentation for the server.
// https://nextjs.org/docs/app/building-your-application/optimizing/instrumentation

import { initializeGracefulShutdown, registerShutdownHook } from '@/lib/server/graceful-shutdown';
import { getLogger } from '@/lib/server/structured-logger';
import { cleanupRateLimitStore } from '@/lib/server/rate-limit';
import { validateEnvironmentVariables, validateOptionalEnvironmentVariables } from '@/lib/server/env-validation';

export async function register() {
  // Validate environment variables at startup (fail fast)
  try {
    validateEnvironmentVariables();
    validateOptionalEnvironmentVariables();
  } catch (error) {
    // Log error and re-throw to prevent app from starting
    console.error('[Startup] Environment validation failed:', error);
    throw error;
  }

  // Initialize graceful shutdown handlers for Cloud Run
  initializeGracefulShutdown();

  // Register cleanup hooks for graceful shutdown
  registerShutdownHook('rate-limit', cleanupRateLimitStore);

  // Initialize structured logging
  const logger = getLogger();
  logger.info('Application instrumentation initialized', {
    nodeEnv: process.env.NODE_ENV,
    timestamp: new Date().toISOString(),
  });
}

