import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  
  // Standalone output for optimized Docker/Cloud Run deployment
  output: 'standalone',
  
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
  
  // Performance optimizations
  experimental: {
    // Optimize package imports
    optimizePackageImports: [
      'framer-motion',
      '@supabase/supabase-js',
      'lucide-react',
    ],
  },
  
  // Compiler optimizations
  compiler: {
    // Remove console.log in production
    removeConsole: process.env.NODE_ENV === 'production' ? {
      exclude: ['error', 'warn'],
    } : false,
  },
  
  // Headers for better caching and performance
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'X-DNS-Prefetch-Control',
            value: 'on',
          },
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
        ],
      },
    ];
  },
};

export default nextConfig;

