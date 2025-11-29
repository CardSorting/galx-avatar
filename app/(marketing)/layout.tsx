'use client';

import Link from 'next/link';
import { useState, useEffect } from 'react';

// Simple logo component
function Logo() {
  return (
    <div className="w-11 h-11 rounded-xl bg-gold flex items-center justify-center">
      <span className="text-xl">🐝</span>
    </div>
  );
}

// Simple nav link
function NavLink({ href, label }: { href: string; label: string }) {
  return (
    <Link 
      href={href} 
      className="px-4 py-2 text-sm font-medium text-slate-300 hover:text-white transition-colors"
    >
      {label}
    </Link>
  );
}

// Mobile menu
function MobileMenu({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  if (!isOpen) return null;

  return (
    <>
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/80 z-40 lg:hidden"
      />
      
      <div className="fixed top-0 right-0 bottom-0 w-72 bg-surface border-l border-white/10 z-50 lg:hidden">
        <div className="p-6 relative">
          <button 
            onClick={onClose} 
            className="absolute top-6 right-6 text-slate-400 hover:text-white p-2"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
          
          <div className="flex items-center gap-3 mb-8 mt-4">
            <Logo />
            <div className="flex flex-col">
              <span className="font-display font-bold text-lg text-white">
                Dream<span className="text-gold">Bees</span>
              </span>
              <span className="text-xs text-slate-500 uppercase">Art Studio</span>
            </div>
          </div>
          
          <nav className="mt-8 space-y-2">
            {[
              { label: 'Explore', href: '/explore' },
              { label: 'Pricing', href: '/pricing' },
              { label: 'Docs', href: 'https://docs.dreambeesart.com' },
            ].map((item) => (
              <Link
                key={item.label}
                href={item.href}
                onClick={onClose}
                className="block px-4 py-3 text-slate-300 hover:text-white hover:bg-surface-50 rounded-lg transition-colors"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          
          <div className="mt-8 space-y-3">
            <Link
              href="/login"
              onClick={onClose}
              className="block w-full py-3 text-center text-slate-300 hover:text-white border border-white/10 rounded-lg transition-colors hover:border-white/20"
            >
              Sign In
            </Link>
            <Link
              href="/signup"
              onClick={onClose}
              className="block w-full py-3 text-center font-semibold bg-gold text-black rounded-lg hover:bg-gold/90 transition-colors"
            >
              Get Started Free
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}

export default function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [hasScrolled, setHasScrolled] = useState(false);
  
  useEffect(() => {
    const handleScroll = () => {
      setHasScrolled(window.scrollY > 50);
    };
    
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-surface">
      {/* Navigation */}
      <header 
        className={`fixed top-0 inset-x-0 z-50 transition-colors ${
          hasScrolled ? 'bg-surface/95 border-b border-white/10' : 'bg-surface'
        }`}
      >
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-3">
            <Logo />
            <div className="flex flex-col">
              <span className="font-display font-bold text-lg text-white">
                Dream<span className="text-gold">Bees</span>
              </span>
              <span className="text-xs text-slate-500 uppercase">Art Studio</span>
            </div>
          </Link>

          {/* Desktop Nav links */}
          <nav className="hidden lg:flex items-center gap-6">
            <NavLink href="/explore" label="Explore" />
            <NavLink href="/pricing" label="Pricing" />
            <NavLink href="https://docs.dreambeesart.com" label="Docs" />
            
            <div className="h-6 w-px bg-white/10 mx-2" />
            
            <Link
              href="/login"
              className="px-5 py-2 text-sm font-medium text-slate-300 hover:text-white transition-colors"
            >
              Sign In
            </Link>
            
            <Link
              href="/signup"
              className="px-6 py-2 text-sm font-semibold bg-gold text-black rounded-lg hover:bg-gold/90 transition-colors"
            >
              Get Started
            </Link>
          </nav>

          {/* Mobile menu button */}
          <button 
            onClick={() => setMobileMenuOpen(true)}
            className="lg:hidden p-2 text-slate-400 hover:text-white"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
        </div>
      </header>

      {/* Mobile Menu */}
      <MobileMenu isOpen={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)} />

      {/* Main content */}
      <main className="flex-1 pt-16">
        {children}
      </main>

      {/* Footer */}
      <footer className="border-t border-white/10 bg-surface">
        <div className="max-w-7xl mx-auto px-6 py-12">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-8">
            {/* Brand */}
            <div className="col-span-2">
              <Link href="/" className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-lg bg-gold flex items-center justify-center">
                  <span className="text-lg">🐝</span>
                </div>
                <div>
                  <span className="font-display font-bold text-lg text-white block">DreamBeesArt</span>
                  <span className="text-xs text-slate-500">AI Avatar Creation</span>
                </div>
              </Link>
              <p className="text-slate-400 mb-6 max-w-xs text-sm">
                Transform imagination into stunning AI avatars. Join the hive of creators shaping the future of digital identity.
              </p>
              
              {/* Social links */}
              <div className="flex items-center gap-3">
                {[
                  { 
                    href: 'https://twitter.com/dreambeesart', 
                    icon: <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>,
                    label: 'Twitter'
                  },
                  { 
                    href: 'https://discord.gg/dreambeesart', 
                    icon: <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03z"/>,
                    label: 'Discord'
                  },
                  { 
                    href: 'https://github.com/dreambeesart', 
                    icon: <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/>,
                    label: 'GitHub'
                  },
                ].map((social, i) => (
                  <a 
                    key={i}
                    href={social.href}
                    aria-label={social.label}
                    className="w-9 h-9 rounded-lg bg-surface-50 border border-white/10 flex items-center justify-center text-slate-400 hover:text-gold hover:border-gold/30 transition-colors"
                  >
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">{social.icon}</svg>
                  </a>
                ))}
              </div>
            </div>

            {/* Product */}
            <div>
              <h4 className="font-semibold text-white mb-4">Product</h4>
              <ul className="space-y-2">
                {['Explore', 'Create', 'Pricing', 'Roadmap'].map((item) => (
                  <li key={item}>
                    <Link href={`/${item.toLowerCase()}`} className="text-sm text-slate-400 hover:text-gold transition-colors">
                      {item}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Resources */}
            <div>
              <h4 className="font-semibold text-white mb-4">Resources</h4>
              <ul className="space-y-2">
                {['Documentation', 'API Reference', 'Blog', 'Community'].map((item) => (
                  <li key={item}>
                    <Link href={`/${item.toLowerCase().replace(' ', '-')}`} className="text-sm text-slate-400 hover:text-gold transition-colors">
                      {item}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Company */}
            <div>
              <h4 className="font-semibold text-white mb-4">Company</h4>
              <ul className="space-y-2">
                {['About', 'Privacy', 'Terms', 'Contact'].map((item) => (
                  <li key={item}>
                    <Link href={`/${item.toLowerCase()}`} className="text-sm text-slate-400 hover:text-gold transition-colors">
                      {item}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Divider */}
          <div className="mt-8 mb-6 h-px bg-white/10" />

          {/* Bottom bar */}
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-sm text-slate-500">
              © {new Date().getFullYear()} DreamBeesArt. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
