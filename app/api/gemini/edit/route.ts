import { NextRequest, NextResponse } from 'next/server';
import { editAvatarImage } from '@/lib/gemini';
import type { EditAvatarRequest, EditAvatarResponse, ApiError } from '@/types';

export async function POST(request: NextRequest) {
  try {
    const body: EditAvatarRequest = await request.json();
    
    if (!body.imageData || typeof body.imageData !== 'string') {
      return NextResponse.json<ApiError>(
        { error: 'Invalid request', details: 'Image data is required' },
        { status: 400 }
      );
    }

    if (!body.instruction || typeof body.instruction !== 'string') {
      return NextResponse.json<ApiError>(
        { error: 'Invalid request', details: 'Instruction is required' },
        { status: 400 }
      );
    }

    const trimmedInstruction = body.instruction.trim();
    if (trimmedInstruction.length === 0) {
      return NextResponse.json<ApiError>(
        { error: 'Invalid request', details: 'Instruction cannot be empty' },
        { status: 400 }
      );
    }

    const imageData = await editAvatarImage(body.imageData, trimmedInstruction);
    
    return NextResponse.json<EditAvatarResponse>({ imageData });
  } catch (error) {
    console.error('Edit API error:', error);
    
    const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
    
    return NextResponse.json<ApiError>(
      { error: 'Edit failed', details: errorMessage },
      { status: 500 }
    );
  }
}

