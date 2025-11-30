/**
 * Link Payment to Drop API
 * Links pending payment transactions to newly created drops
 */

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { linkPendingPaymentToDrop } from '@/lib/drops/payment-linker';
import { createRequestLogger, logRequestStart, logRequestEnd, logRequestError } from '@/lib/server/structured-logger';
import { handleApiError, createErrorResponse } from '@/lib/server/api-validation';

export async function POST(request: NextRequest) {
  const requestId = logRequestStart(request);
  const logger = createRequestLogger(request);
  const startTime = Date.now();
  
  try {
    // Authenticate user
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return createErrorResponse('Unauthorized', 'Authentication required', 401);
    }

    const { dropId, supply, collectionId } = await request.json();

    if (!dropId || !supply) {
      return createErrorResponse('Bad Request', 'dropId and supply are required', 400);
    }

    // Link the payment
    const result = await linkPendingPaymentToDrop({
      dropId,
      userId: user.id,
      supply,
      collectionId,
    });

    if (!result.success) {
      return createErrorResponse(
        'Payment Linking Failed',
        result.error || 'Failed to link payment',
        500
      );
    }

    const duration = Date.now() - startTime;
    logRequestEnd(request, 200, duration);
    
    return NextResponse.json({
      success: true,
      transactionId: result.transactionId,
    });
  } catch (error) {
    const duration = Date.now() - startTime;
    logRequestError(request, error, 500, duration);
    return handleApiError(error);
  }
}

