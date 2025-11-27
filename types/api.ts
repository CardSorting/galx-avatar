/**
 * API request/response type definitions
 */

// API Request/Response types
export interface GenerateAvatarRequest {
  prompt: string;
}

export interface GenerateAvatarResponse {
  imageData: string;
}

export interface EditAvatarRequest {
  imageData: string;
  instruction: string;
}

export interface EditAvatarResponse {
  imageData: string;
}

export interface ApiError {
  error: string;
  details?: string;
}

