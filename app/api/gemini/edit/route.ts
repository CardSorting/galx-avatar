import { NextRequest, NextResponse } from 'next/server';
import { editAvatarImage } from '@/lib/server/gemini';
import { validateBase64Image, validatePrompt, createErrorResponse, handleApiError } from '@/lib/server/api-validation';
import { createClient } from '@/lib/supabase/server';
import { validateCSRF } from '@/lib/server/csrf-validation';
import { applyRateLimit } from '@/lib/server/rate-limit';
import { validateRequestSize } from '@/lib/server/request-size-validation';
import type { EditAvatarRequest, EditAvatarResponse } from '@/types/api';

export async function POST(request: NextRequest) {
  try {
    // Request size validation (Cloud Run has 32MB limit, base64 images can be large)
    const sizeError = validateRequestSize(request);
    if (sizeError) {
      return sizeError;
    }

    // CSRF protection: validate origin
    const csrfError = validateCSRF(request);
    if (csrfError) {
      return csrfError;
    }

    // Authenticate user
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Rate limiting: 5 requests per minute per user
    const rateLimitError = await applyRateLimit(request, 'aiEndpoint', user.id);
    if (rateLimitError) {
      return rateLimitError;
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

