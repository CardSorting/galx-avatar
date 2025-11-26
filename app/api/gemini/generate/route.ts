import { NextRequest, NextResponse } from 'next/server';
import { generateAvatarImage } from '@/lib/gemini';
import type { GenerateAvatarRequest, GenerateAvatarResponse, ApiError } from '@/types';

export async function POST(request: NextRequest) {
  try {
    const body: GenerateAvatarRequest = await request.json();
    
    if (!body.prompt || typeof body.prompt !== 'string') {
      return NextResponse.json<ApiError>(
        { error: 'Invalid request', details: 'Prompt is required and must be a string' },
        { status: 400 }
      );
    }

    const trimmedPrompt = body.prompt.trim();
    if (trimmedPrompt.length === 0) {
      return NextResponse.json<ApiError>(
        { error: 'Invalid request', details: 'Prompt cannot be empty' },
        { status: 400 }
      );
    }

    const imageData = await generateAvatarImage(trimmedPrompt);
    
    return NextResponse.json<GenerateAvatarResponse>({ imageData });
  } catch (error) {
    console.error('Generate API error:', error);
    
    const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
    
    return NextResponse.json<ApiError>(
      { error: 'Generation failed', details: errorMessage },
      { status: 500 }
    );
  }
}

