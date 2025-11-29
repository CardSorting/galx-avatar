/**
 * Drop Creation Fee Payment API
 * Handles payment intent creation for drop creation fees
 */

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import Stripe from 'stripe';
import { calculateDropCreationFee } from '@/lib/nft/fee-calculator';
import { validateCSRF } from '@/lib/server/csrf-validation';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2025-11-17.clover',
});

export async function POST(request: NextRequest) {
  try {
    // CSRF protection
    const csrfError = validateCSRF(request);
    if (csrfError) {
      return csrfError;
    }

    const { supply, subscriptionTier = 'free', currency = 'USD', collectionId } = await request.json();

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

    // Calculate creation fee
    const feeCalculation = calculateDropCreationFee(supply, userTier, { currency });

    // Get or create Stripe customer
    const { data: subscription } = await supabase
      .from('subscriptions')
      .select('stripe_customer_id')
      .eq('user_id', user.id)
      .single();

    let customerId = subscription?.stripe_customer_id;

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
        discount: feeCalculation.breakdown.tierDiscount.toString(),
        final_fee: feeCalculation.creationFee.toString(),
        ...(collectionId && { collection_id: collectionId }), // Optional: include collection ID for better matching
      },
      description: `Drop creation fee (${supply} NFTs)`,
    });

    return NextResponse.json({
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id,
      amount: feeCalculation.creationFee,
      currency: feeCalculation.currency,
      breakdown: feeCalculation.breakdown,
      subscriptionTier: userTier,
    });
  } catch (error) {
    console.error('Creation fee payment error:', error);
    return NextResponse.json(
      { error: 'Failed to create payment intent' },
      { status: 500 }
    );
  }
}

