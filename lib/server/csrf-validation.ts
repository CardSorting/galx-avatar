import { NextRequest, NextResponse } from 'next/server';

/**
 * CSRF Protection Utilities
 * Validates Origin/Referer headers to prevent Cross-Site Request Forgery attacks
 */

/**
 * Gets allowed origins from environment variables
 */
function getAllowedOrigins(): string[] {
  const origins = [
    process.env.NEXT_PUBLIC_APP_URL,
    'http://localhost:3000',
    'http://localhost:3001',
  ].filter(Boolean) as string[];

  return origins;
}

/**
 * Validates that the request origin/referer matches allowed domains
 * Returns null if valid, or an error response if invalid
 */
export function validateOrigin(request: NextRequest): NextResponse | null {
  // Skip validation in development if explicitly disabled
  if (process.env.NODE_ENV === 'development' && process.env.DISABLE_CSRF_VALIDATION === 'true') {
    return null;
  }

  const origin = request.headers.get('origin') || request.headers.get('referer');
  const allowedOrigins = getAllowedOrigins();

  // Allow requests without Origin/Referer in some cases (e.g., direct API calls, Postman)
  // But enforce strict validation in production for state-changing operations
  if (!origin) {
    // In production, require Origin/Referer for security
    if (process.env.NODE_ENV === 'production') {
      return NextResponse.json(
        { error: 'Origin or Referer header is required' },
        { status: 403 }
      );
    }
    // In development, allow requests without Origin/Referer
    return null;
  }

  let originUrl: URL | null = null;
  try {
    originUrl = new URL(origin);
  } catch {
    return NextResponse.json(
      { error: 'Invalid origin format' },
      { status: 403 }
    );
  }

  // Check if origin matches any allowed origin
  const isValidOrigin = allowedOrigins.some(allowed => {
    try {
      const allowedUrl = new URL(allowed);
      // Match hostname and optionally port
      const hostnameMatch = originUrl!.hostname === allowedUrl.hostname;
      const portMatch = 
        originUrl!.port === allowedUrl.port ||
        (!originUrl!.port && !allowedUrl.port) ||
        (originUrl!.port === '' && allowedUrl.port === '');
      
      return hostnameMatch && (portMatch || process.env.NODE_ENV === 'development');
    } catch {
      return false;
    }
  });

  // In development, also allow localhost with any port
  if (!isValidOrigin && process.env.NODE_ENV === 'development') {
    if (originUrl.hostname === 'localhost' || originUrl.hostname === '127.0.0.1') {
      return null;
    }
  }

  if (!isValidOrigin) {
    return NextResponse.json(
      { error: 'Invalid origin' },
      { status: 403 }
    );
  }

  return null;
}

/**
 * Middleware helper that validates CSRF for state-changing operations
 * Use this in API routes that modify data (POST, PUT, DELETE, PATCH)
 */
export function validateCSRF(request: NextRequest): NextResponse | null {
  // Only validate for state-changing methods
  const stateChangingMethods = ['POST', 'PUT', 'DELETE', 'PATCH'];
  
  if (!stateChangingMethods.includes(request.method)) {
    return null; // GET requests don't need CSRF protection
  }

  return validateOrigin(request);
}

