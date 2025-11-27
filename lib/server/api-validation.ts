import { NextResponse } from 'next/server';
import type { ApiError } from '@/types/api';

/**
 * Server-side API validation and error handling utilities
 */

/**
 * Validates that a string value is present and non-empty
 */
export function validateRequiredString(
  value: unknown,
  fieldName: string
): string | null {
  if (typeof value !== 'string' || !value.trim()) {
    return `${fieldName} is required and must be a non-empty string`;
  }
  return null;
}

/**
 * Creates a standardized API error response
 */
export function createErrorResponse(
  error: string,
  details: string,
  status: number = 400
): NextResponse<ApiError> {
  return NextResponse.json<ApiError>(
    { error, details },
    { status }
  );
}

/**
 * Handles API errors and returns appropriate response
 */
export function handleApiError(error: unknown): NextResponse<ApiError> {
  console.error('API error:', error);
  const errorMessage =
    error instanceof Error ? error.message : 'Unknown error occurred';
  
  return NextResponse.json<ApiError>(
    { error: 'Request failed', details: errorMessage },
    { status: 500 }
  );
}

