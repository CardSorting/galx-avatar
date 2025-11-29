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
            <div>Create AI Avatars</div>
            <div className="text-gold">Build Collections</div>
            <div>Launch NFT Drops</div>
          </h1>

          <p className="text-lg text-slate-400 mb-10 max-w-2xl mx-auto">
            Generate unique avatars from text prompts, organize them into collections, 
            and launch NFT drops on Solana. Complete creator workflow in one platform.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16">
            <Link
              href="/signup"
              className="px-8 py-4 bg-gold text-black font-bold rounded-lg"
            >
              Create Your First Avatar
            </Link>
            
            <Link
              href="/explore"
              className="px-8 py-4 bg-surface-50 border border-white/20 text-white font-semibold rounded-lg"
            >
              Browse Gallery
            </Link>
          </div>

          <div className="grid grid-cols-3 gap-8 max-w-xl mx-auto">
            <div>
              <div className="text-4xl font-bold text-gold mb-1">20</div>
              <div className="text-sm text-slate-500">Free Generations</div>
            </div>
            <div>
              <div className="text-4xl font-bold text-gold mb-1">1-Click</div>
              <div className="text-sm text-slate-500">NFT Drops</div>
            </div>
            <div>
              <div className="text-4xl font-bold text-gold mb-1">∞</div>
              <div className="text-sm text-slate-500">Collections</div>
            </div>
          </div>
        </div>
      </section>

      {/* GENERATION SECTION */}
      <section className="py-20 bg-surface">
        <div className="max-w-3xl mx-auto px-6">
          <h2 className="text-4xl font-bold text-center mb-4">Generate Avatars from Text</h2>
          <p className="text-lg text-slate-400 text-center mb-10">
            Describe your character and watch Gemini AI create it in seconds. 
            Perfect for character design, NFT projects, and digital art.
          </p>

          <div className="bg-surface-50 border border-white/10 rounded-lg p-6">
            <div className="text-xs text-slate-500 mb-2 uppercase">Example Prompt</div>
            <p className="text-lg text-white mb-6">
              A cyberpunk samurai with neon armor and a holographic sword, dark city background
            </p>
            <div className="flex items-center justify-between pt-4 border-t border-white/10">
              <div className="text-sm text-slate-400">Gemini 2.5 Flash</div>
              <Link href="/signup" className="px-6 py-2 bg-gold text-black font-bold rounded">
                Try It Free
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* FEATURES SECTION */}
      <section className="py-20 bg-surface">
        <div className="max-w-5xl mx-auto px-6">
          <h2 className="text-4xl font-bold text-center mb-4">Everything You Need</h2>
          <p className="text-lg text-slate-400 text-center mb-12">
            Complete avatar creation and NFT drop platform built for creators.
          </p>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              {
                icon: '⚡',
                title: 'AI Generation',
                description: 'Generate unique avatars from text prompts using Google Gemini 2.5 Flash. Fast, high-quality results in seconds.',
              },
              {
                icon: '🎨',
                title: 'Studio Editor',
                description: 'Refine avatars with preset traits: lighting, backgrounds, effects, and styles. Or use natural language editing.',
              },
              {
                icon: '📦',
                title: 'Collections',
                description: 'Organize your avatars into themed collections. Perfect for character series, NFT projects, or portfolio organization.',
              },
              {
                icon: '🔗',
                title: 'NFT Drops',
                description: 'Launch NFT drops directly from collections. Deploy to Solana via Metaplex Candy Machine with one click.',
              },
              {
                icon: '🔒',
                title: 'Private Vault',
                description: 'Keep your work private in your vault. Choose what to share publicly and maintain full ownership control.',
              },
              {
                icon: '🌍',
                title: 'Public Gallery',
                description: 'Share your best work in the community gallery. Get discovered, gather feedback, and inspire others.',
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
          <h2 className="text-4xl font-bold text-center mb-12">How It Works</h2>

          <div className="grid md:grid-cols-3 gap-10">
            {[
              { 
                step: '01', 
                title: 'Generate', 
                description: 'Enter a text prompt describing your avatar. Gemini AI creates it instantly. Refine in the studio editor with traits and effects.', 
                icon: '⚡' 
              },
              { 
                step: '02', 
                title: 'Organize', 
                description: 'Save avatars to collections in your vault. Group by theme, character series, or project. Mix public and private collections.', 
                icon: '📦' 
              },
              { 
                step: '03', 
                title: 'Launch NFT Drop', 
                description: 'Select a collection and create an NFT drop. Set price, supply, and dates. Deploy to Solana blockchain in minutes.', 
                icon: '🚀' 
              },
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

      {/* USE CASES SECTION */}
      <section className="py-20 bg-surface">
        <div className="max-w-5xl mx-auto px-6">
          <h2 className="text-4xl font-bold text-center mb-12">Perfect For</h2>

          <div className="grid md:grid-cols-2 gap-6">
            {[
              {
                title: 'NFT Creators',
                description: 'Generate entire collections, organize into drops, and launch on Solana. Built-in Candy Machine integration.',
              },
              {
                title: 'Character Designers',
                description: 'Quickly iterate on character concepts. Build character sheets and explore variations with AI-powered editing.',
              },
              {
                title: 'Game Developers',
                description: 'Create diverse character assets for games. Generate variations, organize by faction or class, export ready-to-use assets.',
              },
              {
                title: 'Digital Artists',
                description: 'Use as starting points for digital art. Generate concepts, refine in your preferred tools, build your portfolio.',
              },
            ].map((useCase) => (
              <div key={useCase.title} className="bg-surface-50 border border-white/10 rounded-lg p-6">
                <h3 className="text-xl font-bold text-white mb-2">{useCase.title}</h3>
                <p className="text-slate-400">{useCase.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* PRICING SECTION */}
      <section className="py-20 bg-surface">
        <div className="max-w-4xl mx-auto px-6">
          <h2 className="text-4xl font-bold text-center mb-4">Simple Pricing</h2>
          <p className="text-lg text-slate-400 text-center mb-12">
            Start free with 20 generations. Upgrade when you need more.
          </p>

          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                name: 'Free',
                price: '$0',
                description: 'Perfect for trying it out',
                features: ['20 generations/month', 'Unlimited collections', 'Vault storage', 'Studio editor', 'Public gallery'],
                cta: 'Get Started',
              },
              {
                name: 'Pro',
                price: '$9',
                period: '/mo',
                description: 'For active creators',
                features: ['200 generations/month', 'Unlimited collections', 'All editor traits', 'NFT drop creation', 'Priority support'],
                cta: 'Start Pro Trial',
                featured: true,
              },
              {
                name: 'Studio',
                price: '$29',
                period: '/mo',
                description: 'For professionals',
                features: ['Unlimited generations', 'Unlimited NFT drops', 'Commercial license', 'API access', 'Priority support'],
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
          <h2 className="text-4xl font-bold mb-6">Ready to Create?</h2>
          
          <p className="text-lg text-slate-400 mb-10">
            Generate your first avatar in seconds. Start free with 20 generations, 
            no credit card required.
          </p>
          
          <Link
            href="/signup"
            className="inline-block px-10 py-4 bg-gold text-black font-bold rounded-lg text-lg mb-4"
          >
            Create Your First Avatar
          </Link>
          
          <p className="text-sm text-slate-500">
            Free forever tier • No credit card required
          </p>
        </div>
      </section>
    </>
  );
}
