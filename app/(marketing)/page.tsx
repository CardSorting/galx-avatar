'use client';

import Link from 'next/link';
import { useState, useEffect } from 'react';

export default function LandingPage() {
  const [currentPrompt, setCurrentPrompt] = useState(0);
  
  const sillyPrompts = [
    "A banana wearing a tiny wizard hat, holding a glowing staff made of cheese, floating in space surrounded by donuts",
    "A sentient avocado with sunglasses and a leather jacket, riding a skateboard down a rainbow bridge",
    "A pancake stack with googly eyes, arms, and legs, wearing a superhero cape, flying over a city of waffles",
    "A dancing robot penguin with a disco ball for a head, breakdancing in a field of giant mushrooms",
    "A friendly ghost made of spaghetti, wearing a cowboy hat, lassoing stars in the night sky",
  ];

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentPrompt((prev) => (prev + 1) % sillyPrompts.length);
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
            <span className="text-slate-400 text-sm">Powered by Google Gemini 2.5 Flash</span>
          </div>

          <h1 className="text-6xl md:text-7xl font-bold text-white mb-6">
            <div>Type Something Silly</div>
            <div className="text-gold">Get Something Amazing</div>
            <div>Launch NFTs & Profit 💰</div>
          </h1>

          <p className="text-lg text-slate-400 mb-10 max-w-2xl mx-auto">
            Turn your wildest ideas into pixel-perfect avatars. Generate, organize, and launch NFT drops on Solana. 
            No art degree required — just your imagination (and maybe a sense of humor).
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16">
            <Link
              href="/signup"
              className="px-8 py-4 bg-gold text-black font-bold rounded-lg text-lg hover:scale-105 transition-transform"
            >
              🎨 Let's Make Some Magic!
            </Link>
            
            <Link
              href="/explore"
              className="px-8 py-4 bg-surface-50 border border-white/20 text-white font-semibold rounded-lg hover:border-gold/40 transition-colors"
            >
              👀 See What Others Made
            </Link>
          </div>

          <div className="grid grid-cols-3 gap-8 max-w-xl mx-auto">
            <div>
              <div className="text-4xl font-bold text-gold mb-1">20</div>
              <div className="text-sm text-slate-500">Free Generations</div>
              <div className="text-xs text-slate-600 mt-1">(Go wild!)</div>
            </div>
            <div>
              <div className="text-4xl font-bold text-gold mb-1">⚡</div>
              <div className="text-sm text-slate-500">Instant Creation</div>
              <div className="text-xs text-slate-600 mt-1">(Like, really fast)</div>
            </div>
            <div>
              <div className="text-4xl font-bold text-gold mb-1">∞</div>
              <div className="text-sm text-slate-500">Collections</div>
              <div className="text-xs text-slate-600 mt-1">(The limit does not exist)</div>
            </div>
          </div>
        </div>
      </section>

      {/* SILLY DEMO SECTION */}
      <section className="py-20 bg-surface">
        <div className="max-w-3xl mx-auto px-6">
          <h2 className="text-4xl font-bold text-center mb-4">
            Watch the Magic Happen ✨
          </h2>
          <p className="text-lg text-slate-400 text-center mb-10">
            Seriously, we're not kidding. Type anything. Your weirdest idea. We can handle it.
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
                  <span className="text-xs font-mono text-slate-500">DreamBeesArt Studio</span>
                </div>
                <div className="flex items-center gap-1">
                  <div className="w-2 h-2 rounded-full bg-gold animate-pulse" />
                  <span className="text-xs text-slate-500">AI Ready</span>
                </div>
              </div>
              
              <div className="mb-6">
                <div className="text-xs text-slate-500 mb-3 uppercase tracking-wider">
                  What should we create? (No wrong answers, we promise)
                </div>
                <div className="bg-surface border border-white/10 rounded-lg p-4 min-h-[100px] flex items-center">
                  <p className="text-lg text-white leading-relaxed font-light">
                    {sillyPrompts[currentPrompt]}
                    <span className="inline-block w-0.5 h-5 bg-gold ml-1 align-middle animate-pulse" />
                  </p>
                </div>
              </div>
              
              <div className="flex items-center justify-between pt-4 border-t border-white/10">
                <div className="flex items-center gap-2">
                  <span className="text-2xl">🤖</span>
                  <div>
                    <div className="text-sm font-semibold text-white">Gemini 2.5 Flash</div>
                    <div className="text-xs text-slate-500">Ready to create chaos</div>
                  </div>
                </div>
                <Link 
                  href="/signup" 
                  className="px-8 py-3 bg-gold text-black font-bold rounded-lg hover:scale-105 transition-transform flex items-center gap-2"
                >
                  <span>🚀 Generate!</span>
                </Link>
              </div>
            </div>
          </div>
          
          <p className="text-center text-slate-500 text-sm mt-6">
            <span className="text-gold">💡 Pro tip:</span> The weirder your prompt, the cooler the result. Trust us.
          </p>
        </div>
      </section>

      {/* FEATURES SECTION */}
      <section className="py-20 bg-surface">
        <div className="max-w-5xl mx-auto px-6">
          <h2 className="text-4xl font-bold text-center mb-4">
            Everything You Need (And Some Things You Didn't Know You Wanted)
          </h2>
          <p className="text-lg text-slate-400 text-center mb-12">
            We packed this thing with features. Use them wisely. Or don't. We're not your boss.
          </p>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              {
                icon: '⚡',
                title: 'AI Generation',
                description: 'Type your wildest idea. Watch Gemini bring it to life in seconds. No judgment, just pure creativity.',
              },
              {
                icon: '🎨',
                title: 'Studio Editor',
                description: 'Not perfect yet? Tweak it! Add epic lighting, change backgrounds, apply effects. Make it legendary.',
              },
              {
                icon: '📦',
                title: 'Collections',
                description: 'Organize your chaos into beautiful collections. Group by theme, character, or just vibes.',
              },
              {
                icon: '🔗',
                title: 'NFT Drops',
                description: 'Turn your collection into NFTs in minutes. Launch on Solana. Watch the magic (and maybe some profits) happen.',
              },
              {
                icon: '🔒',
                title: 'Private Vault',
                description: 'Keep your experimental weirdness private until you\'re ready to share. Your secret is safe with us.',
              },
              {
                icon: '🌍',
                title: 'Public Gallery',
                description: 'Show off your best work! Get discovered, collect likes, and inspire others to embrace their inner weirdo.',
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
          <h2 className="text-4xl font-bold text-center mb-4">How It Works (It's Actually Pretty Simple)</h2>
          <p className="text-lg text-slate-400 text-center mb-12">
            Three steps. Infinite possibilities. Zero art skills required.
          </p>

          <div className="grid md:grid-cols-3 gap-10">
            {[
              { 
                step: '01', 
                title: 'Generate', 
                description: 'Type literally anything. A banana wizard? Done. A disco penguin? You got it. Refine it in the studio if you want it even cooler.', 
                icon: '⚡',
                emoji: '✨'
              },
              { 
                step: '02', 
                title: 'Organize', 
                description: 'Throw your avatars into collections. Mix and match. Create series. Build your portfolio. Organize by vibe. We don\'t judge.', 
                icon: '📦',
                emoji: '🎯'
              },
              { 
                step: '03', 
                title: 'Launch NFT Drop', 
                description: 'Pick a collection, set your price, hit launch. Deploy to Solana in minutes. Start your empire (or just have fun).', 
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
          <h2 className="text-4xl font-bold text-center mb-4">Who's Using This? (Spoiler: Everyone)</h2>
          <p className="text-lg text-slate-400 text-center mb-12">
            Artists, creators, entrepreneurs, and people who just want to see their weird ideas come to life.
          </p>

          <div className="grid md:grid-cols-2 gap-6">
            {[
              {
                title: 'NFT Creators 🎨',
                description: 'Generate entire collections overnight. Organize into drops. Launch on Solana. Build your empire. We\'ve got your back.',
              },
              {
                title: 'Character Designers 🧑‍🎨',
                description: 'Rapid-fire character concepts. Iterate fast. Build character sheets. Explore variations. Speedrun your next project.',
              },
              {
                title: 'Game Developers 🎮',
                description: 'Need diverse character assets? We\'ve got you. Generate variations, organize by faction, export and ship. Easy peasy.',
              },
              {
                title: 'Digital Artists 🖌️',
                description: 'Use as jumping-off points. Generate concepts, refine in your tools, build your portfolio. Art block? What art block?',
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
          <h2 className="text-4xl font-bold text-center mb-4">Pricing That Makes Sense</h2>
          <p className="text-lg text-slate-400 text-center mb-12">
            Start free. Upgrade when you're hooked. Cancel anytime (but you won't want to).
          </p>

          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                name: 'Free',
                price: '$0',
                description: 'Dip your toes in',
                emoji: '🆓',
                features: ['20 generations/month', 'Unlimited collections', 'Vault storage', 'Studio editor', 'Public gallery'],
                cta: 'Start Creating!',
              },
              {
                name: 'Pro',
                price: '$9',
                period: '/mo',
                description: 'For the obsessed',
                emoji: '🚀',
                features: ['200 generations/month', 'Unlimited collections', 'All editor traits', 'NFT drop creation', 'Priority support'],
                cta: 'Go Pro Now!',
                featured: true,
              },
              {
                name: 'Studio',
                price: '$29',
                period: '/mo',
                description: 'For the legends',
                emoji: '👑',
                features: ['Unlimited generations', 'Unlimited NFT drops', 'Commercial license', 'API access', 'Priority support'],
                cta: 'Become a Legend',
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
          <h2 className="text-4xl font-bold mb-4">Ready to Make Something Epic? 🎨</h2>
          
          <p className="text-lg text-slate-400 mb-10">
            Your weirdest idea is waiting to become reality. Generate your first avatar in seconds. 
            Start free. No credit card. No pressure. Just pure creative chaos.
          </p>
          
          <Link
            href="/signup"
            className="inline-block px-10 py-4 bg-gold text-black font-bold rounded-lg text-lg mb-4 hover:scale-105 transition-transform"
          >
            🚀 Let's Make Magic Happen!
          </Link>
          
          <p className="text-sm text-slate-500">
            Free forever tier • No credit card • 20 free generations • No catch, we promise
          </p>
        </div>
      </section>
    </>
  );
}
