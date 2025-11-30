/**
 * Drop Creation Fee Payment API
 * Handles payment intent creation for drop creation fees
 */

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { calculateDropCreationFee } from '@/lib/nft/fee-calculator';
import { applyPromotion } from '@/lib/drops/promotion-service';
import { validateCSRF } from '@/lib/server/csrf-validation';
import { getStripeClient } from '@/lib/stripe/client';
import { validateRequestSize } from '@/lib/server/request-size-validation';
import { createRequestLogger, logRequestStart, logRequestEnd, logRequestError } from '@/lib/server/structured-logger';
import { handleApiError, createErrorResponse } from '@/lib/server/api-validation';

export async function POST(request: NextRequest) {
  const requestId = logRequestStart(request);
  const logger = createRequestLogger(request);
  const startTime = Date.now();
  
  try {
    // Request size validation
    const sizeError = validateRequestSize(request);
    if (sizeError) {
      return sizeError;
    }

    // CSRF protection
    const csrfError = validateCSRF(request);
    if (csrfError) {
      return csrfError;
    }

    const { supply, subscriptionTier = 'free', currency = 'USD', collectionId, promotionCode, dropId } = await request.json();

    if (!supply || supply < 1) {
      return NextResponse.json(
        { error: 'Valid supply is required (minimum 1)' },
        { status: 400 }
      );
    }

    // Get current user
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get user profile for subscription tier
    const { data: profile } = await supabase
      .from('profiles')
      .select('tier')
      .eq('id', user.id)
      .single();

    const userTier = (profile?.tier as 'free' | 'pro' | 'studio') || subscriptionTier;

    // Calculate base creation fee
    let feeCalculation = calculateDropCreationFee(supply, userTier, { currency });
    let promotionApplied = null;

    // Apply promotion code if provided
    if (promotionCode) {
      const promotionResult = await applyPromotion(
        promotionCode,
        feeCalculation.creationFee,
        userTier,
        user.id
      );

      if (promotionResult.success && promotionResult.promotion) {
        // Update fee calculation with promotion discount
        feeCalculation = {
          ...feeCalculation,
          creationFee: promotionResult.finalAmount,
          breakdown: {
            ...feeCalculation.breakdown,
            promotionDiscount: promotionResult.discountAmount,
            finalFee: promotionResult.finalAmount,
          },
          promotionApplied: {
            code: promotionResult.promotion.code,
            discountAmount: promotionResult.discountAmount,
            discountType: promotionResult.promotion.discount_type,
          },
        };
        promotionApplied = promotionResult.promotion;
      }
    }

    // Get or create Stripe customer
    const { data: subscription } = await supabase
      .from('subscriptions')
      .select('stripe_customer_id')
      .eq('user_id', user.id)
      .single();

    let customerId = subscription?.stripe_customer_id;

    // Get Stripe client (needed for customer creation and payment intent)
    const stripe = getStripeClient();

    if (!customerId) {
      // Create new Stripe customer
      const customer = await stripe.customers.create({
        email: user.email,
        metadata: {
          supabase_user_id: user.id,
        },
      });
      customerId = customer.id;

      // Update or create subscription record with customer ID
      await supabase
        .from('subscriptions')
        .upsert({
          user_id: user.id,
          stripe_customer_id: customerId,
          status: 'active',
        }, {
          onConflict: 'user_id',
        });
    }

    // Create payment intent for creation fee
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(feeCalculation.creationFee * 100), // Convert to cents
      currency: feeCalculation.currency.toLowerCase(),
      customer: customerId,
      metadata: {
        supabase_user_id: user.id,
        fee_type: 'drop_creation_fee',
        supply: supply.toString(),
        subscription_tier: userTier,
        base_fee: feeCalculation.breakdown.baseFee.toString(),
        tier_discount: feeCalculation.breakdown.tierDiscount.toString(),
        promotion_discount: feeCalculation.breakdown.promotionDiscount?.toString() || '0',
        final_fee: feeCalculation.creationFee.toString(),
        ...(collectionId && { collection_id: collectionId }),
        ...(dropId && { drop_id: dropId }), // If drop already exists, include for direct linking
        ...(promotionApplied && {
          promotion_code: promotionApplied.code,
          promotion_id: promotionApplied.id,
        }),
      },
      description: `Drop creation fee (${supply} NFTs)`,
    });

    const duration = Date.now() - startTime;
    logRequestEnd(request, 200, duration);
    
    return NextResponse.json({
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id,
      amount: feeCalculation.creationFee,
      currency: feeCalculation.currency,
      breakdown: feeCalculation.breakdown,
      subscriptionTier: userTier,
    });
  } catch (error) {
    const duration = Date.now() - startTime;
    logRequestError(request, error, 500, duration);
    return handleApiError(error);
  }
}

