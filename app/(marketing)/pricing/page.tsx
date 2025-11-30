'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { useAuth } from '@/components/providers/AuthProvider';
import { STRIPE_PLANS } from '@/lib/stripe/constants';

export default function PricingPage() {
  const { profile, subscription } = useAuth();
  const [isLoading, setIsLoading] = useState<string | null>(null);

  const handleUpgrade = async (planKey: 'pro' | 'studio') => {
    if (!profile) {
      window.location.href = '/signup?redirect=/pricing';
      return;
    }

    setIsLoading(planKey);
    try {
      const plan = STRIPE_PLANS[planKey];
      const response = await fetch('/api/stripe/create-checkout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ priceId: plan.priceId }),
      });
      
      if (!response.ok) {
        throw new Error('Failed to create checkout session');
      }
      
      const data = await response.json();
      if (data.url) {
        window.location.href = data.url;
      }
    } catch (error) {
      console.error('Failed to start checkout:', error);
    } finally {
      setIsLoading(null);
    }
  };

  const currentTier = subscription?.tier || 'free';

  const plans = [
    {
      key: 'free' as const,
      name: 'Free',
      price: 0,
      description: 'Perfect for getting started',
      features: [
        '20 generations/month',
        '5 private avatars',
        'Community gallery access',
        'Basic traits',
      ],
      cta: currentTier === 'free' ? 'Current Plan' : 'Downgrade',
      featured: false,
    },
    {
      key: 'pro' as const,
      name: 'Pro',
      price: 9,
      description: 'For serious creators',
      features: STRIPE_PLANS.pro.features,
      cta: currentTier === 'pro' ? 'Current Plan' : currentTier === 'studio' ? 'Downgrade' : 'Upgrade to Pro',
      featured: true,
    },
    {
      key: 'studio' as const,
      name: 'Studio',
      price: 29,
      description: 'For professionals',
      features: STRIPE_PLANS.studio.features,
      cta: currentTier === 'studio' ? 'Current Plan' : 'Upgrade to Studio',
      featured: false,
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-6 py-20">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center mb-16"
      >
        <h1 className="text-4xl md:text-5xl font-display font-bold mb-4">
          Simple, Transparent{' '}
          <span className="gradient-text">Pricing</span>
        </h1>
        <p className="text-xl text-slate-400">
          Choose the plan that fits your creative needs
        </p>
      </motion.div>

      {/* Plans grid */}
      <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
        {plans.map((plan, i) => (
          <motion.div
            key={plan.key}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className={`
              relative rounded-2xl p-8
              ${plan.featured 
                ? 'bg-gradient-to-b from-surface-100 to-surface-50 border-2 border-accent/30 shadow-glow' 
                : 'bg-surface-50 border border-white/[0.06]'
              }
            `}
          >
            {plan.featured && (
              <div className="absolute -top-4 left-1/2 -translate-x-1/2">
                <span className="px-4 py-1 bg-gradient-to-r from-accent to-accent-600 text-surface-DEFAULT text-sm font-semibold rounded-full">
                  Most Popular
                </span>
              </div>
            )}
            
            <div className="mb-6">
              <h3 className="text-xl font-semibold text-white mb-2">{plan.name}</h3>
              <p className="text-slate-400 text-sm">{plan.description}</p>
            </div>
            
            <div className="mb-6">
              <span className="text-5xl font-bold text-white">${plan.price}</span>
              {plan.price > 0 && <span className="text-slate-400">/mo</span>}
            </div>
            
            <ul className="space-y-3 mb-8">
              {plan.features.map((feature) => (
                <li key={feature} className="flex items-center gap-3 text-slate-300">
                  <svg className="w-5 h-5 text-accent flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                  {feature}
                </li>
              ))}
            </ul>
            
            {plan.key === 'free' ? (
              <Link
                href={profile ? '/dashboard' : '/signup'}
                className="block w-full py-3 text-center font-semibold rounded-xl bg-surface-100 text-white hover:bg-surface-200 border border-white/10 transition-all"
              >
                {plan.cta}
              </Link>
            ) : (
              <button
                onClick={() => handleUpgrade(plan.key)}
                disabled={currentTier === plan.key || isLoading !== null}
                className={`
                  w-full py-3 text-center font-semibold rounded-xl transition-all
                  ${plan.featured 
                    ? 'bg-gradient-to-r from-accent to-accent-600 text-surface-DEFAULT hover:from-accent-400 hover:to-accent-500 disabled:opacity-50' 
                    : 'bg-surface-100 text-white hover:bg-surface-200 border border-white/10 disabled:opacity-50'
                  }
                  disabled:cursor-not-allowed
                `}
              >
                {isLoading === plan.key ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Processing...
                  </span>
                ) : (
                  plan.cta
                )}
              </button>
            )}
          </motion.div>
        ))}
      </div>

      {/* FAQ */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="mt-24 max-w-3xl mx-auto"
      >
        <h2 className="text-2xl font-display font-bold text-center mb-12">
          Frequently Asked Questions
        </h2>

        <div className="space-y-4">
          {[
            {
              q: 'Can I cancel anytime?',
              a: 'Yes! You can cancel your subscription at any time. You\'ll continue to have access to Pro/Studio features until the end of your billing period.',
            },
            {
              q: 'What happens to my avatars if I downgrade?',
              a: 'All your avatars remain yours forever. However, private avatars beyond the free tier limit will become visible only to you until you upgrade again.',
            },
            {
              q: 'Do you offer refunds?',
              a: 'We offer a 7-day money-back guarantee on all paid plans. If you\'re not satisfied, contact us for a full refund.',
            },
            {
              q: 'What payment methods do you accept?',
              a: 'We accept all major credit cards (Visa, Mastercard, American Express) through our secure payment processor, Stripe.',
            },
          ].map((faq, i) => (
            <div key={i} className="p-6 bg-surface-50 border border-white/[0.06] rounded-xl">
              <h3 className="font-semibold text-white mb-2">{faq.q}</h3>
              <p className="text-slate-400 text-sm">{faq.a}</p>
            </div>
          ))}
        </div>
      </motion.div>
    </div>
  );
}

