'use client';

import type { ApiError, GenerateAvatarResponse, EditAvatarResponse } from '@/types/api';
import { AVATAR_STYLE_SUFFIX } from '@/lib/constants/gemini';

/**
 * Client-side API client for Gemini endpoints
 * Standardized error handling for client-side API calls
 */
class ApiClient {
  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    let response: Response;
    
    try {
      response = await fetch(endpoint, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          ...options.headers,
        },
      });
    } catch (error) {
      // Network errors (connection refused, timeout, etc.)
      if (error instanceof TypeError && error.message.includes('fetch')) {
        throw new Error('Network error. Please check your internet connection and try again.');
      }
      throw new Error('Failed to connect to the server. Please try again.');
    }

    let data: any;
    try {
      data = await response.json();
    } catch (error) {
      // JSON parsing error - server returned non-JSON response
      const statusText = response.statusText || 'Unknown error';
      throw new Error(`Server error (${response.status}): ${statusText}. Please try again.`);
    }

    if (!response.ok) {
      const errorData = data as ApiError;
      const errorMessage = errorData.details || errorData.error || 'An unexpected error occurred';
      throw new Error(errorMessage);
    }

    return data as T;
  }

  /**
   * Generate a new avatar from a text prompt
   * Automatically appends avatar style suffix to ensure consistent formatting
   */
  async generateAvatar(prompt: string): Promise<GenerateAvatarResponse> {
    // Append style suffix to ensure consistent avatar formatting
    const enhancedPrompt = `${prompt.trim()}${AVATAR_STYLE_SUFFIX}`;
    
    return this.request<GenerateAvatarResponse>('/api/gemini/generate', {
      method: 'POST',
      body: JSON.stringify({ prompt: enhancedPrompt }),
    });
  }

  /**
   * Edit an existing avatar with an instruction
   */
  async editAvatar(
    imageData: string,
    instruction: string
  ): Promise<EditAvatarResponse> {
    return this.request<EditAvatarResponse>('/api/gemini/edit', {
      method: 'POST',
      body: JSON.stringify({
        imageData,
        instruction: instruction.trim(),
      }),
    });
  }
}

export const apiClient = new ApiClient();

