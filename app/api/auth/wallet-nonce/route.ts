import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/server';
import crypto from 'crypto';
import { createRequestLogger, logRequestStart, logRequestEnd, logRequestError } from '@/lib/server/structured-logger';
import { handleApiError, createErrorResponse } from '@/lib/server/api-validation';
import { applyRateLimit } from '@/lib/server/rate-limit';

/**
 * Server-issued nonce endpoint for wallet login
 * 
 * Production-ready implementation with:
 * - Secure nonce generation (32 bytes)
 * - Database storage with origin/IP binding
 * - Rate limiting to prevent abuse
 * - Strict origin validation
 * - Automatic expiry (5 minutes)
 * - Audit logging
 * 
 * This prevents replay attacks and ensures authentication requests are fresh
 */
export async function POST(request: NextRequest) {
  const requestId = logRequestStart(request);
  const logger = createRequestLogger(request);
  const startTime = Date.now();
  
  try {
    // Rate limiting: Use strict rate limit (10 requests per minute)
    const ipAddressForRateLimit = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
                                   request.headers.get('x-real-ip') ||
                                   'anonymous';
    const rateLimitError = applyRateLimit(request, 'strict', ipAddressForRateLimit);
    if (rateLimitError) {
      logger.warn('Rate limit exceeded for wallet nonce request', {
        ip: ipAddressForRateLimit,
      });
      return rateLimitError;
    }

    // Extract and validate origin
    const origin = request.headers.get('origin') || request.headers.get('referer');
    const userAgent = request.headers.get('user-agent');
    const ipAddress = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
                      request.headers.get('x-real-ip') ||
                      'unknown';
    
    // Strict origin validation for production
    const allowedOrigins = [
      process.env.NEXT_PUBLIC_APP_URL,
      ...(process.env.NODE_ENV === 'development' 
        ? ['http://localhost:3000', 'http://localhost:3001', 'http://127.0.0.1:3000']
        : []),
    ].filter((url): url is string => Boolean(url));
    
    let originUrl: URL | null = null;
    let isValidOrigin = false;
    
    if (origin) {
      try {
        originUrl = new URL(origin);
        
        // Validate against allowed origins
        isValidOrigin = allowedOrigins.some(allowed => {
          try {
            const allowedUrl = new URL(allowed);
            // Match hostname exactly (including subdomains if needed)
            const hostnameMatch = originUrl!.hostname === allowedUrl.hostname ||
                                 originUrl!.hostname.endsWith('.' + allowedUrl.hostname);
            
            // In development, allow localhost variations
            if (process.env.NODE_ENV === 'development') {
              return hostnameMatch || originUrl!.hostname === 'localhost' || originUrl!.hostname === '127.0.0.1';
            }
            
            return hostnameMatch;
          } catch {
            return false;
          }
        });
      } catch (urlError) {
        logger.warn('Invalid origin URL format', {
          origin,
          error: urlError instanceof Error ? {
            name: urlError.name,
            message: urlError.message,
            stack: urlError.stack,
          } : {
            name: 'URLParseError',
            message: String(urlError),
          },
        });
      }
    }
    
    // In production, require valid origin
    if (process.env.NODE_ENV === 'production' && !isValidOrigin) {
      logger.warn('Invalid origin for wallet nonce request', {
        origin,
        ipAddress,
        allowedOrigins,
      });
      return createErrorResponse('Forbidden', 'Invalid origin', 403);
    }

    // Generate cryptographically secure random nonce (32 bytes = 256 bits)
    const nonce = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes expiry
    
    // Store nonce in database with origin/IP binding for security
    const admin = await createAdminClient();
    
    const { error: insertError } = await (admin
      .from('wallet_nonces' as any)
      .insert({
        nonce,
        origin: originUrl?.origin || origin || 'unknown',
        ip_address: ipAddress !== 'unknown' ? ipAddress : null,
        user_agent: userAgent,
        expires_at: expiresAt.toISOString(),
      }) as unknown as Promise<{ error: any }>);

    if (insertError) {
      logger.error('Failed to store wallet nonce', insertError, {
        origin: originUrl?.origin,
        ipAddress,
      });
      // Don't expose database errors to client
      return createErrorResponse(
        'Internal Server Error',
        'Failed to generate nonce',
        500
      );
    }

    const duration = Date.now() - startTime;
    logRequestEnd(request, 200, duration);
    
    logger.info('Wallet nonce generated', {
      nonce: nonce.substring(0, 8) + '...', // Log partial nonce for debugging
      origin: originUrl?.origin || origin,
      expiresAt: expiresAt.toISOString(),
    });
    
    return NextResponse.json({
      nonce,
      expiresAt: expiresAt.toISOString(),
      statement: `I accept the Terms of Service and Privacy Policy at ${originUrl?.origin || process.env.NEXT_PUBLIC_APP_URL || 'https://dreambeesart.com'}/terms. Sign in to DreamBeesArt Avatar Forge.`,
      origin: originUrl?.origin || origin || 'unknown',
    });
  } catch (error) {
    const duration = Date.now() - startTime;
    logRequestError(request, error, 500, duration);
    return handleApiError(error);
  }
}

