import type { NextConfig } from 'next';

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
  
  // Webpack configuration to handle chunk loading errors
  webpack: (config, { isServer }) => {
    // Add error handling for chunk loading failures
    if (!isServer) {
      config.optimization = {
        ...config.optimization,
        moduleIds: 'deterministic',
        runtimeChunk: 'single',
      };
    }
    
    return config;
  },
  
  // Handle chunk loading errors gracefully
  onDemandEntries: {
    // Period (in ms) where the server will keep pages in the buffer
    maxInactiveAge: 25 * 1000,
    // Number of pages that should be kept simultaneously without being disposed
    pagesBufferLength: 2,
  },
};

export default nextConfig;

