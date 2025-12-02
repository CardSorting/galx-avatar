import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

/**
 * Adds security headers to the response
 */
function addSecurityHeaders(response: NextResponse): NextResponse {
  // Content Security Policy - adjust based on your needs
  // Allow inline scripts/styles for Next.js (may need adjustment for production)
  const csp = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-eval' 'unsafe-inline'", // unsafe-eval and unsafe-inline needed for Next.js
    "style-src 'self' 'unsafe-inline'", // unsafe-inline needed for styled-components/Tailwind
    "img-src 'self' data: https: blob:",
    "font-src 'self' data:",
    "connect-src 'self' https://*.supabase.co https://*.supabase.io wss://*.supabase.co https://arweave.net https://api.mainnet-beta.solana.com https://api.devnet.solana.com https://api.testnet.solana.com https://node1.bundlr.network https://devnet.bundlr.network https://app.posthog.com", // Arweave, Solana RPC, Bundlr storage, PostHog analytics
    "worker-src 'self'", // Service worker support
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-src 'self' https://js.stripe.com",
  ].join('; ');

  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('X-XSS-Protection', '1; mode=block');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  
  // Content Security Policy - only in production to avoid breaking dev tools
  if (process.env.NODE_ENV === 'production') {
    response.headers.set('Content-Security-Policy', csp);
  }

  return response;
}

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  });

  // Add security headers to the response
  supabaseResponse = addSecurityHeaders(supabaseResponse);

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({
            request,
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // Get session (faster than getUser - reads from cookies)
  // Only validate with server if we need to check user details
  try {
    const {
      data: { session },
      error: sessionError,
    } = await supabase.auth.getSession();
    
    // If session error, treat as no user (session might be invalid)
    if (sessionError) {
      console.warn('Session error in middleware:', sessionError.message);
    }
    
    const user = session?.user ?? null;
    
    // Validate session expiration
    if (session && session.expires_at) {
      const expiresAt = session.expires_at * 1000; // Convert to milliseconds
      if (expiresAt < Date.now()) {
        // Session expired, clear it
        await supabase.auth.signOut();
        // Continue with no user
        return handleRouteProtection(request, null, supabaseResponse);
      }
    }
    
    return handleRouteProtection(request, user, supabaseResponse);
  } catch (error) {
    // If session check fails, treat as unauthenticated
    console.error('Error checking session in middleware:', error);
    return handleRouteProtection(request, null, supabaseResponse);
  }
}

/**
 * Handles route protection logic based on user authentication state
 */
function handleRouteProtection(
  request: NextRequest,
  user: { id: string } | null,
  response: NextResponse
): NextResponse {

  // Define protected routes
  const protectedRoutes = [
    '/dashboard',
    '/create',
    '/studio',
    '/vault',
    '/explore',
    '/profile',
    '/notifications',
    '/settings',
    '/drops', // Drops management page is protected
  ];

  // Define auth routes (redirect if already logged in)
  const authRoutes = ['/login', '/signup'];

  const { pathname } = request.nextUrl;

  // Special handling for drops routes:
  // - /drops exactly = protected (management page)
  // - /drops/[dropId] = public (minting page)
  const isDropsManagementPage = pathname === '/drops';
  const isDropsMintingPage = pathname.startsWith('/drops/') && pathname !== '/drops';

  // Check if current path is protected
  const isProtectedRoute = protectedRoutes.some(route => {
    if (route === '/drops') {
      return isDropsManagementPage; // Only protect exact /drops, not /drops/*
    }
    return pathname.startsWith(route);
  });

  // Check if current path is auth route
  const isAuthRoute = authRoutes.some(route => 
    pathname.startsWith(route)
  );

  // Redirect unauthenticated users from protected routes to login
  if (isProtectedRoute && !user) {
    const redirectUrl = new URL('/login', request.url);
    redirectUrl.searchParams.set('redirect', pathname);
    const redirectResponse = NextResponse.redirect(redirectUrl);
    return addSecurityHeaders(redirectResponse);
  }

  // Redirect authenticated users from auth routes to dashboard
  if (isAuthRoute && user) {
    const redirectResponse = NextResponse.redirect(new URL('/dashboard', request.url));
    return addSecurityHeaders(redirectResponse);
  }

  return response;
}

