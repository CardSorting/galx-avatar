import type { ApiError, GenerateAvatarResponse, EditAvatarResponse } from '@/types';

/**
 * Standardized API client for Gemini endpoints with consistent error handling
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
   */
  async generateAvatar(prompt: string): Promise<GenerateAvatarResponse> {
    return this.request<GenerateAvatarResponse>('/api/gemini/generate', {
      method: 'POST',
      body: JSON.stringify({ prompt: prompt.trim() }),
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

