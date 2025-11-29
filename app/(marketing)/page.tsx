import Link from 'next/link';

export default function LandingPage() {
  return (
    <>
      {/* HERO SECTION */}
      <section className="min-h-screen flex items-center bg-surface">
        <div className="max-w-7xl mx-auto px-6 py-20 w-full">
          <div className="max-w-4xl mx-auto text-center">
            {/* Badge */}
            <div className="mb-8">
              <div className="inline-flex items-center gap-3 px-5 py-2.5 bg-surface-50 border border-gold/30 rounded-full">
                <span className="w-2.5 h-2.5 rounded-full bg-gold" />
                <span className="text-slate-400 text-sm">Powered by</span>
                <span className="text-white font-semibold text-sm">Google Gemini 2.5 Flash</span>
              </div>
            </div>

            {/* Headline */}
            <h1 className="text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-display font-black leading-tight mb-8">
              <span className="block text-white">Dream It.</span>
              <span className="block mt-2 text-gold">Create It.</span>
              <span className="block mt-2 text-white">Own It.</span>
            </h1>

            {/* Subheadline */}
            <p className="text-lg sm:text-xl text-slate-400 mb-12 max-w-2xl mx-auto">
              Transform your imagination into stunning AI avatars with the power of Gemini. 
              Join the hive of creators crafting the future of digital identity.
            </p>

            {/* CTAs */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16">
              <Link
                href="/signup"
                className="px-10 py-5 bg-gold text-black rounded-xl font-bold text-lg hover:bg-gold/90 transition-colors"
              >
                Start Creating Free
              </Link>
              
              <Link
                href="/explore"
                className="px-10 py-5 bg-surface-50 border border-white/20 text-white font-semibold rounded-xl hover:border-gold/40 transition-colors text-lg"
              >
                Explore Gallery
              </Link>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-8 max-w-2xl mx-auto">
              <div className="text-center">
                <div className="text-4xl md:text-5xl font-display font-black text-gold mb-2">
                  50,000+
                </div>
                <div className="text-sm text-slate-500">Avatars Created</div>
              </div>
              <div className="text-center">
                <div className="text-4xl md:text-5xl font-display font-black text-gold mb-2">
                  12,000+
                </div>
                <div className="text-sm text-slate-500">Active Creators</div>
              </div>
              <div className="text-center">
                <div className="text-4xl md:text-5xl font-display font-black text-gold mb-2">
                  4.9
                </div>
                <div className="text-sm text-slate-500">User Rating</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PROMPT DEMO SECTION */}
      <section className="py-24 bg-surface">
        <div className="max-w-4xl mx-auto px-6">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl lg:text-5xl font-display font-black mb-4">
              Describe Your Vision
            </h2>
            <p className="text-lg text-slate-400 max-w-xl mx-auto">
              Just type what you imagine. Our AI understands context, style, and emotion 
              to create exactly what you're dreaming of.
            </p>
          </div>

          <div className="bg-surface-50 border border-white/10 rounded-2xl p-8">
            <div className="mb-6">
              <div className="text-xs text-slate-500 mb-3 uppercase">Your Vision</div>
              <p className="text-lg text-white leading-relaxed">
                A mystical forest guardian with glowing amber eyes and ancient runes carved into bark-like skin...
              </p>
            </div>
            
            <div className="flex items-center justify-between pt-6 border-t border-white/10">
              <div className="text-sm text-slate-400">Gemini 2.5 Flash</div>
              <button className="px-6 py-3 bg-gold text-black font-bold rounded-lg hover:bg-gold/90 transition-colors">
                Generate
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* FEATURES SECTION */}
      <section className="py-24 bg-surface">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl lg:text-5xl font-display font-black mb-4">
              Everything You Need to Create
            </h2>
            <p className="text-lg text-slate-400 max-w-xl mx-auto">
              Professional-grade tools wrapped in an interface anyone can master.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              {
                icon: '🐝',
                title: 'AI Generation',
                description: 'State-of-the-art Gemini AI transforms your words into stunning visual art with unprecedented quality and creativity.',
              },
              {
                icon: '🎨',
                title: 'Style Transfer',
                description: 'Apply artistic styles from cyberpunk to watercolor, anime to photorealistic. Mix and match to create something truly unique.',
              },
              {
                icon: '⚡',
                title: 'Instant Refinement',
                description: 'Not quite right? Just tell the AI what to change. Natural language editing makes iteration effortless and intuitive.',
              },
              {
                icon: '🌍',
                title: 'Community Gallery',
                description: 'Share your creations, discover inspiration, and remix public avatars into your own masterpieces.',
              },
              {
                icon: '📦',
                title: 'Smart Collections',
                description: 'Organize avatars into themed sets. Perfect for character series, brand assets, or personal galleries.',
              },
              {
                icon: '🔒',
                title: 'Private Vault',
                description: 'Your creations stay yours. Keep work private, choose what to share, maintain full ownership of everything you create.',
              },
            ].map((feature) => (
              <div
                key={feature.title}
                className="bg-surface-50 border border-white/10 rounded-xl p-6"
              >
                <div className="text-3xl mb-4">{feature.icon}</div>
                <h3 className="text-xl font-bold text-white mb-3">{feature.title}</h3>
                <p className="text-slate-400 leading-relaxed">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS SECTION */}
      <section className="py-24 bg-surface-50">
        <div className="max-w-5xl mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl lg:text-5xl font-display font-black mb-4">
              Three Steps to Magic
            </h2>
          </div>

          <div className="grid md:grid-cols-3 gap-12">
            {[
              { step: '01', title: 'Describe', description: 'Paint a picture with words. Be as detailed or abstract as you like.', icon: '💭' },
              { step: '02', title: 'Generate', description: 'Watch AI transform your description into a unique avatar in seconds.', icon: '⚡' },
              { step: '03', title: 'Perfect', description: 'Refine with edits, apply styles, then share or save to your vault.', icon: '✨' },
            ].map((item) => (
              <div key={item.step} className="text-center">
                <div className="w-20 h-20 mx-auto mb-6 bg-gold rounded-xl flex items-center justify-center text-4xl">
                  {item.icon}
                </div>
                <div className="text-xs text-slate-500 mb-4">Step {item.step}</div>
                <h3 className="text-xl font-bold text-white mb-3">{item.title}</h3>
                <p className="text-slate-400">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* TESTIMONIALS SECTION */}
      <section className="py-24 bg-surface">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl lg:text-5xl font-display font-black mb-4">
              Trusted by Thousands
            </h2>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                quote: "DreamBeesArt changed how I create character art. What used to take hours now takes minutes, and the quality is absolutely incredible.",
                author: "Sarah Chen",
                role: "Digital Artist",
              },
              {
                quote: "The natural language editing is a game-changer. I can iterate on designs faster than ever before. Essential tool for my workflow.",
                author: "Marcus Johnson",
                role: "Game Designer",
              },
              {
                quote: "Finally, an AI art tool that understands what I'm trying to create. The results are consistently amazing and unique every time.",
                author: "Yuki Tanaka",
                role: "Content Creator",
              },
            ].map((testimonial) => (
              <div
                key={testimonial.author}
                className="bg-surface-50 border border-white/10 rounded-xl p-6"
              >
                <div className="flex items-center gap-1 mb-4">
                  {[...Array(5)].map((_, i) => (
                    <span key={i} className="text-gold">★</span>
                  ))}
                </div>
                <p className="text-slate-300 mb-6 leading-relaxed">"{testimonial.quote}"</p>
                <div>
                  <p className="font-semibold text-white">{testimonial.author}</p>
                  <p className="text-sm text-slate-500">{testimonial.role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* PRICING SECTION */}
      <section className="py-24 bg-surface">
        <div className="max-w-5xl mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl lg:text-5xl font-display font-black mb-4">
              Start Free, Scale Up
            </h2>
            <p className="text-lg text-slate-400">
              No hidden fees. No commitments. Upgrade only when you need to.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                name: 'Free',
                price: '$0',
                description: 'Perfect for getting started',
                features: ['20 generations/month', '5 private avatars', 'Community gallery access', 'Basic traits'],
                cta: 'Get Started',
              },
              {
                name: 'Pro',
                price: '$9',
                period: '/mo',
                description: 'For serious creators',
                features: ['200 generations/month', 'Unlimited private avatars', 'HD exports (2048px)', 'Priority queue', 'All traits & styles'],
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
              },
            ].map((plan) => (
              <div
                key={plan.name}
                className={`rounded-xl p-6 border ${
                  plan.featured 
                    ? 'bg-surface-50 border-gold/40' 
                    : 'bg-surface-50 border-white/10'
                }`}
              >
                {plan.featured && (
                  <div className="mb-4 text-center">
                    <span className="px-4 py-1 bg-gold text-black text-sm font-bold rounded-full">
                      Most Popular
                    </span>
                  </div>
                )}
                
                <div className="mb-6">
                  <h3 className={`text-2xl font-bold mb-2 ${plan.featured ? 'text-gold' : 'text-white'}`}>
                    {plan.name}
                  </h3>
                  <p className="text-slate-400 text-sm mb-4">{plan.description}</p>
                  <div>
                    <span className="text-4xl font-display font-black text-white">{plan.price}</span>
                    {plan.period && <span className="text-slate-400 text-lg ml-1">{plan.period}</span>}
                  </div>
                </div>
                
                <ul className="space-y-3 mb-8">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-3 text-slate-300 text-sm">
                      <span className="text-gold mt-1">✓</span>
                      {feature}
                    </li>
                  ))}
                </ul>
                
                <Link
                  href={plan.featured ? '/signup' : '/pricing'}
                  className={`block w-full py-3 text-center font-bold rounded-lg transition-colors ${
                    plan.featured 
                      ? 'bg-gold text-black hover:bg-gold/90' 
                      : 'bg-surface border border-white/20 text-white hover:border-gold/40'
                  }`}
                >
                  {plan.cta}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FINAL CTA SECTION */}
      <section className="py-24 bg-surface">
        <div className="max-w-3xl mx-auto px-6 text-center">
          <h2 className="text-3xl md:text-4xl lg:text-5xl font-display font-black mb-6">
            Ready to Create Something Amazing?
          </h2>
          
          <p className="text-lg text-slate-400 mb-10 max-w-xl mx-auto">
            Join thousands of creators who are already transforming their imagination into stunning AI art. 
            Start your creative journey today — it's completely free.
          </p>
          
          <Link
            href="/signup"
            className="inline-block px-12 py-5 bg-gold text-black font-bold rounded-xl hover:bg-gold/90 transition-colors text-lg"
          >
            Begin Your Journey
          </Link>
          
          <p className="mt-6 text-sm text-slate-500">
            No credit card required • Free forever tier available
          </p>
        </div>
      </section>
    </>
  );
}
