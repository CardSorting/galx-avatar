import { NextRequest, NextResponse } from 'next/server';
import { generateAvatarImage } from '@/lib/server/gemini';
import { validatePrompt, createErrorResponse, handleApiError } from '@/lib/server/api-validation';
import { createClient } from '@/lib/supabase/server';
import type { GenerateAvatarRequest, GenerateAvatarResponse } from '@/types/api';

export async function POST(request: NextRequest) {
  try {
    // Authenticate user
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body: GenerateAvatarRequest = await request.json();
    
    // Validate prompt with length and content checks
    const validationError = validatePrompt(body.prompt, 'Prompt', 3, 2000);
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

