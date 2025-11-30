/**
 * Request Size Validation for Cloud Run
 * 
 * Cloud Run has a 32MB request body limit.
 * This module validates request size before processing to provide clear error messages.
 */

import { NextRequest, NextResponse } from 'next/server';

const CLOUD_RUN_MAX_REQUEST_SIZE = 32 * 1024 * 1024; // 32MB (Cloud Run limit)
const MAX_ALLOWED_SIZE = 30 * 1024 * 1024; // 30MB (buffer for safety)

/**
 * Validates that the request size is within Cloud Run limits
 * 
 * @param request - The incoming request
 * @returns null if valid, or an error response if too large
 */
export function validateRequestSize(request: NextRequest): NextResponse | null {
  const contentLength = request.headers.get('content-length');
  
  if (contentLength) {
    const size = parseInt(contentLength, 10);
    
    if (isNaN(size)) {
      // Invalid content-length header, but don't reject (let Cloud Run handle it)
      return null;
    }
    
    if (size > MAX_ALLOWED_SIZE) {
      const sizeMB = (size / 1024 / 1024).toFixed(2);
      const maxMB = (MAX_ALLOWED_SIZE / 1024 / 1024).toFixed(2);
      
      return NextResponse.json(
        {
          error: 'Request too large',
          message: `Request size (${sizeMB}MB) exceeds maximum allowed size of ${maxMB}MB. Cloud Run has a 32MB request limit.`,
          maxSize: MAX_ALLOWED_SIZE,
          actualSize: size,
        },
        { 
          status: 413, // Payload Too Large
          headers: {
            'Retry-After': '0', // Don't retry
          },
        }
      );
    }
  }
  
  // If no content-length header, we can't validate here
  // Cloud Run will reject if it exceeds the limit
  return null;
}

/**
 * Gets the maximum allowed request size in bytes
 */
export function getMaxRequestSize(): number {
  return MAX_ALLOWED_SIZE;
}

/**
 * Gets Cloud Run's maximum request size in bytes
 */
export function getCloudRunMaxRequestSize(): number {
  return CLOUD_RUN_MAX_REQUEST_SIZE;
}

