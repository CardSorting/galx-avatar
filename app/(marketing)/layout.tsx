'use client';

import Link from 'next/link';
import { motion, useScroll, useTransform, AnimatePresence } from 'framer-motion';
import { useState, useEffect } from 'react';
import { AnimatedBeeLogo } from '@/components/ui/SVGComponents';

// Animated logo bee icon
function AnimatedLogo() {
  return (
    <motion.div 
      className="relative w-11 h-11 rounded-xl bg-gradient-to-br from-gold-400/20 via-amber-500/20 to-orange-500/20 backdrop-blur-sm border border-gold/30 flex items-center justify-center shadow-lg shadow-gold/20"
      whileHover={{ scale: 1.05, rotate: 5 }}
      whileTap={{ scale: 0.95 }}
    >
      {/* Inner glow */}
      <div className="absolute inset-0 rounded-xl bg-gradient-to-t from-black/30 to-white/10" />
      {/* Outer glow on hover */}
      <motion.div 
        className="absolute -inset-1 rounded-xl bg-gradient-to-br from-gold-400 to-orange-500 blur-xl opacity-0 group-hover:opacity-50 transition-opacity duration-500"
      />
      {/* Animated bee SVG */}
      <div className="relative z-10">
        <AnimatedBeeLogo className="w-8 h-8" />
      </div>
    </motion.div>
  );
}

// Magnetic nav link with hover effect
function NavLink({ href, label }: { href: string; label: string }) {
  return (
    <Link 
      href={href} 
      className="relative px-4 py-2.5 text-sm font-medium text-slate-300 hover:text-white transition-all group rounded-lg"
    >
      <span className="relative z-10 flex items-center gap-2">
        {label}
        <motion.svg 
          className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity"
          fill="none" 
          viewBox="0 0 24 24" 
          stroke="currentColor"
          strokeWidth={2.5}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
        </motion.svg>
      </span>
      {/* Background glow on hover */}
      <motion.div 
        className="absolute inset-0 bg-gradient-to-r from-gold/10 via-gold/5 to-transparent rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-300"
        whileHover={{ scale: 1.05 }}
      />
      {/* Animated underline */}
      <motion.div 
        className="absolute bottom-0 left-1/2 -translate-x-1/2 h-0.5 bg-gradient-to-r from-transparent via-gold to-transparent rounded-full"
        initial={{ width: 0 }}
        whileHover={{ width: "80%" }}
        transition={{ duration: 0.3 }}
      />
      {/* Shimmer effect */}
      <motion.div
        className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent rounded-lg"
        initial={{ x: "-100%" }}
        whileHover={{ x: "100%" }}
        transition={{ duration: 0.6, ease: "easeInOut" }}
      />
    </Link>
  );
}

// Mobile menu
function MobileMenu({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden"
          />
          
          {/* Menu */}
          <motion.div
            initial={{ opacity: 0, x: '100%' }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 300 }}
            className="fixed top-0 right-0 bottom-0 w-72 bg-surface-50/95 backdrop-blur-2xl border-l border-white/10 z-50 lg:hidden shadow-2xl"
          >
            {/* Background decoration */}
            <div className="absolute inset-0 opacity-5 pointer-events-none">
              <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-gold to-orange-500 rounded-full blur-3xl" />
            </div>
            
            <div className="p-6 relative">
              <motion.button 
                onClick={onClose} 
                className="absolute top-6 right-6 text-slate-400 hover:text-white transition-colors p-2 rounded-lg hover:bg-white/5"
                whileHover={{ scale: 1.1, rotate: 90 }}
                whileTap={{ scale: 0.9 }}
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </motion.button>
              
              {/* Logo in menu */}
              <div className="flex items-center gap-3 mb-8 mt-4">
                <AnimatedLogo />
                <div className="flex flex-col">
                  <span className="font-display font-bold text-lg text-white leading-none">
                    Dream<span className="gradient-text-gold">Bees</span>
                  </span>
                  <span className="text-[10px] text-slate-500 tracking-widest uppercase">Art Studio</span>
                </div>
              </div>
              
              <nav className="mt-8 space-y-2">
                {[
                  { label: 'Explore', href: '/explore', icon: '🌍' },
                  { label: 'Pricing', href: '/pricing', icon: '💎' },
                  { label: 'Docs', href: 'https://docs.dreambeesart.com', icon: '📚' },
                ].map((item, i) => (
                  <motion.div
                    key={item.label}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.1 }}
                  >
                    <Link
                      href={item.href}
                      onClick={onClose}
                      className="flex items-center gap-3 px-4 py-3 text-slate-300 hover:text-white hover:bg-gradient-to-r hover:from-gold/10 hover:to-violet/10 rounded-xl transition-all group border border-transparent hover:border-gold/20"
                    >
                      <span className="text-xl group-hover:scale-110 transition-transform">{item.icon}</span>
                      <span className="font-medium">{item.label}</span>
                      <motion.svg 
                        className="w-4 h-4 ml-auto opacity-0 group-hover:opacity-100 transition-opacity"
                        fill="none" 
                        viewBox="0 0 24 24" 
                        stroke="currentColor"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </motion.svg>
                    </Link>
                  </motion.div>
                ))}
              </nav>
              
              <div className="mt-8 space-y-3">
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                >
                  <Link
                    href="/login"
                    onClick={onClose}
                    className="block w-full py-3 text-center text-slate-300 hover:text-white border border-white/10 hover:border-gold/30 rounded-xl transition-all hover:bg-white/5"
                  >
                    Sign In
                  </Link>
                </motion.div>
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4 }}
                >
                  <Link
                    href="/signup"
                    onClick={onClose}
                    className="relative block w-full py-3 text-center font-semibold bg-gradient-to-r from-gold-400 via-amber-500 to-orange-500 text-black rounded-xl overflow-hidden group"
                  >
                    <motion.div
                      className="absolute inset-0 bg-gradient-to-r from-gold-300 via-amber-400 to-orange-400"
                      initial={{ x: '-100%' }}
                      whileHover={{ x: '100%' }}
                      transition={{ duration: 0.5 }}
                    />
                    <span className="relative">Get Started Free</span>
                  </Link>
                </motion.div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

export default function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { scrollY } = useScroll();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [hasScrolled, setHasScrolled] = useState(false);
  
  // Transform values for header
  const headerBg = useTransform(
    scrollY, 
    [0, 100], 
    ['rgba(5, 5, 8, 0)', 'rgba(5, 5, 8, 0.85)']
  );
  const headerBlur = useTransform(scrollY, [0, 100], [0, 20]);
  const headerBorder = useTransform(
    scrollY, 
    [0, 100], 
    ['rgba(255, 215, 0, 0)', 'rgba(255, 215, 0, 0.1)']
  );

  useEffect(() => {
    const unsubscribe = scrollY.on('change', (latest) => {
      setHasScrolled(latest > 50);
    });
    return () => unsubscribe();
  }, [scrollY]);

  return (
    <div className="min-h-screen flex flex-col bg-surface">
      {/* Premium Navigation */}
      <motion.header 
        className="fixed top-0 inset-x-0 z-50"
        style={{ 
          backgroundColor: headerBg,
          backdropFilter: `blur(${headerBlur}px)`,
          borderBottom: '1px solid',
          borderColor: headerBorder,
        }}
      >
        {/* Animated top gradient line */}
        <motion.div 
          className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-gold/50 to-transparent"
          initial={{ opacity: 0, scaleX: 0 }}
          animate={{ 
            opacity: hasScrolled ? 1 : 0,
            scaleX: hasScrolled ? 1 : 0,
          }}
          transition={{ duration: 0.5 }}
        />
        
        {/* Subtle background pattern */}
        <div className="absolute inset-0 opacity-[0.02] pointer-events-none">
          <div 
            className="absolute inset-0"
            style={{
              backgroundImage: `
                linear-gradient(90deg, transparent 0%, rgba(255, 215, 0, 0.1) 50%, transparent 100%),
                repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(255, 215, 0, 0.03) 2px, rgba(255, 215, 0, 0.03) 4px)
              `,
            }}
          />
        </div>
        
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between relative">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-3 group relative">
            <AnimatedLogo />
            <div className="flex flex-col">
              <motion.span 
                className="font-display font-bold text-xl text-white leading-none"
                whileHover={{ x: 2 }}
                transition={{ type: "spring", stiffness: 400 }}
              >
                Dream<span className="gradient-text-gold">Bees</span>
              </motion.span>
              <motion.span 
                className="text-[10px] text-slate-500 tracking-widest uppercase"
                initial={{ opacity: 0.7 }}
                whileHover={{ opacity: 1, color: "#FFD700" }}
              >
                Art Studio
              </motion.span>
            </div>
            {/* Hover glow effect */}
            <motion.div
              className="absolute -inset-2 bg-gradient-to-r from-gold/20 to-orange-500/20 rounded-xl blur-xl opacity-0 group-hover:opacity-50 transition-opacity duration-500 -z-10"
            />
          </Link>

          {/* Desktop Nav links */}
          <nav className="hidden lg:flex items-center gap-2">
            <NavLink href="/explore" label="Explore" />
            <NavLink href="/pricing" label="Pricing" />
            <NavLink href="https://docs.dreambeesart.com" label="Docs" />
            
            {/* Decorative divider */}
            <div className="h-6 w-px bg-gradient-to-b from-transparent via-white/10 to-transparent mx-2" />
            
            {/* AI Badge */}
            <motion.div
              className="hidden xl:flex items-center gap-2 px-3 py-1.5 bg-gradient-to-r from-gold/10 to-violet/10 border border-gold/20 rounded-lg backdrop-blur-sm"
              whileHover={{ scale: 1.05 }}
            >
              <div className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-gold opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-gold" />
              </div>
              <span className="text-xs font-medium text-slate-300">AI Powered</span>
            </motion.div>
          </nav>

          {/* Auth buttons */}
          <div className="hidden lg:flex items-center gap-3">
            <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
              <Link
                href="/login"
                className="relative px-5 py-2.5 text-sm font-medium text-slate-300 hover:text-white transition-colors group rounded-lg"
              >
                <motion.div
                  className="absolute inset-0 bg-white/5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity"
                />
                <span className="relative">Sign In</span>
              </Link>
            </motion.div>
            
            <motion.div 
              whileHover={{ scale: 1.05 }} 
              whileTap={{ scale: 0.95 }}
              className="relative"
            >
              {/* Outer glow */}
              <motion.div
                className="absolute -inset-1 bg-gradient-to-r from-gold-400 via-amber-500 to-orange-500 rounded-xl blur-md opacity-50 group-hover:opacity-75 transition-opacity"
                animate={{
                  opacity: [0.5, 0.7, 0.5],
                }}
                transition={{
                  duration: 2,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
              />
              
              <Link
                href="/signup"
                className="relative px-6 py-2.5 text-sm font-semibold rounded-xl overflow-hidden group"
              >
                {/* Gradient background */}
                <div className="absolute inset-0 bg-gradient-to-r from-gold-400 via-amber-500 to-orange-500" />
                {/* Animated gradient */}
                <motion.div
                  className="absolute inset-0 bg-gradient-to-r from-gold-300 via-amber-400 to-orange-400"
                  animate={{
                    opacity: [0, 1, 0],
                  }}
                  transition={{
                    duration: 3,
                    repeat: Infinity,
                    ease: "easeInOut",
                  }}
                />
                {/* Shimmer effect */}
                <motion.div
                  className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent"
                  animate={{
                    x: ['-100%', '100%'],
                  }}
                  transition={{
                    duration: 2,
                    repeat: Infinity,
                    repeatDelay: 1,
                    ease: "easeInOut",
                  }}
                />
                {/* Hover overlay */}
                <div className="absolute inset-0 bg-gradient-to-r from-gold-300 via-amber-400 to-orange-400 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                <span className="relative text-black flex items-center gap-2 font-bold">
                  Get Started
                  <motion.svg 
                    className="w-4 h-4" 
                    viewBox="0 0 24 24" 
                    fill="none" 
                    stroke="currentColor" 
                    strokeWidth={2.5}
                    animate={{ x: [0, 4, 0] }}
                    transition={{ duration: 1.5, repeat: Infinity }}
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
                  </motion.svg>
                </span>
              </Link>
            </motion.div>
          </div>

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
      </motion.header>

      {/* Mobile Menu */}
      <MobileMenu isOpen={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)} />

      {/* Main content */}
      <main className="flex-1">
        {children}
      </main>

      {/* Premium Footer */}
      <footer className="relative border-t border-white/[0.04] bg-surface overflow-hidden">
        {/* Background decorations */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute bottom-0 left-1/4 w-[600px] h-[600px] bg-gold/[0.02] rounded-full blur-[100px]" />
          <div className="absolute bottom-0 right-1/4 w-[400px] h-[400px] bg-violet/[0.02] rounded-full blur-[80px]" />
        </div>
        
        <div className="max-w-7xl mx-auto px-6 py-20 relative">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-8 lg:gap-12">
            {/* Brand */}
            <div className="col-span-2">
              <Link href="/" className="flex items-center gap-3 mb-6 group">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-gold-400 via-amber-500 to-orange-500 flex items-center justify-center shadow-lg shadow-gold/20 group-hover:shadow-gold/40 transition-shadow">
                  <span className="text-xl">🐝</span>
                </div>
                <div>
                  <span className="font-display font-bold text-xl text-white block">DreamBeesArt</span>
                  <span className="text-xs text-slate-500">AI Avatar Creation</span>
                </div>
              </Link>
              <p className="text-slate-400 mb-8 max-w-xs leading-relaxed">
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
                  <motion.a 
                    key={i}
                    href={social.href}
                    aria-label={social.label}
                    className="w-10 h-10 rounded-lg bg-white/[0.03] border border-white/[0.06] flex items-center justify-center text-slate-400 hover:text-gold hover:border-gold/30 hover:bg-gold/5 transition-all"
                    whileHover={{ scale: 1.05, y: -2 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">{social.icon}</svg>
                  </motion.a>
                ))}
              </div>
            </div>

            {/* Product */}
            <div>
              <h4 className="font-semibold text-white mb-5 flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-gold" />
                Product
              </h4>
              <ul className="space-y-3">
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
              <h4 className="font-semibold text-white mb-5 flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-accent" />
                Resources
              </h4>
              <ul className="space-y-3">
                {['Documentation', 'API Reference', 'Blog', 'Community'].map((item) => (
                  <li key={item}>
                    <Link href={`/${item.toLowerCase().replace(' ', '-')}`} className="text-sm text-slate-400 hover:text-accent transition-colors">
                      {item}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Company */}
            <div>
              <h4 className="font-semibold text-white mb-5 flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-violet" />
                Company
              </h4>
              <ul className="space-y-3">
                {['About', 'Privacy', 'Terms', 'Contact'].map((item) => (
                  <li key={item}>
                    <Link href={`/${item.toLowerCase()}`} className="text-sm text-slate-400 hover:text-violet transition-colors">
                      {item}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Divider */}
          <div className="mt-16 mb-8 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />

          {/* Bottom bar */}
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <p className="text-sm text-slate-500">
                © {new Date().getFullYear()} DreamBeesArt. All rights reserved.
              </p>
              <span className="hidden md:inline-block w-1 h-1 rounded-full bg-slate-700" />
              <p className="hidden md:block text-sm text-slate-500">
                Made with 🐝 for creators worldwide
              </p>
            </div>
            
            {/* Status indicator */}
            <motion.div 
              className="flex items-center gap-2 px-4 py-2 bg-emerald-500/10 border border-emerald-500/20 rounded-full"
              animate={{ scale: [1, 1.02, 1] }}
              transition={{ duration: 2, repeat: Infinity }}
            >
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
              </span>
              <span className="text-xs text-emerald-400 font-medium">All systems operational</span>
            </motion.div>
          </div>
        </div>
      </footer>
    </div>
  );
}
