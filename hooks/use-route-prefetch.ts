'use client';

import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';

/**
 * Hook for intelligent route prefetching
 * Prefetches routes when navigation items become visible in viewport
 */
export function useRoutePrefetch(routes: string[]) {
  const router = useRouter();
  const prefetchedRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    // Only run in browser
    if (typeof window === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const href = entry.target.getAttribute('data-href');
            if (href && !prefetchedRef.current.has(href)) {
              // Prefetch route when link becomes visible
              router.prefetch(href);
              prefetchedRef.current.add(href);
            }
          }
        });
      },
      {
        // Start prefetching when link is 200px away from viewport
        rootMargin: '200px',
        threshold: 0.1,
      }
    );

    // Observe all navigation links
    routes.forEach((route) => {
      const link = document.querySelector(`[href="${route}"]`);
      if (link) {
        link.setAttribute('data-href', route);
        observer.observe(link);
      }
    });

    return () => {
      observer.disconnect();
    };
  }, [router, routes]);
}

/**
 * Aggressive prefetching for critical routes
 * Prefetches immediately on mount
 */
export function useCriticalRoutePrefetch(routes: string[]) {
  const router = useRouter();

  useEffect(() => {
    // Prefetch critical routes immediately
    routes.forEach((route) => {
      router.prefetch(route);
    });
  }, [router, routes]);
}

