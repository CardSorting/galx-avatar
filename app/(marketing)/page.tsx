'use client';

import Link from 'next/link';
import { useState, useEffect } from 'react';

export default function LandingPage() {
  const [currentPrompt, setCurrentPrompt] = useState(0);
  
  const degenPrompts = [
    "A cyberpunk ape with laser eyes, diamond hands, and a crypto crown — part of the Hive",
    "A pixelated wizard degen casting moon spells with Solana symbols orbiting their ethereal form",
    "An intergalactic NFT collector with golden robes, holding rare artifacts, surrounded by their tribe",
    "A neon-powered avatar warrior with rocket boosters, leaving a trail of Lambo emojis, finding their crew",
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
            <div className="text-gold">Find Your Tribe</div>
            <div>Own Your Identity. Build the Hive 🐝</div>
          </h1>

          <p className="text-lg text-slate-400 mb-10 max-w-2xl mx-auto">
            Your avatar isn't just art—<span className="text-gold font-semibold">it's your digital identity, your signal to your tribe</span>. 
            When you mint, you're not just buying a JPEG. You're joining a Hive of like-minded degens who <span className="text-gold font-semibold">FALL IN LOVE</span> with their avatars. 
            The bonding, the hype, the collective energy that comes from owning something that speaks to your soul. 
            <span className="text-gold"> Find your people. WAGMI.</span>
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
            This isn't just art. This is <span className="text-gold font-semibold">your ticket to finding your tribe</span>. 
            Your avatar is your signal—it attracts the right people. The ones who GET IT. The ones who'll ride with you. 
            Type your vision, watch it manifest. Deploy to Solana. Find your Hive.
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
            <span className="text-gold">💡 Alpha:</span> Your avatar = your digital identity. It's how your tribe finds you. Make it legendary. Make it yours. Make it speak your truth.
          </p>
        </div>
      </section>

      {/* FEATURES SECTION */}
      <section className="py-20 bg-surface">
        <div className="max-w-5xl mx-auto px-6">
          <h2 className="text-4xl font-bold text-center mb-4">
            Build Your Digital Identity & Find Your Tribe 🏗️
          </h2>
          <p className="text-lg text-slate-400 text-center mb-12">
            From concept to on-chain. From idea to identity. From solo degen to Hive member. 
            <span className="text-gold"> Everything you need to make art that attracts your people.</span>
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
                description: 'Organize your drops by vibe, theme, or story. Build cohesive collections that attract your tribe. Collections that create bonds.',
              },
              {
                icon: '🔗',
                title: 'Solana NFT Drops',
                description: 'One-click deploy to Solana. Mint your collection. Own your identity on-chain. Watch your tribe find you. This is how Hives form.',
              },
              {
                icon: '🔒',
                title: 'Private Vault',
                description: 'Build in stealth. Experiment freely. Your vault is private until you\'re ready to reveal your identity to the world. Keep the alpha close.',
              },
              {
                icon: '🐝',
                title: 'Join the Hive',
                description: 'Show your avatar. Connect with your tribe. The right people will recognize your vibe. This is how communities form. This is how bonds are made.',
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
          <h2 className="text-4xl font-bold text-center mb-4">From Vision to Tribe in 3 Steps</h2>
          <p className="text-lg text-slate-400 text-center mb-12">
            Simple enough for degens. Powerful enough for legends. <span className="text-gold">Your digital identity awaits. Your tribe is out there.</span>
          </p>

          <div className="grid md:grid-cols-3 gap-10">
            {[
              { 
                step: '01', 
                title: 'Manifest Your Identity', 
                description: 'Describe your digital self. Your art. Your story. Your vibe. Watch AI bring your vision to life. This is YOUR identity—your signal to your tribe.', 
                icon: '⚡',
                emoji: '✨'
              },
              { 
                step: '02', 
                title: 'Build Your Collection', 
                description: 'Curate avatars that speak to your soul. Tell a story that resonates. Build a collection that attracts like-minded degens. Your collection = your legacy.', 
                icon: '📦',
                emoji: '🎯'
              },
              { 
                step: '03', 
                title: 'Launch & Find Your Tribe', 
                description: 'One click. Deploy to chain. Mint your art. Watch your people find you. The bonding starts here. The hype is real. The Hive grows. WAGMI.', 
                icon: '🚀',
                emoji: '🐝'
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

      {/* THE HIVE SECTION */}
      <section className="py-20 bg-surface-50">
        <div className="max-w-5xl mx-auto px-6">
          <h2 className="text-4xl font-bold text-center mb-4">This Is More Than Art. This Is Your Tribe 🐝</h2>
          <p className="text-lg text-slate-400 text-center mb-12 max-w-3xl mx-auto">
            You know that feeling when you see an avatar and go <span className="text-gold font-semibold">"THIS IS ME"</span>? 
            That's your digital identity speaking. And when others feel that same connection, that's how <span className="text-gold font-semibold">Hives form</span>. 
            The bonding, the hype, the collective energy—people who <span className="text-gold font-semibold">FALL IN LOVE</span> with their avatars aren't just buying JPEGs. 
            They're joining a movement. They're finding their people. They're becoming part of something bigger.
          </p>

          <div className="grid md:grid-cols-3 gap-6 mb-12">
            {[
              {
                emoji: '💎',
                title: 'Ownership = Identity',
                description: 'Your avatar on-chain isn\'t just proof of ownership. It\'s proof of belonging. It\'s your signal to the tribe that you GET IT.',
              },
              {
                emoji: '🔥',
                title: 'The Hype Is Real',
                description: 'When a collection drops and degens start bonding over their avatars? That energy is UNREAL. The love is real. The connections are real.',
              },
              {
                emoji: '🤝',
                title: 'Tribe Recognition',
                description: 'See someone with your avatar? That instant connection. That nod. That "gm, you\'re one of us." That\'s the Hive in action.',
              },
            ].map((item) => (
              <div key={item.title} className="bg-surface border border-white/10 rounded-lg p-6 text-center">
                <div className="text-4xl mb-3">{item.emoji}</div>
                <h3 className="text-xl font-bold text-white mb-2">{item.title}</h3>
                <p className="text-slate-400">{item.description}</p>
              </div>
            ))}
          </div>

          <div className="bg-gradient-to-r from-gold/20 to-transparent border border-gold/30 rounded-xl p-8 text-center">
            <p className="text-xl text-white font-semibold mb-2">
              Your avatar is your digital identity. Your identity attracts your tribe. Your tribe becomes your Hive.
            </p>
            <p className="text-slate-400">
              This is how communities are built. This is how bonds are formed. This is Web3 culture at its finest.
            </p>
          </div>
        </div>
      </section>

      {/* USE CASES SECTION */}
      <section className="py-20 bg-surface">
        <div className="max-w-5xl mx-auto px-6">
          <h2 className="text-4xl font-bold text-center mb-4">Find Your Tribe. Join the Hive 🐝</h2>
          <p className="text-lg text-slate-400 text-center mb-12">
            This is about more than art. This is about <span className="text-gold">finding your people</span>. 
            The ones who understand that your avatar is your identity. The ones who'll hype you up. The ones who'll ride with you. 
            <span className="text-gold"> Welcome to the Hive.</span>
          </p>

          <div className="grid md:grid-cols-2 gap-6">
            {[
              {
                title: 'NFT Creators Building Communities 🎨',
                description: 'You understand the real value: the TRIBE. Generate collections that attract like-minded degens. Watch them fall in love with their avatars. Watch the bonding happen. This is how Hives form.',
              },
              {
                title: 'PFP Builders Finding Their Crew 🧑‍🎨',
                description: 'Stop using cookie-cutter PFPs. Your avatar is your identity—your signal. Build collections that resonate with YOUR vibe. The right people will recognize it. That\'s when the magic happens.',
              },
              {
                title: 'Community Architects 🎮',
                description: 'You know that avatars bring people together. Generate diverse, iconic characters that speak to different souls. Deploy collections that build communities. Watch bonds form around shared identity.',
              },
              {
                title: 'Art Degens Who Get It 🖌️',
                description: 'You\'ve felt it—that love for an avatar that just HITS. That moment when you see it and go "THIS IS ME." That\'s what we\'re building. Collections that create those moments. Hives that form around that energy.',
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
                description: 'Start finding your tribe',
                emoji: '🆓',
                features: ['20 generations/month', 'Unlimited collections', 'Private vault', 'Studio editor', 'Join the Hive'],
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
          <h2 className="text-4xl font-bold mb-4">Ready to Find Your Tribe? 🐝</h2>
          
          <p className="text-lg text-slate-400 mb-10">
            Stop scrolling. Start creating. Your avatar is more than art—<span className="text-gold font-semibold">it's your signal to your tribe</span>. 
            It's how like-minded degens find you. It's how bonds form. It's how <span className="text-gold font-semibold">Hives are built</span>. 
            The love, the hype, the collective energy around owning something that speaks to your soul? 
            <span className="text-gold"> That's what we're building. That's your digital identity. That's your tribe. WAGMI.</span>
          </p>
          
          <Link
            href="/signup"
            className="inline-block px-10 py-4 bg-gold text-black font-bold rounded-lg text-lg mb-4 hover:scale-105 transition-transform"
          >
            🚀 JOIN THE HIVE NOW
          </Link>
          
          <p className="text-sm text-slate-500">
            Free tier forever • No credit card needed • 20 free generations • No rugs, just art • Your tribe awaits
          </p>
        </div>
      </section>
    </>
  );
}
