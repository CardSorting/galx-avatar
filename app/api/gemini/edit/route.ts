import { NextRequest, NextResponse } from 'next/server';
import { editAvatarImage } from '@/lib/server/gemini';
import { validateRequiredString, createErrorResponse, handleApiError } from '@/lib/server/api-validation';
import type { EditAvatarRequest, EditAvatarResponse } from '@/types/api';

export async function POST(request: NextRequest) {
  try {
    const body: EditAvatarRequest = await request.json();
    
    const imageDataError = validateRequiredString(body.imageData, 'Image data');
    if (imageDataError) {
      return createErrorResponse('Invalid request', imageDataError, 400);
    }

    const instructionError = validateRequiredString(body.instruction, 'Instruction');
    if (instructionError) {
      return createErrorResponse('Invalid request', instructionError, 400);
    }

    const trimmedInstruction = body.instruction!.trim();
    const imageData = await editAvatarImage(body.imageData!, trimmedInstruction);
    
    return NextResponse.json<EditAvatarResponse>({ imageData });
  } catch (error) {
    return handleApiError(error);
  }
}

