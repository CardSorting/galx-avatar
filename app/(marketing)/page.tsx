'use client';

import Link from 'next/link';
import { useState, useEffect } from 'react';

export default function LandingPage() {
  const [currentPrompt, setCurrentPrompt] = useState(0);
  
  const degenPrompts = [
    "A cyberpunk ape with laser eyes, diamond hands, and a crypto crown floating in the metaverse",
    "A pixelated wizard degen casting moon spells with Solana symbols orbiting their ethereal form",
    "An intergalactic NFT collector with golden robes, holding rare artifacts from distant blockchain galaxies",
    "A neon-powered avatar warrior with rocket boosters, leaving a trail of Lambo emojis across the cosmos",
    "A mystical degen oracle gazing into a crystal ball showing charts going to the moon, surrounded by diamond crystals",
  ];

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentPrompt((prev) => (prev + 1) % degenPrompts.length);
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  return (
    <>
      {/* HERO SECTION */}
      <section className="min-h-screen flex items-center bg-surface py-20">
        <div className="max-w-5xl mx-auto px-6 text-center">
          <div className="mb-6 inline-flex items-center gap-2 px-4 py-2 bg-surface-50 border border-gold/30 rounded-full">
            <span className="w-2 h-2 rounded-full bg-gold animate-pulse" />
            <span className="text-slate-400 text-sm">Powered by Google Gemini 2.5 Flash • Built for Degens</span>
          </div>

          <h1 className="text-6xl md:text-7xl font-bold text-white mb-6">
            <div>We're BULLISH on ART</div>
            <div className="text-gold">Your Digital Identity Awaits</div>
            <div>Mint. Own. Flex. Repeat 🚀</div>
          </h1>

          <p className="text-lg text-slate-400 mb-10 max-w-2xl mx-auto">
            Forget PFP collections with zero soul. Your avatar is your <span className="text-gold font-semibold">digital identity</span> — 
            your art, your story, your flex. Generate iconic avatars, build collections that matter, and launch on Solana like a true degen. 
            <span className="text-gold"> WAGMI.</span>
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16">
            <Link
              href="/signup"
              className="px-8 py-4 bg-gold text-black font-bold rounded-lg text-lg hover:scale-105 transition-transform"
            >
              🚀 APE IN — START CREATING
            </Link>
            
            <Link
              href="/explore"
              className="px-8 py-4 bg-surface-50 border border-white/20 text-white font-semibold rounded-lg hover:border-gold/40 transition-colors"
            >
              👀 SEE THE ALPHA
            </Link>
          </div>

          <div className="grid grid-cols-3 gap-8 max-w-xl mx-auto">
            <div>
              <div className="text-4xl font-bold text-gold mb-1">20</div>
              <div className="text-sm text-slate-500">Free Mints</div>
              <div className="text-xs text-slate-600 mt-1">(No cap, fr fr)</div>
            </div>
            <div>
              <div className="text-4xl font-bold text-gold mb-1">⚡</div>
              <div className="text-sm text-slate-500">Lightning Fast</div>
              <div className="text-xs text-slate-600 mt-1">(Before you even F5)</div>
            </div>
            <div>
              <div className="text-4xl font-bold text-gold mb-1">∞</div>
              <div className="text-sm text-slate-500">Drops Possible</div>
              <div className="text-xs text-slate-600 mt-1">(Sky's the limit 🚀)</div>
            </div>
          </div>
        </div>
      </section>

      {/* SILLY DEMO SECTION */}
      <section className="py-20 bg-surface">
        <div className="max-w-3xl mx-auto px-6">
          <h2 className="text-4xl font-bold text-center mb-4">
            Your Digital Identity Starts Here 🎨
          </h2>
          <p className="text-lg text-slate-400 text-center mb-10">
            This isn't just art. This is <span className="text-gold font-semibold">your identity in the metaverse</span>. 
            Type your vision, watch it manifest. Deploy to Solana. Become legend.
          </p>

          <div className="bg-surface-50 border-2 border-gold/30 rounded-xl p-8 relative overflow-hidden">
            {/* Decorative sparkles */}
            <div className="absolute top-4 right-4 text-2xl opacity-50">✨</div>
            <div className="absolute bottom-4 left-4 text-2xl opacity-50">🌟</div>
            
            <div className="relative">
              <div className="flex items-center gap-2 mb-4">
                <div className="flex gap-1">
                  <div className="w-3 h-3 rounded-full bg-red-500" />
                  <div className="w-3 h-3 rounded-full bg-yellow-500" />
                  <div className="w-3 h-3 rounded-full bg-green-500" />
                </div>
                <div className="flex-1 text-center">
                  <span className="text-xs font-mono text-slate-500">Avatar Forge Studio</span>
                </div>
                <div className="flex items-center gap-1">
                  <div className="w-2 h-2 rounded-full bg-gold animate-pulse" />
                  <span className="text-xs text-slate-500">AI Ready</span>
                </div>
              </div>
              
              <div className="mb-6">
                <div className="text-xs text-slate-500 mb-3 uppercase tracking-wider">
                  Manifest Your Digital Identity (No wrong answers, we're all degens here)
                </div>
                <div className="bg-surface border border-white/10 rounded-lg p-4 min-h-[100px] flex items-center">
                  <p className="text-lg text-white leading-relaxed font-light">
                    {degenPrompts[currentPrompt]}
                    <span className="inline-block w-0.5 h-5 bg-gold ml-1 align-middle animate-pulse" />
                  </p>
                </div>
              </div>
              
              <div className="flex items-center justify-between pt-4 border-t border-white/10">
                <div className="flex items-center gap-2">
                  <span className="text-2xl">🤖</span>
                  <div>
                    <div className="text-sm font-semibold text-white">Gemini 2.5 Flash</div>
                    <div className="text-xs text-slate-500">Ready to create legendary art</div>
                  </div>
                </div>
                <Link 
                  href="/signup" 
                  className="px-8 py-3 bg-gold text-black font-bold rounded-lg hover:scale-105 transition-transform flex items-center gap-2"
                >
                  <span>🚀 MANIFEST NOW</span>
                </Link>
              </div>
            </div>
          </div>
          
          <p className="text-center text-slate-500 text-sm mt-6">
            <span className="text-gold">💡 Alpha:</span> Your avatar = your digital identity. Make it count. Make it legendary. Make it yours.
          </p>
        </div>
      </section>

      {/* FEATURES SECTION */}
      <section className="py-20 bg-surface">
        <div className="max-w-5xl mx-auto px-6">
          <h2 className="text-4xl font-bold text-center mb-4">
            Build Your Digital Empire 🏗️
          </h2>
          <p className="text-lg text-slate-400 text-center mb-12">
            From concept to on-chain. From idea to identity. From degen to legend. 
            <span className="text-gold"> Everything you need to make art that matters.</span>
          </p>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              {
                icon: '⚡',
                title: 'AI-Powered Creation',
                description: 'Type your vision. Watch your digital identity manifest. Gemini brings your art to life faster than you can say "gm".',
              },
              {
                icon: '🎨',
                title: 'Studio Editor',
                description: 'Polish your avatar to perfection. Edit traits, backgrounds, lighting. Your identity, your way. Make it iconic.',
              },
              {
                icon: '📦',
                title: 'Smart Collections',
                description: 'Organize your drops by vibe, theme, or story. Build cohesive collections that tell YOUR story. Alpha moves only.',
              },
              {
                icon: '🔗',
                title: 'Solana NFT Drops',
                description: 'One-click deploy to Solana. Mint your collection. Own your art on-chain. This is how legends are built.',
              },
              {
                icon: '🔒',
                title: 'Private Vault',
                description: 'Build in stealth. Experiment freely. Your vault is private until you\'re ready to reveal. Keep the alpha close.',
              },
              {
                icon: '🌍',
                title: 'Public Gallery',
                description: 'Flex your art. Show the world your digital identity. Get discovered. Build your reputation. Rise.',
              },
            ].map((feature) => (
              <div key={feature.title} className="bg-surface-50 border border-white/10 rounded-lg p-6 hover:border-gold/30 transition-colors">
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
          <h2 className="text-4xl font-bold text-center mb-4">From Vision to On-Chain in 3 Steps</h2>
          <p className="text-lg text-slate-400 text-center mb-12">
            Simple enough for degens. Powerful enough for legends. <span className="text-gold">Your digital identity awaits.</span>
          </p>

          <div className="grid md:grid-cols-3 gap-10">
            {[
              { 
                step: '01', 
                title: 'Manifest Your Identity', 
                description: 'Describe your digital self. Your art. Your story. Watch AI bring your vision to life. Refine until it\'s legendary. This is YOUR identity.', 
                icon: '⚡',
                emoji: '✨'
              },
              { 
                step: '02', 
                title: 'Build Your Collection', 
                description: 'Curate your avatars into drops that matter. Tell a story. Build a brand. Organize by alpha. Your collection = your legacy.', 
                icon: '📦',
                emoji: '🎯'
              },
              { 
                step: '03', 
                title: 'Launch on Solana', 
                description: 'One click. Deploy to chain. Mint your art. Own your identity. Build your empire. This is how legends start. WAGMI.', 
                icon: '🚀',
                emoji: '💰'
              },
            ].map((item) => (
              <div key={item.step} className="text-center">
                <div className="w-16 h-16 mx-auto mb-4 bg-gold rounded-lg flex items-center justify-center text-3xl relative">
                  {item.icon}
                  <span className="absolute -top-1 -right-1 text-lg">{item.emoji}</span>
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
          <h2 className="text-4xl font-bold text-center mb-4">Who's Building Here?</h2>
          <p className="text-lg text-slate-400 text-center mb-12">
            Legends, degens, artists, and visionaries who understand that <span className="text-gold">digital identity is the future</span>. 
            Join the ones building the metaverse, one avatar at a time.
          </p>

          <div className="grid md:grid-cols-2 gap-6">
            {[
              {
                title: 'NFT Creators & Degens 🎨',
                description: 'We\'re BULLISH on art. Generate legendary collections. Build your brand. Launch on Solana. Your digital identity = your empire. Let\'s go.',
              },
              {
                title: 'PFP Collection Builders 🧑‍🎨',
                description: 'Stop using cookie-cutter PFPs. Create unique identities. Build collections with soul. Each avatar tells YOUR story. This is alpha.',
              },
              {
                title: 'Metaverse Architects 🎮',
                description: 'Building the future? You need avatars with identity. Generate diverse, iconic characters. Deploy collections that define worlds.',
              },
              {
                title: 'Art Degens & Collectors 🖌️',
                description: 'Art isn\'t just decoration—it\'s identity. Create avatars that resonate. Build collections that matter. Own your digital self. Rise.',
              },
            ].map((useCase) => (
              <div key={useCase.title} className="bg-surface-50 border border-white/10 rounded-lg p-6 hover:border-gold/30 transition-colors">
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
          <h2 className="text-4xl font-bold text-center mb-4">Pricing That Doesn't Rug</h2>
          <p className="text-lg text-slate-400 text-center mb-12">
            Start free. Build your identity. Scale when ready. <span className="text-gold">No rugs. No cap. Just art.</span>
          </p>

          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                name: 'Degen',
                price: '$0',
                description: 'Start building your identity',
                emoji: '🆓',
                features: ['20 generations/month', 'Unlimited collections', 'Private vault', 'Studio editor', 'Public gallery'],
                cta: 'APЕ IN FREE',
              },
              {
                name: 'Alpha',
                price: '$9',
                period: '/mo',
                description: 'For serious builders',
                emoji: '🚀',
                features: ['200 generations/month', 'Unlimited collections', 'All editor traits', 'Solana NFT drops', 'Priority support'],
                cta: 'GET ALPHA NOW',
                featured: true,
              },
              {
                name: 'Legend',
                price: '$29',
                period: '/mo',
                description: 'For the true degens',
                emoji: '👑',
                features: ['Unlimited generations', 'Unlimited NFT drops', 'Commercial license', 'API access', 'White-glove support'],
                cta: 'BECOME LEGEND',
              },
            ].map((plan) => (
              <div
                key={plan.name}
                className={`rounded-lg p-6 border ${
                  plan.featured 
                    ? 'bg-surface-50 border-gold/40 scale-105' 
                    : 'bg-surface-50 border-white/10'
                }`}
              >
                {plan.featured && (
                  <div className="mb-4 text-center">
                    <span className="px-3 py-1 bg-gold text-black text-sm font-bold rounded">
                      Most Popular 🏆
                    </span>
                  </div>
                )}
                
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-2xl">{plan.emoji}</span>
                  <h3 className={`text-2xl font-bold ${plan.featured ? 'text-gold' : 'text-white'}`}>
                    {plan.name}
                  </h3>
                </div>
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
                  className={`block w-full py-3 text-center font-bold rounded hover:scale-105 transition-transform ${
                    plan.featured 
                      ? 'bg-gold text-black' 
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
      <section className="py-20 bg-surface">
        <div className="max-w-2xl mx-auto px-6 text-center">
          <h2 className="text-4xl font-bold mb-4">Ready to Build Your Digital Identity? 🚀</h2>
          
          <p className="text-lg text-slate-400 mb-10">
            Stop scrolling. Start creating. Your avatar is more than art—<span className="text-gold font-semibold">it's your identity in the metaverse</span>. 
            Generate. Own. Flex. Repeat. This is how legends are built. <span className="text-gold">WAGMI.</span>
          </p>
          
          <Link
            href="/signup"
            className="inline-block px-10 py-4 bg-gold text-black font-bold rounded-lg text-lg mb-4 hover:scale-105 transition-transform"
          >
            🚀 START MANIFESTING NOW
          </Link>
          
          <p className="text-sm text-slate-500">
            Free tier forever • No credit card needed • 20 free generations • No rugs, just art • We're bullish on you
          </p>
        </div>
      </section>
    </>
  );
}
