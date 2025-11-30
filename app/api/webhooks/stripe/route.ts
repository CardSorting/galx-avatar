import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/server';
import { recordCreationFeePayment } from '@/lib/drops/fee-service';
import { getStripeClient } from '@/lib/stripe/client';
import { getLogger } from '@/lib/server/structured-logger';
import type Stripe from 'stripe';

const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET!;

export async function POST(request: NextRequest) {
  const logger = getLogger();
  const startTime = Date.now();
  
  // Declare variables outside try block for catch block access
  let event: Stripe.Event | undefined;
  let processingStartTime: number = 0;
  let eventRecord: { id: string } | null = null;
  let supabase: Awaited<ReturnType<typeof createAdminClient>> | null = null;
  
  try {
    const body = await request.text();
    const signature = request.headers.get('stripe-signature')!;

    if (!signature) {
      logger.warn('Stripe webhook: Missing signature header');
      return NextResponse.json({ error: 'Missing signature' }, { status: 400 });
    }

    const stripe = getStripeClient();

    try {
      event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
      logger.info('Stripe webhook received', {
        eventType: event.type,
        eventId: event.id,
      });
    } catch (error) {
      logger.error('Webhook signature verification failed', error);
      return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
    }

    supabase = await createAdminClient();

    // Idempotency check: Verify event hasn't been processed
    // Note: webhook_events table not in TypeScript types yet, using type assertion
    const { data: existingEvent } = await (supabase
      .from('webhook_events' as any)
      .select('id, status, processed_at')
      .eq('stripe_event_id', event.id)
      .single()) as { data: { id: string; status: string; processed_at: string } | null; error: any };

    if (existingEvent) {
      logger.info('Webhook event already processed (idempotency)', {
        eventId: event.id,
        eventType: event.type,
        previousStatus: existingEvent.status,
        processedAt: existingEvent.processed_at,
      });
      
      // Return 200 immediately to acknowledge receipt (Stripe requirement)
      return NextResponse.json({ 
        received: true, 
        duplicate: true,
        message: 'Event already processed',
      });
    }

    // Record event processing start
    processingStartTime = Date.now();
    
    const { data: insertedEvent, error: insertError } = await (supabase!
      .from('webhook_events' as any)
      .insert({
        stripe_event_id: event.id,
        event_type: event.type,
        status: 'processed',
        metadata: {
          livemode: event.livemode,
          api_version: event.api_version,
        },
      })
      .select('id')
      .single()) as { data: { id: string } | null; error: any };

    if (insertError) {
      // If insert fails (e.g., race condition), check again
      const { data: raceCheck } = await (supabase!
        .from('webhook_events' as any)
        .select('id, status')
        .eq('stripe_event_id', event.id)
        .single()) as { data: { id: string; status: string } | null; error: any };

      if (raceCheck) {
        logger.info('Webhook event processed by concurrent request (race condition)', {
          eventId: event.id,
        });
        return NextResponse.json({ received: true, duplicate: true });
      }

      // If still no record, log error but continue processing
      logger.error('Failed to record webhook event', insertError, {
        eventId: event.id,
      });
    } else {
      eventRecord = insertedEvent;
    }

    // Process the webhook event
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session;
        const userId = session.metadata?.user_id;
        const subscriptionId = session.subscription as string;

        if (userId && subscriptionId) {
          // Get subscription details
          const subscription = await stripe.subscriptions.retrieve(subscriptionId);
          const subscriptionItem = subscription.items.data[0];
          const priceId = subscriptionItem?.price.id;
          
          // Determine tier based on price ID
          let tier: 'pro' | 'studio' = 'pro';
          if (priceId === process.env.STRIPE_STUDIO_PRICE_ID) {
            tier = 'studio';
          }

          // Get billing period from the subscription item
          const currentPeriodStart = subscriptionItem?.current_period_start;
          const currentPeriodEnd = subscriptionItem?.current_period_end;

          // Update subscription in database
          await supabase
            .from('subscriptions')
            .update({
              tier,
              status: 'active',
              stripe_subscription_id: subscriptionId,
              current_period_start: currentPeriodStart ? new Date(currentPeriodStart * 1000).toISOString() : null,
              current_period_end: currentPeriodEnd ? new Date(currentPeriodEnd * 1000).toISOString() : null,
              updated_at: new Date().toISOString(),
            })
            .eq('user_id', userId);

          // Update profile
          await supabase
            .from('profiles')
            .update({ is_premium: true, tier })
            .eq('id', userId);
        }
        break;
      }

      case 'customer.subscription.updated': {
        const subscription = event.data.object as Stripe.Subscription;
        const customerId = subscription.customer as string;
        
        // Find user by customer ID
        const { data: sub } = await supabase
          .from('subscriptions')
          .select('user_id')
          .eq('stripe_customer_id', customerId)
          .single();

        if (sub) {
          const subscriptionItem = subscription.items.data[0];
          const priceId = subscriptionItem?.price.id;
          let tier: 'free' | 'pro' | 'studio' = 'pro';
          if (priceId === process.env.STRIPE_STUDIO_PRICE_ID) {
            tier = 'studio';
          }

          // Get billing period from the subscription item
          const currentPeriodStart = subscriptionItem?.current_period_start;
          const currentPeriodEnd = subscriptionItem?.current_period_end;

          await supabase
            .from('subscriptions')
            .update({
              tier,
              status: subscription.status === 'active' ? 'active' : 
                      subscription.status === 'past_due' ? 'past_due' : 
                      subscription.status === 'canceled' ? 'canceled' : 'active',
              current_period_start: currentPeriodStart ? new Date(currentPeriodStart * 1000).toISOString() : null,
              current_period_end: currentPeriodEnd ? new Date(currentPeriodEnd * 1000).toISOString() : null,
              cancel_at_period_end: subscription.cancel_at_period_end,
              updated_at: new Date().toISOString(),
            })
            .eq('user_id', sub.user_id);
        }
        break;
      }

      case 'customer.subscription.deleted': {
        const subscription = event.data.object as Stripe.Subscription;
        const customerId = subscription.customer as string;

        const { data: sub } = await supabase
          .from('subscriptions')
          .select('user_id')
          .eq('stripe_customer_id', customerId)
          .single();

        if (sub) {
          // Downgrade to free
          await supabase
            .from('subscriptions')
            .update({
              tier: 'free',
              status: 'canceled',
              updated_at: new Date().toISOString(),
            })
            .eq('user_id', sub.user_id);

          await supabase
            .from('profiles')
            .update({ is_premium: false, tier: 'free' })
            .eq('id', sub.user_id);
        }
        break;
      }

      case 'invoice.payment_failed': {
        const invoice = event.data.object as Stripe.Invoice;
        const customerId = invoice.customer as string;

        const { data: sub } = await supabase
          .from('subscriptions')
          .select('user_id')
          .eq('stripe_customer_id', customerId)
          .single();

        if (sub) {
          await supabase
            .from('subscriptions')
            .update({
              status: 'past_due',
              updated_at: new Date().toISOString(),
            })
            .eq('user_id', sub.user_id);
        }
        break;
      }

      case 'payment_intent.succeeded': {
        const paymentIntent = event.data.object as Stripe.PaymentIntent;
        
        // Check if this is a drop creation fee payment
        if (paymentIntent.metadata?.fee_type === 'drop_creation_fee') {
          const userId = paymentIntent.metadata.supabase_user_id;
          
          // Handle two scenarios:
          // 1. Drop already exists (drop_id in metadata) - record payment directly
          // 2. Drop doesn't exist yet - create pending payment record that will be linked later
          
          if (paymentIntent.metadata?.drop_id) {
            // Scenario 1: Drop already exists, record payment directly
            await recordCreationFeePayment({
              dropId: paymentIntent.metadata.drop_id,
              amount: paymentIntent.amount / 100, // Convert from cents
              currency: paymentIntent.currency.toUpperCase(),
              paymentMethod: 'stripe',
              transactionId: paymentIntent.id,
              metadata: {
                paymentIntentId: paymentIntent.id,
                customerId: paymentIntent.customer,
                subscriptionTier: paymentIntent.metadata.subscription_tier,
                supply: paymentIntent.metadata.supply,
              },
            });
          } else {
            // Scenario 2: Drop doesn't exist yet - create pending payment transaction
            // This will be linked to the drop when it's created
            // We store it with user_id, supply, collection_id, and payment_intent_id for matching
            const { error: txError } = await (supabase
              .from('drop_transactions' as any)
              .insert({
                drop_id: null, // Will be linked when drop is created (nullable for pending payments)
                transaction_type: 'creation_fee',
                amount: paymentIntent.amount / 100,
                currency: paymentIntent.currency.toUpperCase(),
                payment_method: 'stripe',
                transaction_id: paymentIntent.id,
                status: 'completed',
                metadata: {
                  paymentIntentId: paymentIntent.id,
                  customerId: paymentIntent.customer,
                  supabase_user_id: userId,
                  subscription_tier: paymentIntent.metadata.subscription_tier,
                  supply: paymentIntent.metadata.supply,
                  collection_id: paymentIntent.metadata.collection_id,
                  base_fee: paymentIntent.metadata.base_fee,
                  discount: paymentIntent.metadata.discount,
                  final_fee: paymentIntent.metadata.final_fee,
                  pending_linking: true, // Flag to indicate this needs to be linked to a drop
                  created_via_webhook: true,
                },
              }) as unknown as Promise<{ error: any }>);

            if (txError) {
              logger.error('Failed to create pending payment transaction', txError, {
                userId,
                paymentIntentId: paymentIntent.id,
                supply: paymentIntent.metadata.supply,
              });
              // Don't fail the webhook - payment succeeded, just logging failed
            } else {
              logger.info('Created pending payment transaction', {
                userId,
                paymentIntentId: paymentIntent.id,
                supply: paymentIntent.metadata.supply,
              });
            }
          }
        }
        break;
      }
    }

    const duration = Date.now() - startTime;
    const processingDuration = Date.now() - processingStartTime;

    // Update event record with processing duration
    if (eventRecord?.id && supabase) {
      await (supabase
        .from('webhook_events' as any)
        .update({
          processing_duration_ms: processingDuration,
          status: 'processed',
        })
        .eq('id', eventRecord.id)) as any;
    }

    logger.info('Stripe webhook processed successfully', {
      eventType: event.type,
      eventId: event.id,
      duration,
      processingDuration,
    });

    return NextResponse.json({ received: true });
  } catch (error) {
    const duration = Date.now() - startTime;
    const processingDuration = Date.now() - processingStartTime;

    // Update event record with error
    if (eventRecord?.id && supabase) {
      await (supabase
        .from('webhook_events' as any)
        .update({
          processing_duration_ms: processingDuration,
          status: 'failed',
          error_message: error instanceof Error ? error.message : String(error),
        })
        .eq('id', eventRecord.id)) as any;
    }

    logger.error('Webhook handler error', error, { 
      eventId: event?.id || 'unknown',
      eventType: event?.type || 'unknown',
      duration,
      processingDuration,
    });
    return NextResponse.json(
      {
        error: 'Stripe webhook processing failed',
        eventId: event?.id ?? null,
        eventType: event?.type ?? null,
      },
      { status: 500 }
    );
  }
}
