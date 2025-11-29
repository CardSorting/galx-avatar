import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';
import { createAdminClient } from '@/lib/supabase/server';
import { recordCreationFeePayment } from '@/lib/drops/fee-service';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2025-11-17.clover',
});

const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET!;

export async function POST(request: NextRequest) {
  const body = await request.text();
  const signature = request.headers.get('stripe-signature')!;

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
  } catch (error) {
    console.error('Webhook signature verification failed:', error);
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
  }

  const supabase = await createAdminClient();

  try {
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
              console.error('Failed to create pending payment transaction:', txError);
              // Don't fail the webhook - payment succeeded, just logging failed
            } else {
              console.log(`Created pending payment transaction for user ${userId}, supply ${paymentIntent.metadata.supply}`);
            }
          }
        }
        break;
      }
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error('Webhook handler error:', error);
    return NextResponse.json({ error: 'Webhook handler failed' }, { status: 500 });
  }
}

