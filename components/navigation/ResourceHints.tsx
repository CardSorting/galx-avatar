'use client';

import { useEffect } from 'react';

/**
 * Client component for adding resource hints dynamically
 * Next.js metadata API doesn't support dynamic resource hints, so we use this
 */
export function ResourceHints() {
  useEffect(() => {
    // DNS prefetch for external resources
    const addLink = (rel: string, href: string, as?: string) => {
      const link = document.createElement('link');
      link.rel = rel;
      link.href = href;
      if (as) {
        link.setAttribute('as', as);
      }
      document.head.appendChild(link);
    };

    // DNS prefetch for fonts
    addLink('dns-prefetch', 'https://fonts.googleapis.com');
    addLink('dns-prefetch', 'https://fonts.gstatic.com');

    // Preconnect to Supabase for faster API calls
    if (process.env.NEXT_PUBLIC_SUPABASE_URL) {
      addLink('preconnect', process.env.NEXT_PUBLIC_SUPABASE_URL);
      addLink('dns-prefetch', process.env.NEXT_PUBLIC_SUPABASE_URL);
    }

    // Prefetch critical routes
    addLink('prefetch', '/dashboard', 'document');
    addLink('prefetch', '/studio', 'document');
  }, []);

  return null;
}

