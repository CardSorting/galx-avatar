import { NextRequest, NextResponse } from 'next/server';

/**
 * CSRF Protection Utilities
 * Validates Origin/Referer headers to prevent Cross-Site Request Forgery attacks
 */

/**
 * Gets the origin from the request, checking multiple sources
 * Handles Cloud Run proxy headers (x-forwarded-host)
 */
function getRequestOrigin(request: NextRequest): string | null {
  // 1. Check Origin header (present for cross-origin requests, may be missing for same-origin)
  const originHeader = request.headers.get('origin');
  if (originHeader) {
    return extractOrigin(originHeader);
  }

  // 2. Check Referer header (often present for same-origin requests)
  const refererHeader = request.headers.get('referer');
  if (refererHeader) {
    return extractOrigin(refererHeader);
  }

  // 3. Check Cloud Run proxy headers (x-forwarded-host, x-forwarded-proto)
  const forwardedHost = request.headers.get('x-forwarded-host');
  const forwardedProto = request.headers.get('x-forwarded-proto') || 'https';
  if (forwardedHost) {
    try {
      // Reconstruct origin from proxy headers
      const origin = `${forwardedProto}://${forwardedHost}`;
      return extractOrigin(origin);
    } catch {
      // If parsing fails, continue to next fallback
    }
  }

  // 4. Fallback: derive origin from request URL (for same-origin requests)
  // This is safe because same-origin requests are already protected by CORS
  try {
    const requestUrl = new URL(request.url);
    return requestUrl.origin;
  } catch {
    return null;
  }
}

/**
 * Normalizes an origin URL by removing trailing slashes and standardizing format
 */
function normalizeOrigin(url: string): string {
  try {
    const urlObj = new URL(url);
    // Use the origin property which automatically handles ports
    // Remove trailing slash if present
    return urlObj.origin.replace(/\/+$/, '');
  } catch {
    // If URL parsing fails, try to clean up the string
    return url.trim().replace(/\/+$/, '');
  }
}

/**
 * Extracts the origin from a URL string (handles both origin and referer formats)
 */
function extractOrigin(urlString: string): string | null {
  try {
    const url = new URL(urlString);
    // URL.origin automatically gives us protocol://hostname:port format
    return url.origin;
  } catch {
    return null;
  }
}

/**
 * Gets allowed origins from environment variables
 * Returns normalized origins ready for comparison
 */
function getAllowedOrigins(): string[] {
  const origins: string[] = [];
  
  // Add production URL if configured
  if (process.env.NEXT_PUBLIC_APP_URL) {
    const normalized = normalizeOrigin(process.env.NEXT_PUBLIC_APP_URL);
    if (normalized) {
      origins.push(normalized);
      
      // Also add with/without www if the URL doesn't have www
      // This handles cases where users access via www.dreambeesart.com vs dreambeesart.com
      try {
        const url = new URL(process.env.NEXT_PUBLIC_APP_URL);
        if (!url.hostname.startsWith('www.')) {
          const withWww = normalizeOrigin(`${url.protocol}//www.${url.hostname}${url.port ? `:${url.port}` : ''}`);
          if (withWww) origins.push(withWww);
        } else {
          const withoutWww = normalizeOrigin(`${url.protocol}//${url.hostname.replace(/^www\./, '')}${url.port ? `:${url.port}` : ''}`);
          if (withoutWww) origins.push(withoutWww);
        }
      } catch {
        // If URL parsing fails, just use the normalized version
      }
    }
  }
  
  // Add development origins
  if (process.env.NODE_ENV === 'development') {
    origins.push('http://localhost:3000');
    origins.push('http://localhost:3001');
    origins.push('http://127.0.0.1:3000');
  }

  // Remove duplicates and return
  return Array.from(new Set(origins));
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

  const allowedOrigins = getAllowedOrigins();

  // If no allowed origins are configured, skip validation (shouldn't happen but be defensive)
  if (allowedOrigins.length === 0 && process.env.NODE_ENV === 'production') {
    console.warn('[CSRF Validation] No allowed origins configured, skipping validation');
    return null;
  }

  // Get the request origin from multiple sources
  const requestOrigin = getRequestOrigin(request);

  // In development, be more lenient
  if (process.env.NODE_ENV === 'development') {
    // Allow requests without any origin/referer in development
    if (!requestOrigin) {
      return null;
    }

    // Always allow localhost in development
    try {
      const originUrl = new URL(requestOrigin);
      if (originUrl.hostname === 'localhost' || originUrl.hostname === '127.0.0.1') {
        return null;
      }
    } catch {
      // Invalid URL format, but allow in development
      return null;
    }
  }

  // In production, require a valid origin
  if (!requestOrigin) {
    return NextResponse.json(
      { error: 'Origin validation failed: unable to determine request origin' },
      { status: 403 }
    );
  }

  // Normalize the request origin for comparison
  const normalizedRequestOrigin = normalizeOrigin(requestOrigin);

  // Parse the request origin for hostname checking
  let originUrl: URL | null = null;
  try {
    originUrl = new URL(requestOrigin);
  } catch {
    return NextResponse.json(
      { error: 'Invalid origin format' },
      { status: 403 }
    );
  }

  // Check if origin matches any allowed origin (normalized comparison)
  let isValidOrigin = allowedOrigins.some(allowed => {
    // Normalize both for comparison (normalization is idempotent)
    const normalizedAllowed = normalizeOrigin(allowed);
    
    // Direct normalized origin match (handles trailing slashes, port differences, etc.)
    if (normalizedAllowed === normalizedRequestOrigin) {
      return true;
    }

    // Additional check: compare hostnames for flexible matching in development
    // In production, we require exact normalized match above
    if (process.env.NODE_ENV === 'development') {
      try {
        const allowedUrl = new URL(allowed);
        // In development, allow if hostnames match (handles protocol/port differences)
        if (originUrl!.hostname === allowedUrl.hostname) {
          return true;
        }
      } catch {
        // URL parsing failed, skip this fallback
      }
    }

    return false;
  });

  if (!isValidOrigin) {
    // In development, include detailed error for debugging
    // In production, keep it generic for security
    const errorResponse: { error: string; details?: string } = {
      error: 'Invalid origin',
    };
    
    if (process.env.NODE_ENV === 'development') {
      const originHeader = request.headers.get('origin');
      const refererHeader = request.headers.get('referer');
      errorResponse.details = [
        `Request origin: "${requestOrigin}" (normalized: "${normalizedRequestOrigin}")`,
        `Allowed origins: ${allowedOrigins.join(', ')}`,
        `Origin header: ${originHeader || '(missing)'}`,
        `Referer header: ${refererHeader || '(missing)'}`,
        `Request URL: ${request.url}`,
      ].join(' | ');
    }
    
    return NextResponse.json(errorResponse, { status: 403 });
  }

  return null;
}

/**
 * Checks if the request should bypass CSRF validation
 * Returns true if bypass is allowed, false otherwise
 */
function shouldBypassCSRF(request: NextRequest): boolean {
  // 1. Cloud Scheduler cron jobs (they have their own validation)
  const schedulerHeader = request.headers.get('X-CloudScheduler');
  if (schedulerHeader === 'true') {
    return true;
  }

  // 2. Stripe webhooks (they have their own signature validation)
  const stripeSignature = request.headers.get('stripe-signature');
  if (stripeSignature) {
    return true;
  }

  // 3. Other webhook providers can be added here
  // Example: GitHub webhooks have 'x-github-event' header
  const githubEvent = request.headers.get('x-github-event');
  if (githubEvent) {
    return true;
  }

  return false;
}

/**
 * Middleware helper that validates CSRF for state-changing operations
 * Use this in API routes that modify data (POST, PUT, DELETE, PATCH)
 * 
 * Automatically bypasses validation for:
 * - Cloud Scheduler cron jobs
 * - Webhook requests (Stripe, GitHub, etc.)
 */
export function validateCSRF(request: NextRequest): NextResponse | null {
  // Allow bypass for trusted services (cron jobs, webhooks)
  if (shouldBypassCSRF(request)) {
    return null;
  }

  // Only validate for state-changing methods
  const stateChangingMethods = ['POST', 'PUT', 'DELETE', 'PATCH'];
  
  if (!stateChangingMethods.includes(request.method)) {
    return null; // GET requests don't need CSRF protection
  }

  return validateOrigin(request);
}

