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
};

export default nextConfig;

