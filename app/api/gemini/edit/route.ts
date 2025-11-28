import { NextRequest, NextResponse } from 'next/server';
import { editAvatarImage } from '@/lib/server/gemini';
import { validateBase64Image, validatePrompt, createErrorResponse, handleApiError } from '@/lib/server/api-validation';
import { createClient } from '@/lib/supabase/server';
import type { EditAvatarRequest, EditAvatarResponse } from '@/types/api';

export async function POST(request: NextRequest) {
  try {
    // Authenticate user
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body: EditAvatarRequest = await request.json();
    
    // Validate base64 image data (format, type, size)
    const imageDataError = validateBase64Image(body.imageData, 'Image data');
    if (imageDataError) {
      return createErrorResponse('Invalid request', imageDataError, 400);
    }

    // Validate instruction with length and content checks
    const instructionError = validatePrompt(body.instruction, 'Instruction', 3, 2000);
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

