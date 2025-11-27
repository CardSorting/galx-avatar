import { NextRequest, NextResponse } from 'next/server';
import { generateAvatarImage } from '@/lib/server/gemini';
import { validateRequiredString, createErrorResponse, handleApiError } from '@/lib/server/api-validation';
import type { GenerateAvatarRequest, GenerateAvatarResponse } from '@/types/api';

export async function POST(request: NextRequest) {
  try {
    const body: GenerateAvatarRequest = await request.json();
    
    const validationError = validateRequiredString(body.prompt, 'Prompt');
    if (validationError) {
      return createErrorResponse('Invalid request', validationError, 400);
    }

    const trimmedPrompt = body.prompt!.trim();
    const imageData = await generateAvatarImage(trimmedPrompt);
    
    return NextResponse.json<GenerateAvatarResponse>({ imageData });
  } catch (error) {
    return handleApiError(error);
  }
}

