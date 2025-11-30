import { NextRequest, NextResponse } from 'next/server';

/**
 * Simple in-memory rate limiting utility
 * For production, consider using Redis or a dedicated rate limiting service
 */

interface RateLimitStore {
  [key: string]: {
    count: number;
    resetAt: number;
  };
}

// In-memory store (clears on server restart)
// For production, use Redis or similar
const rateLimitStore: RateLimitStore = {};

/**
 * Clean up expired entries (run periodically)
 */
function cleanupExpiredEntries() {
  const now = Date.now();
  Object.keys(rateLimitStore).forEach(key => {
    if (rateLimitStore[key].resetAt < now) {
      delete rateLimitStore[key];
    }
  });
}

// Store interval ID for cleanup
let cleanupInterval: NodeJS.Timeout | null = null;

// Clean up every 5 minutes
if (typeof setInterval !== 'undefined') {
  cleanupInterval = setInterval(cleanupExpiredEntries, 5 * 60 * 1000);
}

/**
 * Cleans up the rate limit store and stops the cleanup interval
 * Should be called during graceful shutdown
 */
export function cleanupRateLimitStore(): void {
  if (cleanupInterval) {
    clearInterval(cleanupInterval);
    cleanupInterval = null;
  }
  // Clear the store
  Object.keys(rateLimitStore).forEach(key => {
    delete rateLimitStore[key];
  });
}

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
 * Rate limit middleware
 * Returns null if request is allowed, or an error response if rate limited
 */
export function rateLimit(
  request: NextRequest,
  config: RateLimitConfig
): NextResponse | null {
  const identifier = getIdentifier(request, config.identifier);
  const now = Date.now();
  const key = identifier;

  // Clean up old entries
  if (rateLimitStore[key] && rateLimitStore[key].resetAt < now) {
    delete rateLimitStore[key];
  }

  // Initialize or get current count
  if (!rateLimitStore[key]) {
    rateLimitStore[key] = {
      count: 0,
      resetAt: now + config.windowMs,
    };
  }

  const limit = rateLimitStore[key];

  // Check if limit exceeded
  if (limit.count >= config.maxRequests) {
    const retryAfter = Math.ceil((limit.resetAt - now) / 1000);
    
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
          'X-RateLimit-Reset': new Date(limit.resetAt).toISOString(),
        },
      }
    );
  }

  // Increment count
  limit.count++;

  // Return null to allow the request (with rate limit headers)
  return null;
}

/**
 * Pre-configured rate limiters for common use cases
 */
export const rateLimiters = {
  /** Strict rate limiter: 10 requests per minute */
  strict: (request: NextRequest) => rateLimit(request, {
    maxRequests: 10,
    windowMs: 60 * 1000, // 1 minute
  }),

  /** Moderate rate limiter: 30 requests per minute */
  moderate: (request: NextRequest) => rateLimit(request, {
    maxRequests: 30,
    windowMs: 60 * 1000, // 1 minute
  }),

  /** Generous rate limiter: 100 requests per minute */
  generous: (request: NextRequest) => rateLimit(request, {
    maxRequests: 100,
    windowMs: 60 * 1000, // 1 minute
  }),

  /** AI endpoint rate limiter: 5 requests per minute (strict for expensive operations) */
  aiEndpoint: (request: NextRequest, userId?: string) => rateLimit(request, {
    maxRequests: 5,
    windowMs: 60 * 1000, // 1 minute
    identifier: userId, // Rate limit per user for AI endpoints
  }),
};

/**
 * Helper to apply rate limiting to API routes
 * Usage:
 * ```
 * const rateLimitError = rateLimiters.aiEndpoint(request, user?.id);
 * if (rateLimitError) return rateLimitError;
 * ```
 */
export function applyRateLimit(
  request: NextRequest,
  limiter: 'strict' | 'moderate' | 'generous' | 'aiEndpoint',
  userId?: string
): NextResponse | null {
  if (limiter === 'aiEndpoint') {
    return rateLimiters.aiEndpoint(request, userId);
  }
  return rateLimiters[limiter](request);
}

