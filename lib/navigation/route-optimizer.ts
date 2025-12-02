/**
 * Route optimization utilities for faster navigation
 */

/**
 * Critical routes that should be prefetched immediately
 */
export const CRITICAL_ROUTES = [
  '/dashboard',
  '/studio',
  '/vault',
  '/create',
] as const;

/**
 * Routes that should be prefetched on hover
 */
export const HOVER_PREFETCH_ROUTES = [
  '/explore',
  '/settings',
  '/profile',
] as const;

/**
 * Prefetch strategy based on route importance
 */
export const ROUTE_PREFETCH_STRATEGY = {
  critical: CRITICAL_ROUTES,
  hover: HOVER_PREFETCH_ROUTES,
} as const;

/**
 * Get prefetch priority for a route
 */
export function getPrefetchPriority(route: string): 'high' | 'medium' | 'low' {
  if (CRITICAL_ROUTES.includes(route as typeof CRITICAL_ROUTES[number])) {
    return 'high';
  }
  if (HOVER_PREFETCH_ROUTES.includes(route as typeof HOVER_PREFETCH_ROUTES[number])) {
    return 'medium';
  }
  return 'low';
}

/**
 * Check if route should be prefetched immediately
 */
export function shouldPrefetchImmediately(route: string): boolean {
  return CRITICAL_ROUTES.includes(route as typeof CRITICAL_ROUTES[number]);
}

/**
 * Check if route should be prefetched on hover
 */
export function shouldPrefetchOnHover(route: string): boolean {
  return HOVER_PREFETCH_ROUTES.includes(route as typeof HOVER_PREFETCH_ROUTES[number]);
}

