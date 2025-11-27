import type { NextConfig } from 'next';
import { withSentryConfig } from '@sentry/nextjs';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  
  // Environment variables available to the browser
  env: {
    // Note: GEMINI_API_KEY should remain server-only for security
  },
  
  // Image optimization configuration
  images: {
    remotePatterns: [],
    // Allow data URLs for base64 images
    dangerouslyAllowSVG: true,
  },
};

// Make sure adding Sentry options is the last code to run before exporting
export default withSentryConfig(nextConfig, {
  // For all available options, see:
  // https://docs.sentry.io/platforms/javascript/guides/nextjs/manual-setup/

  // Suppresses source map uploading logs during build
  silent: true,
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  
  // Only upload source maps in production
  widenClientFileUpload: true,
  disableLogger: true,
  
  // Source maps configuration
  sourcemaps: {
    deleteSourcemapsAfterUpload: true,
  },
  
  // Automatically annotate React components to show their props/state in Sentry
  // Temporarily disabled to fix webpack bundling issues with client components
  reactComponentAnnotation: {
    enabled: false,
  },
});

