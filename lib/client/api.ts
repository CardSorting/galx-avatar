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
    const response = await fetch(endpoint, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });

    const data = await response.json();

    if (!response.ok) {
      const errorData = data as ApiError;
      throw new Error(
        errorData.details || errorData.error || 'An unexpected error occurred'
      );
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

