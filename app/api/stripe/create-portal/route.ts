import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { validateCSRF } from '@/lib/server/csrf-validation';
import { getStripeClient } from '@/lib/stripe/client';
import { createRequestLogger, logRequestStart, logRequestEnd, logRequestError } from '@/lib/server/structured-logger';
import { handleApiError, createErrorResponse } from '@/lib/server/api-validation';

export async function POST(request: NextRequest) {
  const requestId = logRequestStart(request);
  const logger = createRequestLogger(request);
  const startTime = Date.now();
  
  try {
    // CSRF protection: validate origin
    const csrfError = validateCSRF(request);
    if (csrfError) {
      return csrfError;
    }

    // Get current user
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get Stripe customer ID
    const { data: subscription } = await supabase
      .from('subscriptions')
      .select('stripe_customer_id')
      .eq('user_id', user.id)
      .single();

    if (!subscription?.stripe_customer_id) {
      return createErrorResponse('Not found', 'No subscription found', 404);
    }

    // Create portal session
    const stripe = getStripeClient();
    const session = await stripe.billingPortal.sessions.create({
      customer: subscription.stripe_customer_id,
      return_url: `${process.env.NEXT_PUBLIC_APP_URL}/settings`,
    });

    const duration = Date.now() - startTime;
    logRequestEnd(request, 200, duration);
    
    return NextResponse.json({ url: session.url });
  } catch (error) {
    const duration = Date.now() - startTime;
    logRequestError(request, error, 500, duration);
    return handleApiError(error);
  }
}

