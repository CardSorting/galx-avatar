'use client';

import Link from 'next/link';
import { useState } from 'react';

function Logo() {
  return (
    <div className="w-10 h-10 rounded-lg bg-gold flex items-center justify-center">
      <span className="text-lg">🐝</span>
    </div>
  );
}

function MobileMenu({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  if (!isOpen) return null;

  return (
    <>
      <div onClick={onClose} className="fixed inset-0 bg-black/80 z-40 lg:hidden" />
      <div className="fixed top-0 right-0 bottom-0 w-64 bg-surface border-l border-white/10 z-50 lg:hidden">
        <div className="p-6">
          <button onClick={onClose} className="absolute top-4 right-4 text-slate-400 p-2">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
          
          <div className="flex items-center gap-2 mb-8 mt-4">
            <Logo />
            <span className="font-bold text-white">Dream<span className="text-gold">Bees</span></span>
          </div>
          
          <nav className="space-y-2 mb-6">
            <Link href="/explore" onClick={onClose} className="block px-4 py-2 text-slate-300 hover:text-white">
              Explore
            </Link>
            <Link href="/pricing" onClick={onClose} className="block px-4 py-2 text-slate-300 hover:text-white">
              Pricing
            </Link>
            <Link href="https://docs.dreambeesart.com" onClick={onClose} className="block px-4 py-2 text-slate-300 hover:text-white">
              Docs
            </Link>
          </nav>
          
          <div className="space-y-2">
            <Link href="/login" onClick={onClose} className="block w-full py-2 text-center text-slate-300 border border-white/10 rounded">
              Sign In
            </Link>
            <Link href="/signup" onClick={onClose} className="block w-full py-2 text-center font-semibold bg-gold text-black rounded">
              Get Started
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-surface">
      <header className="fixed top-0 inset-x-0 z-50 bg-surface border-b border-white/10">
        <div className="max-w-7xl mx-auto px-6 h-14 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <Logo />
            <span className="font-bold text-white">Dream<span className="text-gold">Bees</span></span>
          </Link>

          <nav className="hidden lg:flex items-center gap-6">
            <Link href="/explore" className="text-sm text-slate-300 hover:text-white">
              Explore
            </Link>
            <Link href="/pricing" className="text-sm text-slate-300 hover:text-white">
              Pricing
            </Link>
            <Link href="https://docs.dreambeesart.com" className="text-sm text-slate-300 hover:text-white">
              Docs
            </Link>
            <div className="h-4 w-px bg-white/10 mx-2" />
            <Link href="/login" className="text-sm text-slate-300 hover:text-white">
              Sign In
            </Link>
            <Link href="/signup" className="px-5 py-2 text-sm font-semibold bg-gold text-black rounded">
              Get Started
            </Link>
          </nav>

          <button onClick={() => setMobileMenuOpen(true)} className="lg:hidden p-2 text-slate-400">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
        </div>
      </header>

      <MobileMenu isOpen={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)} />

      <main className="flex-1 pt-14">
        {children}
      </main>

      <footer className="border-t border-white/10 bg-surface py-12">
        <div className="max-w-6xl mx-auto px-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-8">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <Logo />
                <span className="font-bold text-white">DreamBeesArt</span>
              </div>
              <p className="text-sm text-slate-400 mb-4">
                Bullish on art. Building digital identities. WAGMI.
              </p>
            </div>
            
            <div>
              <h4 className="font-semibold text-white mb-3">Product</h4>
              <ul className="space-y-2 text-sm text-slate-400">
                <li><Link href="/explore">Explore</Link></li>
                <li><Link href="/pricing">Pricing</Link></li>
              </ul>
            </div>
            
            <div>
              <h4 className="font-semibold text-white mb-3">Resources</h4>
              <ul className="space-y-2 text-sm text-slate-400">
                <li><Link href="https://docs.dreambeesart.com">Docs</Link></li>
                <li><Link href="/blog">Blog</Link></li>
              </ul>
            </div>
            
            <div>
              <h4 className="font-semibold text-white mb-3">Company</h4>
              <ul className="space-y-2 text-sm text-slate-400">
                <li><Link href="/about">About</Link></li>
                <li><Link href="/contact">Contact</Link></li>
              </ul>
            </div>
          </div>
          
          <div className="pt-6 border-t border-white/10 text-sm text-slate-500 text-center">
            © {new Date().getFullYear()} DreamBeesArt. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}
