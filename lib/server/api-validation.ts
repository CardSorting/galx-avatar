import { NextResponse } from 'next/server';
import type { ApiError } from '@/types/api';

/**
 * Server-side API validation and error handling utilities
 */

const isProduction = process.env.NODE_ENV === 'production';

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
 * Validates that a string value is within length limits
 */
export function validateStringLength(
  value: string,
  fieldName: string,
  minLength: number = 1,
  maxLength: number = 10000
): string | null {
  if (value.length < minLength) {
    return `${fieldName} must be at least ${minLength} characters`;
  }
  if (value.length > maxLength) {
    return `${fieldName} must be no more than ${maxLength} characters`;
  }
  return null;
}

/**
 * Validates that a number is within a range
 */
export function validateNumberRange(
  value: unknown,
  fieldName: string,
  min: number = 0,
  max: number = Number.MAX_SAFE_INTEGER
): string | null {
  if (typeof value !== 'number' || isNaN(value)) {
    return `${fieldName} must be a valid number`;
  }
  if (value < min) {
    return `${fieldName} must be at least ${min}`;
  }
  if (value > max) {
    return `${fieldName} must be no more than ${max}`;
  }
  return null;
}

/**
 * Validates that a value is a valid date and optionally checks if it's in the future
 */
export function validateDate(
  value: unknown,
  fieldName: string,
  mustBeFuture: boolean = false
): string | null {
  if (!(value instanceof Date) && typeof value !== 'string') {
    return `${fieldName} must be a valid date`;
  }

  const date = value instanceof Date ? value : new Date(value);
  
  if (isNaN(date.getTime())) {
    return `${fieldName} must be a valid date`;
  }

  if (mustBeFuture && date <= new Date()) {
    return `${fieldName} must be in the future`;
  }

  return null;
}

/**
 * Validates that a date is after another date
 */
export function validateDateAfter(
  value: Date | string,
  afterDate: Date | string,
  fieldName: string
): string | null {
  const date = value instanceof Date ? value : new Date(value);
  const after = afterDate instanceof Date ? afterDate : new Date(afterDate);

  if (date <= after) {
    return `${fieldName} must be after ${after instanceof Date ? after.toISOString() : after}`;
  }

  return null;
}

/**
 * Allowed image MIME types
 */
const ALLOWED_IMAGE_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/gif',
  'image/webp',
];

/**
 * Maximum file size in bytes (10MB)
 */
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

/**
 * Validates file type for image uploads
 */
export function validateImageFileType(
  file: File | Blob,
  fieldName: string = 'File'
): string | null {
  if (!(file instanceof File) && !(file instanceof Blob)) {
    return `${fieldName} must be a File or Blob`;
  }

  const fileType = file.type?.toLowerCase() || '';
  
  if (!fileType) {
    return `${fieldName} must have a valid MIME type`;
  }

  if (!ALLOWED_IMAGE_TYPES.includes(fileType)) {
    return `${fieldName} must be an image (${ALLOWED_IMAGE_TYPES.join(', ')})`;
  }

  return null;
}

/**
 * Validates file size
 */
export function validateFileSize(
  file: File | Blob,
  fieldName: string = 'File',
  maxSize: number = MAX_FILE_SIZE
): string | null {
  if (!(file instanceof File) && !(file instanceof Blob)) {
    return `${fieldName} must be a File or Blob`;
  }

  if (file.size > maxSize) {
    const maxSizeMB = (maxSize / (1024 * 1024)).toFixed(2);
    return `${fieldName} size must be less than ${maxSizeMB}MB`;
  }

  if (file.size === 0) {
    return `${fieldName} cannot be empty`;
  }

  return null;
}

/**
 * Validates image file (type and size)
 */
export function validateImageFile(
  file: File | Blob,
  fieldName: string = 'File',
  maxSize: number = MAX_FILE_SIZE
): string | null {
  const typeError = validateImageFileType(file, fieldName);
  if (typeError) return typeError;

  const sizeError = validateFileSize(file, fieldName, maxSize);
  if (sizeError) return sizeError;

  return null;
}

/**
 * Maximum base64 image size in bytes (10MB)
 * Base64 encoding increases size by ~33%, so we allow slightly more
 */
const MAX_BASE64_SIZE = 15 * 1024 * 1024; // 15MB to account for base64 overhead

/**
 * Validates base64 image data format
 * Expected format: data:image/[type];base64,[data]
 */
export function validateBase64Image(
  imageData: string,
  fieldName: string = 'Image data',
  maxSize: number = MAX_BASE64_SIZE
): string | null {
  if (typeof imageData !== 'string' || !imageData.trim()) {
    return `${fieldName} is required and must be a non-empty string`;
  }

  // Check base64 data URL format
  const base64DataUrlPattern = /^data:image\/(jpeg|jpg|png|gif|webp);base64,/i;
  if (!base64DataUrlPattern.test(imageData)) {
    return `${fieldName} must be a valid base64 image data URL (format: data:image/[type];base64,[data])`;
  }

  // Extract MIME type
  const mimeTypeMatch = imageData.match(/^data:image\/([^;]+);base64,/i);
  if (!mimeTypeMatch) {
    return `${fieldName} has invalid MIME type format`;
  }

  const mimeType = `image/${mimeTypeMatch[1].toLowerCase()}`;
  if (!ALLOWED_IMAGE_TYPES.includes(mimeType)) {
    return `${fieldName} must be one of the allowed image types: ${ALLOWED_IMAGE_TYPES.join(', ')}`;
  }

  // Extract base64 data
  const base64Data = imageData.split(',')[1];
  if (!base64Data) {
    return `${fieldName} must contain base64 encoded data`;
  }

  // Validate base64 format
  const base64Pattern = /^[A-Za-z0-9+/]*={0,2}$/;
  if (!base64Pattern.test(base64Data)) {
    return `${fieldName} contains invalid base64 characters`;
  }

  // Calculate approximate decoded size (base64 is ~33% larger than binary)
  // Actual size = (base64Length * 3) / 4
  const approximateSize = (base64Data.length * 3) / 4;
  
  if (approximateSize > maxSize) {
    const maxSizeMB = (maxSize / (1024 * 1024)).toFixed(2);
    const actualSizeMB = (approximateSize / (1024 * 1024)).toFixed(2);
    return `${fieldName} size (${actualSizeMB}MB) exceeds maximum of ${maxSizeMB}MB`;
  }

  if (approximateSize === 0) {
    return `${fieldName} cannot be empty`;
  }

  return null;
}

/**
 * Validates prompt/instruction text with length limits
 * Used for AI generation prompts
 */
export function validatePrompt(
  prompt: string,
  fieldName: string = 'Prompt',
  minLength: number = 3,
  maxLength: number = 2000
): string | null {
  const requiredError = validateRequiredString(prompt, fieldName);
  if (requiredError) return requiredError;

  const lengthError = validateStringLength(prompt, fieldName, minLength, maxLength);
  if (lengthError) return lengthError;

  // Check for potentially malicious content (basic check)
  // Look for suspicious patterns that might be injection attempts
  const suspiciousPatterns = [
    /<script/i,
    /javascript:/i,
    /on\w+\s*=/i, // onclick=, onerror=, etc.
  ];

  for (const pattern of suspiciousPatterns) {
    if (pattern.test(prompt)) {
      return `${fieldName} contains invalid characters or patterns`;
    }
  }

  return null;
}

/**
 * Sanitizes error messages for production
 */
function sanitizeErrorMessage(error: unknown): string {
  if (!isProduction) {
    // In development, return full error message
    return error instanceof Error ? error.message : 'Unknown error occurred';
  }

  // In production, return generic message
  // Log full error details server-side only
  if (error instanceof Error) {
    // Check if it's a known safe error type
    const safeErrors = ['ValidationError', 'UnauthorizedError', 'NotFoundError'];
    const errorName = error.constructor.name;
    
    if (safeErrors.includes(errorName)) {
      return error.message;
    }
  }

  // Generic error message for production
  return 'An error occurred while processing your request. Please try again.';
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
 * In production, sanitizes error messages to prevent information disclosure
 */
export function handleApiError(error: unknown): NextResponse<ApiError> {
  // Always log full error details server-side
  console.error('API error:', error);
  
  const sanitizedMessage = sanitizeErrorMessage(error);
  
  return NextResponse.json<ApiError>(
    { error: 'Request failed', details: sanitizedMessage },
    { status: 500 }
  );
}

