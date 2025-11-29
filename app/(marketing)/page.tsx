import Link from 'next/link';

export default function LandingPage() {
  return (
    <>
      {/* HERO SECTION */}
      <section className="min-h-screen flex items-center bg-surface py-20">
        <div className="max-w-5xl mx-auto px-6 text-center">
          <div className="mb-6 inline-flex items-center gap-2 px-4 py-2 bg-surface-50 border border-gold/30 rounded-full">
            <span className="w-2 h-2 rounded-full bg-gold" />
            <span className="text-slate-400 text-sm">Powered by Google Gemini 2.5 Flash</span>
          </div>

          <h1 className="text-6xl md:text-7xl font-bold text-white mb-6">
            <div>Dream It.</div>
            <div className="text-gold">Create It.</div>
            <div>Own It.</div>
          </h1>

          <p className="text-lg text-slate-400 mb-10 max-w-2xl mx-auto">
            Transform your imagination into stunning AI avatars with the power of Gemini. 
            Join the hive of creators crafting the future of digital identity.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16">
            <Link
              href="/signup"
              className="px-8 py-4 bg-gold text-black font-bold rounded-lg"
            >
              Start Creating Free
            </Link>
            
            <Link
              href="/explore"
              className="px-8 py-4 bg-surface-50 border border-white/20 text-white font-semibold rounded-lg"
            >
              Explore Gallery
            </Link>
          </div>

          <div className="grid grid-cols-3 gap-8 max-w-xl mx-auto">
            <div>
              <div className="text-4xl font-bold text-gold mb-1">50,000+</div>
              <div className="text-sm text-slate-500">Avatars Created</div>
            </div>
            <div>
              <div className="text-4xl font-bold text-gold mb-1">12,000+</div>
              <div className="text-sm text-slate-500">Active Creators</div>
            </div>
            <div>
              <div className="text-4xl font-bold text-gold mb-1">4.9</div>
              <div className="text-sm text-slate-500">User Rating</div>
            </div>
          </div>
        </div>
      </section>

      {/* PROMPT DEMO SECTION */}
      <section className="py-20 bg-surface">
        <div className="max-w-3xl mx-auto px-6">
          <h2 className="text-4xl font-bold text-center mb-4">Describe Your Vision</h2>
          <p className="text-lg text-slate-400 text-center mb-10">
            Just type what you imagine. Our AI understands context, style, and emotion 
            to create exactly what you're dreaming of.
          </p>

          <div className="bg-surface-50 border border-white/10 rounded-lg p-6">
            <div className="text-xs text-slate-500 mb-2 uppercase">Your Vision</div>
            <p className="text-lg text-white mb-6">
              A mystical forest guardian with glowing amber eyes and ancient runes carved into bark-like skin...
            </p>
            <div className="flex items-center justify-between pt-4 border-t border-white/10">
              <div className="text-sm text-slate-400">Gemini 2.5 Flash</div>
              <button className="px-6 py-2 bg-gold text-black font-bold rounded">
                Generate
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* FEATURES SECTION */}
      <section className="py-20 bg-surface">
        <div className="max-w-5xl mx-auto px-6">
          <h2 className="text-4xl font-bold text-center mb-4">Everything You Need to Create</h2>
          <p className="text-lg text-slate-400 text-center mb-12">
            Professional-grade tools wrapped in an interface anyone can master.
          </p>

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
              <div key={feature.title} className="bg-surface-50 border border-white/10 rounded-lg p-6">
                <div className="text-2xl mb-3">{feature.icon}</div>
                <h3 className="text-xl font-bold text-white mb-2">{feature.title}</h3>
                <p className="text-slate-400">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS SECTION */}
      <section className="py-20 bg-surface-50">
        <div className="max-w-4xl mx-auto px-6">
          <h2 className="text-4xl font-bold text-center mb-12">Three Steps to Magic</h2>

          <div className="grid md:grid-cols-3 gap-10">
            {[
              { step: '01', title: 'Describe', description: 'Paint a picture with words. Be as detailed or abstract as you like.', icon: '💭' },
              { step: '02', title: 'Generate', description: 'Watch AI transform your description into a unique avatar in seconds.', icon: '⚡' },
              { step: '03', title: 'Perfect', description: 'Refine with edits, apply styles, then share or save to your vault.', icon: '✨' },
            ].map((item) => (
              <div key={item.step} className="text-center">
                <div className="w-16 h-16 mx-auto mb-4 bg-gold rounded-lg flex items-center justify-center text-3xl">
                  {item.icon}
                </div>
                <div className="text-xs text-slate-500 mb-2">Step {item.step}</div>
                <h3 className="text-xl font-bold text-white mb-2">{item.title}</h3>
                <p className="text-slate-400">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* TESTIMONIALS SECTION */}
      <section className="py-20 bg-surface">
        <div className="max-w-5xl mx-auto px-6">
          <h2 className="text-4xl font-bold text-center mb-12">Trusted by Thousands</h2>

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
              <div key={testimonial.author} className="bg-surface-50 border border-white/10 rounded-lg p-6">
                <div className="text-gold mb-3">★★★★★</div>
                <p className="text-slate-300 mb-5">"{testimonial.quote}"</p>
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
      <section className="py-20 bg-surface">
        <div className="max-w-4xl mx-auto px-6">
          <h2 className="text-4xl font-bold text-center mb-4">Start Free, Scale Up</h2>
          <p className="text-lg text-slate-400 text-center mb-12">
            No hidden fees. No commitments. Upgrade only when you need to.
          </p>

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
                className={`rounded-lg p-6 border ${
                  plan.featured 
                    ? 'bg-surface-50 border-gold/40' 
                    : 'bg-surface-50 border-white/10'
                }`}
              >
                {plan.featured && (
                  <div className="mb-4 text-center">
                    <span className="px-3 py-1 bg-gold text-black text-sm font-bold rounded">
                      Most Popular
                    </span>
                  </div>
                )}
                
                <h3 className={`text-2xl font-bold mb-2 ${plan.featured ? 'text-gold' : 'text-white'}`}>
                  {plan.name}
                </h3>
                <p className="text-slate-400 text-sm mb-4">{plan.description}</p>
                <div className="mb-6">
                  <span className="text-4xl font-bold text-white">{plan.price}</span>
                  {plan.period && <span className="text-slate-400 text-lg ml-1">{plan.period}</span>}
                </div>
                
                <ul className="space-y-2 mb-8">
                  {plan.features.map((feature) => (
                    <li key={feature} className="text-slate-300 text-sm flex items-start gap-2">
                      <span className="text-gold">✓</span>
                      {feature}
                    </li>
                  ))}
                </ul>
                
                <Link
                  href={plan.featured ? '/signup' : '/pricing'}
                  className={`block w-full py-3 text-center font-bold rounded ${
                    plan.featured 
                      ? 'bg-gold text-black' 
                      : 'bg-surface border border-white/20 text-white'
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
      <section className="py-20 bg-surface">
        <div className="max-w-2xl mx-auto px-6 text-center">
          <h2 className="text-4xl font-bold mb-6">Ready to Create Something Amazing?</h2>
          
          <p className="text-lg text-slate-400 mb-10">
            Join thousands of creators who are already transforming their imagination into stunning AI art. 
            Start your creative journey today — it's completely free.
          </p>
          
          <Link
            href="/signup"
            className="inline-block px-10 py-4 bg-gold text-black font-bold rounded-lg text-lg mb-4"
          >
            Begin Your Journey
          </Link>
          
          <p className="text-sm text-slate-500">
            No credit card required • Free forever tier available
          </p>
        </div>
      </section>
    </>
  );
}
