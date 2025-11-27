'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';

// Animation variants
const fadeInUp = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
};

const staggerContainer = {
  animate: {
    transition: {
      staggerChildren: 0.1,
    },
  },
};

export default function LandingPage() {
  return (
    <>
      {/* Hero Section */}
      <section className="relative min-h-[90vh] flex items-center overflow-hidden">
        {/* Background effects */}
        <div className="absolute inset-0 bg-gradient-mesh opacity-50" />
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-accent/20 rounded-full blur-[120px] animate-pulse" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-magenta/20 rounded-full blur-[120px] animate-pulse delay-1000" />
        
        {/* Grid overlay */}
        <div 
          className="absolute inset-0 opacity-[0.02]"
          style={{
            backgroundImage: `linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px),
                              linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)`,
            backgroundSize: '80px 80px',
          }}
        />

        <div className="relative max-w-7xl mx-auto px-6 py-20">
          <motion.div
            variants={staggerContainer}
            initial="initial"
            animate="animate"
            className="max-w-4xl mx-auto text-center"
          >
            {/* Badge */}
            <motion.div variants={fadeInUp} className="mb-8">
              <span className="inline-flex items-center gap-2 px-4 py-2 bg-surface-100 border border-white/10 rounded-full text-sm">
                <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
                <span className="text-slate-400">Powered by</span>
                <span className="text-white font-medium">Gemini 2.5 Flash</span>
              </span>
            </motion.div>

            {/* Headline */}
            <motion.h1 
              variants={fadeInUp}
              className="text-5xl md:text-7xl font-display font-bold leading-tight mb-6"
            >
              Create{' '}
              <span className="gradient-text">Stunning</span>
              <br />
              AI Avatars
            </motion.h1>

            {/* Subheadline */}
            <motion.p 
              variants={fadeInUp}
              className="text-xl md:text-2xl text-slate-400 mb-10 max-w-2xl mx-auto"
            >
              Design unique digital characters in seconds. Join thousands of creators 
              in our community gallery.
            </motion.p>

            {/* CTAs */}
            <motion.div 
              variants={fadeInUp}
              className="flex flex-col sm:flex-row items-center justify-center gap-4"
            >
              <Link
                href="/signup"
                className="w-full sm:w-auto px-8 py-4 bg-gradient-to-r from-accent to-accent-600 text-surface-DEFAULT font-semibold rounded-xl hover:from-accent-400 hover:to-accent-500 hover:shadow-glow transition-all text-lg"
              >
                Start Creating — It's Free
              </Link>
              <Link
                href="/explore"
                className="w-full sm:w-auto px-8 py-4 bg-white/5 border border-white/10 text-white font-medium rounded-xl hover:bg-white/10 hover:border-white/20 transition-all text-lg"
              >
                Explore Gallery
              </Link>
            </motion.div>

            {/* Stats */}
            <motion.div 
              variants={fadeInUp}
              className="mt-16 flex flex-wrap items-center justify-center gap-8 md:gap-16"
            >
              {[
                { value: '50K+', label: 'Avatars Created' },
                { value: '12K+', label: 'Active Creators' },
                { value: '4.9', label: 'User Rating' },
              ].map((stat) => (
                <div key={stat.label} className="text-center">
                  <div className="text-3xl md:text-4xl font-bold gradient-text">{stat.value}</div>
                  <div className="text-sm text-slate-500 mt-1">{stat.label}</div>
                </div>
              ))}
            </motion.div>
          </motion.div>

          {/* Floating avatars showcase */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5, duration: 1 }}
            className="mt-20 relative"
          >
            <div className="flex items-center justify-center gap-4 flex-wrap">
              {[1, 2, 3, 4, 5, 6, 7].map((i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, scale: 0.8, y: 20 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  transition={{ delay: 0.5 + i * 0.1 }}
                  className={`
                    w-20 h-20 md:w-28 md:h-28 rounded-2xl overflow-hidden
                    bg-gradient-to-br from-surface-200 to-surface-300
                    border border-white/10 shadow-2xl
                    ${i === 4 ? 'md:w-36 md:h-36 ring-2 ring-accent/50' : ''}
                  `}
                  style={{
                    transform: `translateY(${Math.sin(i) * 10}px)`,
                  }}
                >
                  <div className="w-full h-full bg-gradient-to-br from-accent/20 to-magenta/20 animate-pulse" />
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-32 relative">
        <div className="max-w-7xl mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl md:text-5xl font-display font-bold mb-4">
              Everything You Need to{' '}
              <span className="gradient-text">Create</span>
            </h2>
            <p className="text-xl text-slate-400 max-w-2xl mx-auto">
              Powerful AI tools wrapped in a beautiful, intuitive interface.
            </p>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                icon: '✨',
                title: 'AI Generation',
                description: 'Describe your vision and watch it come to life with state-of-the-art AI.',
                gradient: 'from-cyan-500/20 to-blue-500/20',
              },
              {
                icon: '🎨',
                title: 'Trait Editor',
                description: 'Apply instant transformations with our curated trait library.',
                gradient: 'from-purple-500/20 to-pink-500/20',
              },
              {
                icon: '🌍',
                title: 'Community Gallery',
                description: 'Share your creations and discover inspiration from other artists.',
                gradient: 'from-amber-500/20 to-orange-500/20',
              },
              {
                icon: '📦',
                title: 'Collections',
                description: 'Organize your avatars into themed collections to share or sell.',
                gradient: 'from-emerald-500/20 to-teal-500/20',
              },
              {
                icon: '⚡',
                title: 'Instant Edits',
                description: 'Modify any avatar with natural language instructions.',
                gradient: 'from-rose-500/20 to-red-500/20',
              },
              {
                icon: '🔒',
                title: 'Private Vault',
                description: 'Keep your work private until you\'re ready to share.',
                gradient: 'from-indigo-500/20 to-violet-500/20',
              },
            ].map((feature, i) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="group relative bg-surface-50 border border-white/[0.06] rounded-2xl p-8 hover:border-white/[0.12] transition-all duration-300"
              >
                <div className={`absolute inset-0 bg-gradient-to-br ${feature.gradient} opacity-0 group-hover:opacity-100 transition-opacity rounded-2xl`} />
                <div className="relative">
                  <div className="w-14 h-14 rounded-xl bg-surface-100 flex items-center justify-center text-2xl mb-6 group-hover:scale-110 transition-transform">
                    {feature.icon}
                  </div>
                  <h3 className="text-xl font-semibold text-white mb-3">{feature.title}</h3>
                  <p className="text-slate-400">{feature.description}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-32 bg-surface-50 relative overflow-hidden">
        <div className="absolute inset-0 bg-glow-cyan opacity-30" />
        
        <div className="max-w-7xl mx-auto px-6 relative">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl md:text-5xl font-display font-bold mb-4">
              Three Steps to{' '}
              <span className="gradient-text">Your Avatar</span>
            </h2>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              { step: '01', title: 'Describe', description: 'Write a prompt describing your ideal avatar character.' },
              { step: '02', title: 'Generate', description: 'Our AI creates a unique avatar based on your description.' },
              { step: '03', title: 'Customize', description: 'Apply traits, edit with natural language, and share.' },
            ].map((item, i) => (
              <motion.div
                key={item.step}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.15 }}
                className="relative"
              >
                <div className="text-8xl font-display font-bold text-white/[0.03] absolute -top-8 left-0">
                  {item.step}
                </div>
                <div className="relative pt-8">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-r from-accent to-magenta flex items-center justify-center text-surface-DEFAULT font-bold mb-6">
                    {item.step}
                  </div>
                  <h3 className="text-2xl font-semibold text-white mb-3">{item.title}</h3>
                  <p className="text-slate-400 text-lg">{item.description}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Preview */}
      <section className="py-32">
        <div className="max-w-7xl mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl md:text-5xl font-display font-bold mb-4">
              Simple, Transparent{' '}
              <span className="gradient-text">Pricing</span>
            </h2>
            <p className="text-xl text-slate-400">
              Start free. Upgrade when you need more.
            </p>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            {[
              {
                name: 'Free',
                price: '$0',
                description: 'Perfect for getting started',
                features: ['20 generations/month', '5 private avatars', 'Community gallery access', 'Basic traits'],
                cta: 'Get Started',
                featured: false,
              },
              {
                name: 'Pro',
                price: '$9',
                period: '/mo',
                description: 'For serious creators',
                features: ['200 generations/month', 'Unlimited private avatars', 'HD exports', 'Priority queue', 'All traits unlocked'],
                cta: 'Start Pro Trial',
                featured: true,
              },
              {
                name: 'Studio',
                price: '$29',
                period: '/mo',
                description: 'For professionals',
                features: ['Unlimited generations', 'API access', 'Commercial license', 'Team collaboration', 'Priority support'],
                cta: 'Contact Sales',
                featured: false,
              },
            ].map((plan, i) => (
              <motion.div
                key={plan.name}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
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
                  <span className="text-5xl font-bold text-white">{plan.price}</span>
                  {plan.period && <span className="text-slate-400">{plan.period}</span>}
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
                
                <Link
                  href={plan.featured ? '/signup' : '/pricing'}
                  className={`
                    block w-full py-3 text-center font-semibold rounded-xl transition-all
                    ${plan.featured 
                      ? 'bg-gradient-to-r from-accent to-accent-600 text-surface-DEFAULT hover:from-accent-400 hover:to-accent-500' 
                      : 'bg-surface-100 text-white hover:bg-surface-200 border border-white/10'
                    }
                  `}
                >
                  {plan.cta}
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-32 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-surface to-surface-50" />
        <div className="absolute inset-0 bg-glow-magenta opacity-20" />
        
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="max-w-4xl mx-auto px-6 text-center relative"
        >
          <h2 className="text-4xl md:text-6xl font-display font-bold mb-6">
            Ready to Create Your{' '}
            <span className="gradient-text">First Avatar?</span>
          </h2>
          <p className="text-xl text-slate-400 mb-10">
            Join our community of creators and start generating unique avatars today.
          </p>
          <Link
            href="/signup"
            className="inline-flex items-center gap-3 px-10 py-5 bg-gradient-to-r from-accent via-accent-500 to-magenta text-white font-bold rounded-xl hover:shadow-glow transition-all text-lg animate-gradient-x bg-[length:200%_100%]"
          >
            Get Started for Free
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
            </svg>
          </Link>
        </motion.div>
      </section>
    </>
  );
}

