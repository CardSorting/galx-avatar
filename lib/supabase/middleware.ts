import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  });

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

  // Refresh the session
  const {
    data: { user },
  } = await supabase.auth.getUser();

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
    return NextResponse.redirect(redirectUrl);
  }

  // Redirect authenticated users from auth routes to dashboard
  if (isAuthRoute && user) {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }

  return supabaseResponse;
}

