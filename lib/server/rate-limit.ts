import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/server';
import { getLogger } from './structured-logger';

/**
 * Distributed rate limiting using Supabase/PostgreSQL
 * Works across multiple Cloud Run instances
 */

/**
 * Rate limit configuration
 */
export interface RateLimitConfig {
  /** Maximum number of requests allowed in the window */
  maxRequests: number;
  /** Time window in milliseconds */
  windowMs: number;
  /** Optional custom identifier (defaults to IP address) */
  identifier?: string;
}

/**
 * Gets a unique identifier for rate limiting
 * Defaults to IP address, but can be customized (e.g., user ID)
 */
function getIdentifier(request: NextRequest, customIdentifier?: string): string {
  if (customIdentifier) {
    return customIdentifier;
  }
  
  // Get IP address from request
  const forwarded = request.headers.get('x-forwarded-for');
  const ip = forwarded ? forwarded.split(',')[0] : 
             request.headers.get('x-real-ip') || 
             'unknown';
  
  return ip;
}

/**
 * Calculates the window start time (rounded to window boundary)
 * This ensures all instances use the same window boundaries
 */
function getWindowStart(now: number, windowMs: number): Date {
  // Round down to the nearest window boundary
  const windowStart = Math.floor(now / windowMs) * windowMs;
  return new Date(windowStart);
}

/**
 * Distributed rate limit middleware using Supabase
 * Returns null if request is allowed, or an error response if rate limited
 */
export async function rateLimit(
  request: NextRequest,
  config: RateLimitConfig
): Promise<NextResponse | null> {
  const logger = getLogger();
  const identifier = getIdentifier(request, config.identifier);
  const now = Date.now();
  const windowStart = getWindowStart(now, config.windowMs);
  const windowEnd = new Date(windowStart.getTime() + config.windowMs);

  try {
    const admin = await createAdminClient();

    // Try to use the database function first (most efficient)
    try {
      const { data, error } = await (admin.rpc as any)('increment_rate_limit', {
        p_identifier: identifier,
        p_window_start: windowStart.toISOString(),
        p_max_requests: config.maxRequests,
        p_window_ms: config.windowMs,
      });

      if (error) {
        throw error;
      }

      const result = data as { request_count: number; limit_exceeded: boolean } | null;

      if (!result) {
        logger.warn('Rate limit function returned null, using fallback');
        return await rateLimitFallback(admin, identifier, windowStart, config, now, windowEnd);
      }

      if (result.limit_exceeded) {
        const retryAfter = Math.ceil((windowEnd.getTime() - now) / 1000);
        
        return NextResponse.json(
          {
            error: 'Too many requests',
            message: `Rate limit exceeded. Please try again after ${retryAfter} seconds.`,
            retryAfter,
          },
          {
            status: 429,
            headers: {
              'Retry-After': retryAfter.toString(),
              'X-RateLimit-Limit': config.maxRequests.toString(),
              'X-RateLimit-Remaining': '0',
              'X-RateLimit-Reset': windowEnd.toISOString(),
            },
          }
        );
      }

      // Request allowed
      return null;
    } catch (rpcError: any) {
      // If the function doesn't exist yet, fall back to manual upsert
      // This handles the case where migration hasn't been run yet
      if (rpcError?.code === '42883' || rpcError?.message?.includes('function') || rpcError?.message?.includes('does not exist')) {
        logger.warn('Rate limit function not found, using fallback', { error: rpcError.message });
        return await rateLimitFallback(admin, identifier, windowStart, config, now, windowEnd);
      }
      // For other errors, log and use fallback
      logger.warn('Rate limit RPC call failed, using fallback', { error: rpcError.message });
      return await rateLimitFallback(admin, identifier, windowStart, config, now, windowEnd);
    }
  } catch (error) {
    logger.error('Rate limit check failed', error);
    // Fail open: allow request on error to avoid blocking legitimate users
    return null;
  }
}

/**
 * Fallback implementation using direct table operations
 * Used when the database function isn't available yet
 */
async function rateLimitFallback(
  admin: any,
  identifier: string,
  windowStart: Date,
  config: RateLimitConfig,
  now: number,
  windowEnd: Date
): Promise<NextResponse | null> {
  try {
    // Try to get existing record
    const { data: existing } = await admin
      .from('rate_limits')
      .select('request_count')
      .eq('identifier', identifier)
      .eq('window_start', windowStart.toISOString())
      .single();

    let requestCount: number;

    if (existing) {
      // Update existing record
      const { data: updated, error: updateError } = await admin
        .from('rate_limits')
        .update({ 
          request_count: (existing.request_count || 0) + 1,
          updated_at: new Date().toISOString(),
        })
        .eq('identifier', identifier)
        .eq('window_start', windowStart.toISOString())
        .select('request_count')
        .single();

      if (updateError) {
        throw updateError;
      }

      requestCount = updated?.request_count || 0;
    } else {
      // Insert new record
      const { data: inserted, error: insertError } = await admin
        .from('rate_limits')
        .insert({
          identifier,
          window_start: windowStart.toISOString(),
          request_count: 1,
          max_requests: config.maxRequests,
          window_ms: config.windowMs,
        })
        .select('request_count')
        .single();

      if (insertError) {
        // Race condition: another instance created it, try to update
        const { data: retry } = await admin
          .from('rate_limits')
          .select('request_count')
          .eq('identifier', identifier)
          .eq('window_start', windowStart.toISOString())
          .single();

        if (retry) {
          const { data: updated } = await admin
            .from('rate_limits')
            .update({ 
              request_count: (retry.request_count || 0) + 1,
              updated_at: new Date().toISOString(),
            })
            .eq('identifier', identifier)
            .eq('window_start', windowStart.toISOString())
            .select('request_count')
            .single();

          requestCount = updated?.request_count || 0;
        } else {
          throw insertError;
        }
      } else {
        requestCount = inserted?.request_count || 1;
      }
    }

    // Check if limit exceeded
    if (requestCount > config.maxRequests) {
      const retryAfter = Math.ceil((windowEnd.getTime() - now) / 1000);
      
      return NextResponse.json(
        {
          error: 'Too many requests',
          message: `Rate limit exceeded. Please try again after ${retryAfter} seconds.`,
          retryAfter,
        },
        {
          status: 429,
          headers: {
            'Retry-After': retryAfter.toString(),
            'X-RateLimit-Limit': config.maxRequests.toString(),
            'X-RateLimit-Remaining': '0',
            'X-RateLimit-Reset': windowEnd.toISOString(),
          },
        }
      );
    }

    return null;
  } catch (error) {
    const logger = getLogger();
    logger.error('Rate limit fallback failed', error);
    // Fail open
    return null;
  }
}

/**
 * Pre-configured rate limiters for common use cases
 */
export const rateLimiters = {
  /** Strict rate limiter: 10 requests per minute */
  strict: async (request: NextRequest) => rateLimit(request, {
    maxRequests: 10,
    windowMs: 60 * 1000, // 1 minute
  }),

  /** Moderate rate limiter: 30 requests per minute */
  moderate: async (request: NextRequest) => rateLimit(request, {
    maxRequests: 30,
    windowMs: 60 * 1000, // 1 minute
  }),

  /** Generous rate limiter: 100 requests per minute */
  generous: async (request: NextRequest) => rateLimit(request, {
    maxRequests: 100,
    windowMs: 60 * 1000, // 1 minute
  }),

  /** AI endpoint rate limiter: 5 requests per minute (strict for expensive operations) */
  aiEndpoint: async (request: NextRequest, userId?: string) => rateLimit(request, {
    maxRequests: 5,
    windowMs: 60 * 1000, // 1 minute
    identifier: userId, // Rate limit per user for AI endpoints
  }),
};

/**
 * Helper to apply rate limiting to API routes
 * Usage:
 * ```
 * const rateLimitError = await applyRateLimit(request, 'aiEndpoint', user?.id);
 * if (rateLimitError) return rateLimitError;
 * ```
 */
export async function applyRateLimit(
  request: NextRequest,
  limiter: 'strict' | 'moderate' | 'generous' | 'aiEndpoint',
  userId?: string
): Promise<NextResponse | null> {
  if (limiter === 'aiEndpoint') {
    return rateLimiters.aiEndpoint(request, userId);
  }
  return rateLimiters[limiter](request);
}

/**
 * Cleanup function for graceful shutdown
 * No longer needed with database-backed rate limiting, but kept for API compatibility
 */
export function cleanupRateLimitStore(): void {
  // No-op: database handles cleanup automatically
}
