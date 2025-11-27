'use client';

import Link from 'next/link';
import { motion, useScroll, useTransform, useMotionValue, useSpring, AnimatePresence } from 'framer-motion';
import { useEffect, useRef, useState, useCallback } from 'react';
import { AnimatedBeeLogo, AIGenerationIcon, GeometricShapes, FloatingParticlesSVG, WavePattern } from '@/components/ui/SVGComponents';

// ============================================================================
// ANIMATION VARIANTS
// ============================================================================

const fadeInUp = {
  initial: { opacity: 0, y: 40, filter: 'blur(10px)' },
  animate: { opacity: 1, y: 0, filter: 'blur(0px)' },
};

const fadeInScale = {
  initial: { opacity: 0, scale: 0.9, filter: 'blur(8px)' },
  animate: { opacity: 1, scale: 1, filter: 'blur(0px)' },
};

const staggerContainer = {
  animate: {
    transition: {
      staggerChildren: 0.1,
      delayChildren: 0.2,
    },
  },
};

// ============================================================================
// BACKGROUND EFFECTS
// ============================================================================

// Animated aurora blobs
function AuroraBackground() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {/* Primary gold aurora */}
      <motion.div
        className="absolute w-[800px] h-[800px] rounded-full opacity-30"
        style={{
          background: 'radial-gradient(circle, rgba(255, 215, 0, 0.3) 0%, rgba(255, 165, 0, 0.1) 40%, transparent 70%)',
          left: '10%',
          top: '-20%',
        }}
        animate={{
          scale: [1, 1.2, 1],
          x: [0, 50, 0],
          y: [0, 30, 0],
        }}
        transition={{ duration: 20, repeat: Infinity, ease: 'easeInOut' }}
      />
      
      {/* Secondary violet aurora */}
      <motion.div
        className="absolute w-[600px] h-[600px] rounded-full opacity-20"
        style={{
          background: 'radial-gradient(circle, rgba(139, 92, 246, 0.3) 0%, rgba(139, 92, 246, 0.05) 50%, transparent 70%)',
          right: '-10%',
          top: '30%',
        }}
        animate={{
          scale: [1, 1.15, 1],
          x: [0, -30, 0],
          y: [0, 50, 0],
        }}
        transition={{ duration: 25, repeat: Infinity, ease: 'easeInOut', delay: 2 }}
      />
      
      {/* Tertiary cyan aurora */}
      <motion.div
        className="absolute w-[500px] h-[500px] rounded-full opacity-15"
        style={{
          background: 'radial-gradient(circle, rgba(0, 240, 255, 0.25) 0%, transparent 60%)',
          left: '30%',
          bottom: '-10%',
        }}
        animate={{
          scale: [1, 1.3, 1],
          rotate: [0, 10, 0],
        }}
        transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut', delay: 5 }}
      />
    </div>
  );
}

// Floating particles with varying sizes and colors
const particleConfig = [
  { left: 12, top: 8, size: 3, color: '#FFD700', delay: 0 },
  { left: 87, top: 23, size: 2, color: '#8B5CF6', delay: 0.5 },
  { left: 34, top: 67, size: 4, color: '#00f0ff', delay: 1 },
  { left: 56, top: 12, size: 2, color: '#FFD700', delay: 1.5 },
  { left: 78, top: 89, size: 3, color: '#8B5CF6', delay: 2 },
  { left: 23, top: 45, size: 2, color: '#FFD700', delay: 0.3 },
  { left: 91, top: 56, size: 3, color: '#00f0ff', delay: 0.8 },
  { left: 45, top: 78, size: 2, color: '#8B5CF6', delay: 1.2 },
  { left: 67, top: 34, size: 4, color: '#FFD700', delay: 1.7 },
  { left: 15, top: 91, size: 2, color: '#00f0ff', delay: 2.2 },
  { left: 82, top: 15, size: 3, color: '#FFD700', delay: 0.6 },
  { left: 38, top: 82, size: 2, color: '#8B5CF6', delay: 1.1 },
];

function FloatingParticles() {
  const [mounted, setMounted] = useState(false);
  
  useEffect(() => {
    setMounted(true);
  }, []);
  
  if (!mounted) return null;
  
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {particleConfig.map((p, i) => (
        <motion.div
          key={i}
          className="absolute rounded-full"
          style={{
            left: `${p.left}%`,
            top: `${p.top}%`,
            width: p.size,
            height: p.size,
            background: p.color,
            boxShadow: `0 0 ${p.size * 4}px ${p.color}`,
          }}
          animate={{
            y: [0, -40, 0],
            opacity: [0.3, 1, 0.3],
            scale: [1, 1.5, 1],
          }}
          transition={{
            duration: 4 + (i % 3),
            repeat: Infinity,
            delay: p.delay,
            ease: 'easeInOut',
          }}
        />
      ))}
    </div>
  );
}

// Noise texture overlay
function NoiseOverlay() {
  return (
    <div 
      className="absolute inset-0 opacity-[0.015] pointer-events-none mix-blend-overlay"
      style={{
        backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")`,
      }}
    />
  );
}

// Grid pattern background
function GridPattern() {
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      <div 
        className="absolute inset-0 opacity-[0.02]"
        style={{
          backgroundImage: `
            linear-gradient(rgba(255, 215, 0, 0.3) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255, 215, 0, 0.3) 1px, transparent 1px)
          `,
          backgroundSize: '60px 60px',
        }}
      />
      {/* Radial fade mask */}
      <div 
        className="absolute inset-0"
        style={{
          background: 'radial-gradient(ellipse 80% 60% at 50% 50%, transparent 0%, #050508 70%)',
        }}
      />
    </div>
  );
}

// Interactive spotlight that follows cursor
function SpotlightEffect() {
  const spotlightX = useMotionValue(0);
  const spotlightY = useMotionValue(0);
  
  const springConfig = { damping: 50, stiffness: 200 };
  const spotlightXSpring = useSpring(spotlightX, springConfig);
  const spotlightYSpring = useSpring(spotlightY, springConfig);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      const { clientX, clientY } = e;
      const { innerWidth, innerHeight } = window;
      spotlightX.set((clientX / innerWidth) * 100);
      spotlightY.set((clientY / innerHeight) * 100);
    };
    
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [spotlightX, spotlightY]);

  return (
    <motion.div
      className="fixed inset-0 pointer-events-none z-0 hidden lg:block"
      style={{
        background: `radial-gradient(800px circle at ${spotlightXSpring}% ${spotlightYSpring}%, rgba(255, 215, 0, 0.04), transparent 50%)`,
      }}
    />
  );
}

// ============================================================================
// HERO SECTION COMPONENTS
// ============================================================================

// Animated badge with pulse effect
function HeroBadge() {
  return (
    <motion.div variants={fadeInUp} className="mb-8">
      <motion.div 
        className="inline-flex items-center gap-3 px-5 py-2.5 bg-gradient-to-r from-gold/10 to-violet/10 backdrop-blur-xl border border-gold/20 rounded-full relative overflow-hidden"
        whileHover={{ scale: 1.02, borderColor: 'rgba(255, 215, 0, 0.4)' }}
      >
        {/* Background pattern */}
        <div className="absolute inset-0 opacity-10">
          <GeometricShapes className="w-full h-full" />
        </div>
        
        <span className="relative flex h-2.5 w-2.5 z-10">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-gold opacity-75" />
          <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-gold" />
        </span>
        <span className="text-slate-400 text-sm z-10">Powered by</span>
        <span className="text-white font-semibold text-sm z-10">Google Gemini 2.5 Flash</span>
        <motion.div
          className="relative z-10"
          animate={{ rotate: [0, 10, -10, 0] }}
          transition={{ duration: 2, repeat: Infinity }}
        >
          <svg className="w-5 h-5 text-gold" fill="currentColor" viewBox="0 0 20 20">
            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
          </svg>
        </motion.div>
      </motion.div>
    </motion.div>
  );
}

// Main headline with gradient animation
function HeroHeadline() {
  return (
    <motion.div variants={fadeInUp} className="mb-8">
      <h1 className="text-5xl sm:text-6xl md:text-7xl lg:text-8xl xl:text-9xl font-display font-black leading-[0.95] tracking-tight">
        <motion.span 
          className="block text-white"
          initial={{ opacity: 0, x: -50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        >
          Dream It.
        </motion.span>
        <motion.span 
          className="block mt-1"
          initial={{ opacity: 0, x: 50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
        >
          <span className="gradient-text-gold text-glow-gold">Create It.</span>
        </motion.span>
        <motion.span 
          className="block text-white mt-1"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
        >
          Own It.
        </motion.span>
      </h1>
    </motion.div>
  );
}

// Subheadline with typing effect style
function HeroSubheadline() {
  return (
    <motion.p 
      variants={fadeInUp}
      className="text-lg sm:text-xl md:text-2xl text-slate-400 mb-12 max-w-3xl mx-auto leading-relaxed"
    >
      Transform your imagination into{' '}
      <span className="text-white font-medium">stunning AI avatars</span>{' '}
      with the power of Gemini.{' '}
      <span className="gradient-text-gold font-medium">Join the hive</span>{' '}
      of creators crafting the future of digital identity.
    </motion.p>
  );
}

// CTA buttons with premium animations
function HeroCTAs() {
  return (
    <motion.div 
      variants={fadeInUp}
      className="flex flex-col sm:flex-row items-center justify-center gap-4"
    >
      {/* Primary CTA */}
      <motion.div 
        whileHover={{ scale: 1.02 }} 
        whileTap={{ scale: 0.98 }}
        className="relative group"
      >
        {/* Glow effect */}
        <div className="absolute -inset-1 bg-gradient-to-r from-gold via-amber-500 to-orange-500 rounded-2xl blur-xl opacity-50 group-hover:opacity-75 transition-opacity duration-500" />
        
        <Link
          href="/signup"
          className="relative inline-flex items-center gap-3 px-10 py-5 overflow-hidden rounded-2xl font-bold text-lg"
        >
          {/* Animated gradient background */}
          <div className="absolute inset-0 bg-gradient-to-r from-gold via-amber-500 to-orange-500 animate-gradient-x bg-[length:200%_100%]" />
          
          {/* Shimmer effect */}
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent translate-x-[-200%] group-hover:translate-x-[200%] transition-transform duration-1000" />
          
          {/* Hover overlay */}
          <div className="absolute inset-0 bg-gradient-to-r from-gold-300 via-amber-400 to-orange-400 opacity-0 group-hover:opacity-100 transition-opacity" />
          
          <span className="relative text-black flex items-center gap-2">
            <span>Start Creating Free</span>
            <motion.svg 
              className="w-5 h-5" 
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
      
      {/* Secondary CTA */}
      <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
        <Link
          href="/explore"
          className="group inline-flex items-center gap-3 px-10 py-5 bg-white/[0.03] border border-white/10 text-white font-semibold rounded-2xl hover:bg-white/[0.06] hover:border-gold/20 transition-all text-lg backdrop-blur-sm"
        >
          <span className="text-xl group-hover:scale-110 transition-transform">🌍</span>
          <span>Explore Gallery</span>
        </Link>
      </motion.div>
    </motion.div>
  );
}

// Animated stats counter
function AnimatedCounter({ value, label, suffix = '' }: { value: number; label: string; suffix?: string }) {
  const [count, setCount] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !isVisible) {
          setIsVisible(true);
        }
      },
      { threshold: 0.5 }
    );

    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [isVisible]);

  useEffect(() => {
    if (!isVisible) return;
    
    const duration = 2500;
    const steps = 80;
    const stepValue = value / steps;
    let current = 0;

    const timer = setInterval(() => {
      current += stepValue;
      if (current >= value) {
        setCount(value);
        clearInterval(timer);
      } else {
        setCount(Math.floor(current));
      }
    }, duration / steps);

    return () => clearInterval(timer);
  }, [isVisible, value]);

  return (
    <div ref={ref} className="text-center group">
      <motion.div 
        className="text-4xl md:text-5xl lg:text-6xl font-display font-black"
        whileHover={{ scale: 1.05 }}
      >
        <span className="gradient-text-gold text-glow-gold">{count.toLocaleString()}{suffix}</span>
      </motion.div>
      <div className="text-sm text-slate-500 mt-2 group-hover:text-slate-400 transition-colors">{label}</div>
    </div>
  );
}

// Avatar showcase cards
function AvatarShowcase() {
  const avatarStyles = [
    { gradient: 'from-violet-500 via-purple-500 to-fuchsia-500', delay: 0, rotate: -6 },
    { gradient: 'from-cyan-400 via-blue-500 to-indigo-500', delay: 0.1, rotate: -3 },
    { gradient: 'from-gold via-amber-500 to-orange-500', delay: 0.2, rotate: 0, featured: true },
    { gradient: 'from-pink-400 via-rose-500 to-red-500', delay: 0.3, rotate: 3 },
    { gradient: 'from-emerald-400 via-teal-500 to-cyan-500', delay: 0.4, rotate: 6 },
  ];

  return (
    <div className="relative flex items-center justify-center gap-3 md:gap-4 py-8 perspective-1000">
      {/* Background glow */}
      <div className="absolute inset-0 bg-gradient-radial from-gold/10 via-transparent to-transparent blur-3xl" />
      
      {avatarStyles.map((style, i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0, y: 60, rotateY: -20 }}
          animate={{ opacity: 1, y: 0, rotateY: 0 }}
          transition={{ delay: 1 + style.delay, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          whileHover={{ y: -15, scale: 1.08, rotateY: 5, zIndex: 10 }}
          className={`
            relative rounded-2xl overflow-hidden cursor-pointer preserve-3d
            ${style.featured 
              ? 'w-28 h-28 md:w-40 md:h-40 z-10' 
              : 'w-20 h-20 md:w-28 md:h-28'
            }
          `}
          style={{
            transform: `rotate(${style.rotate}deg)`,
          }}
        >
          {/* Gradient background */}
          <div className={`absolute inset-0 bg-gradient-to-br ${style.gradient}`} />
          
          {/* Inner overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-white/20" />
          
          {/* Border */}
          <div className="absolute inset-0 rounded-2xl border border-white/20" />
          
          {/* Shimmer effect */}
          <motion.div
            className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent"
            animate={{ x: ['-100%', '200%'] }}
            transition={{ duration: 3, repeat: Infinity, repeatDelay: 2 + i }}
          />
          
          {/* Avatar silhouette placeholder */}
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-3/5 h-3/5 rounded-full bg-black/20 backdrop-blur-sm" />
          </div>
          
          {/* Featured badge */}
          {style.featured && (
            <div className="absolute -top-1 -right-1 w-6 h-6 bg-gold rounded-full flex items-center justify-center shadow-lg">
              <span className="text-xs">✨</span>
            </div>
          )}
        </motion.div>
      ))}
    </div>
  );
}

// ============================================================================
// PROMPT DEMO SECTION
// ============================================================================

function PromptDemo() {
  const prompts = [
    "A mystical forest guardian with glowing amber eyes and ancient runes carved into bark-like skin...",
    "Cyberpunk hacker with neon circuit tattoos and a holographic neural interface visor...",
    "Ethereal water spirit with flowing crystalline form and bioluminescent patterns...",
    "Steampunk inventor with brass goggles, mechanical arm, and a pet clockwork owl...",
    "Cosmic entity formed from swirling nebulas and distant starlight...",
  ];
  
  const [currentPrompt, setCurrentPrompt] = useState(0);
  const [displayText, setDisplayText] = useState('');
  
  useEffect(() => {
    let i = 0;
    const prompt = prompts[currentPrompt];
    setDisplayText('');
    
    const typeInterval = setInterval(() => {
      if (i < prompt.length) {
        setDisplayText(prompt.slice(0, i + 1));
        i++;
      } else {
        clearInterval(typeInterval);
        setTimeout(() => {
          setCurrentPrompt((prev) => (prev + 1) % prompts.length);
        }, 3500);
      }
    }, 35);
    
    return () => clearInterval(typeInterval);
  }, [currentPrompt]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
      className="relative max-w-4xl mx-auto"
    >
      {/* Multi-layer glow */}
      <div className="absolute -inset-4 bg-gradient-to-r from-gold/20 via-violet/20 to-cyan-500/20 rounded-3xl blur-2xl opacity-50" />
      <div className="absolute -inset-1 bg-gradient-to-r from-gold/10 via-violet/10 to-cyan-500/10 rounded-3xl blur-xl" />
      
      {/* Main container */}
      <div className="relative glass-strong rounded-3xl p-8 md:p-10 overflow-hidden">
        {/* Noise texture */}
        <NoiseOverlay />
        
        {/* Header bar */}
        <div className="flex items-center gap-4 mb-8 relative">
          <div className="flex gap-2">
            <motion.div 
              className="w-3.5 h-3.5 rounded-full bg-red-500"
              whileHover={{ scale: 1.2 }}
            />
            <motion.div 
              className="w-3.5 h-3.5 rounded-full bg-amber-500"
              whileHover={{ scale: 1.2 }}
            />
            <motion.div 
              className="w-3.5 h-3.5 rounded-full bg-emerald-500"
              whileHover={{ scale: 1.2 }}
            />
          </div>
          <div className="flex-1 text-center">
            <span className="text-xs font-mono text-slate-500 tracking-wider">DreamBeesArt Studio v2.0</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-gold animate-pulse" />
            <span className="text-xs text-slate-500">AI Connected</span>
          </div>
        </div>
        
        {/* Prompt input area */}
        <div className="relative">
          {/* Gradient accent line */}
          <div className="absolute -left-4 md:-left-6 top-0 bottom-0 w-1.5 bg-gradient-to-b from-gold via-violet to-cyan-500 rounded-full" />
          
          <div className="pl-4 md:pl-6">
            <div className="text-xs text-slate-500 mb-3 uppercase tracking-widest">Your Vision</div>
            <p className="text-lg md:text-2xl text-white/90 leading-relaxed font-light min-h-[4.5rem]">
              {displayText}
              <motion.span
                animate={{ opacity: [1, 0] }}
                transition={{ duration: 0.6, repeat: Infinity }}
                className="inline-block w-0.5 h-6 bg-gold ml-1 align-middle"
              />
            </p>
          </div>
        </div>
        
        {/* Bottom actions */}
        <div className="mt-10 flex items-center justify-between pt-6 border-t border-white/[0.06]">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 text-sm text-slate-400">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
              <span>Ready</span>
            </div>
            <div className="text-xs text-slate-600">Gemini 2.5 Flash</div>
          </div>
          
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className="relative px-8 py-3 rounded-xl overflow-hidden group"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-gold via-amber-500 to-orange-500" />
            <div className="absolute inset-0 bg-gradient-to-r from-gold-300 via-amber-400 to-orange-400 opacity-0 group-hover:opacity-100 transition-opacity" />
            <span className="relative text-black font-bold flex items-center gap-2">
              <span>✨</span>
              <span>Generate</span>
            </span>
          </motion.button>
        </div>
        
        {/* Decorative bee */}
        <motion.div 
          className="absolute top-6 right-8 opacity-10"
          animate={{ rotate: [0, 10, -10, 0] }}
          transition={{ duration: 4, repeat: Infinity }}
        >
          <AnimatedBeeLogo className="w-12 h-12" />
        </motion.div>
      </div>
    </motion.div>
  );
}

// ============================================================================
// FEATURES SECTION
// ============================================================================

function FeatureCard({ 
  icon, 
  title, 
  description, 
  gradient,
  index,
  svgIcon
}: { 
  icon: string; 
  title: string; 
  description: string; 
  gradient: string;
  index: number;
  svgIcon?: React.ReactNode;
}) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [mousePos, setMousePos] = useState({ x: 50, y: 50 });

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setMousePos({ x, y });
  }, []);

  return (
    <motion.div
      ref={cardRef}
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-50px' }}
      transition={{ delay: index * 0.1, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      onMouseMove={handleMouseMove}
      whileHover={{ y: -5 }}
      className="group relative bg-surface-50/80 backdrop-blur-sm border border-white/[0.04] rounded-3xl p-8 overflow-hidden transition-colors hover:border-gold/20"
    >
      {/* Background decorative pattern */}
      <div className="absolute inset-0 opacity-[0.03] pointer-events-none">
        <GeometricShapes className="w-full h-full" />
      </div>
      
      {/* Spotlight effect */}
      <div 
        className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
        style={{
          background: `radial-gradient(600px circle at ${mousePos.x}% ${mousePos.y}%, rgba(255, 215, 0, 0.06), transparent 40%)`,
        }}
      />
      
      {/* Gradient overlay on hover */}
      <div className={`absolute inset-0 bg-gradient-to-br ${gradient} opacity-0 group-hover:opacity-100 transition-opacity duration-500`} />
      
      {/* Content */}
      <div className="relative">
        {/* Icon container */}
        <div className="relative w-16 h-16 mb-6">
          <motion.div 
            className={`absolute inset-0 bg-gradient-to-br ${gradient.replace('from-', 'from-').replace('/5', '/40').replace('/10', '/60')} rounded-2xl blur-xl opacity-0 group-hover:opacity-60 transition-opacity`}
          />
          <div className="relative w-full h-full rounded-2xl bg-surface-100 border border-white/[0.06] flex items-center justify-center group-hover:scale-110 group-hover:border-gold/20 transition-all duration-300">
            {svgIcon || <span className="text-3xl">{icon}</span>}
          </div>
        </div>
        
        <h3 className="text-xl font-bold text-white mb-3 group-hover:text-gold transition-colors">{title}</h3>
        <p className="text-slate-400 leading-relaxed group-hover:text-slate-300 transition-colors">{description}</p>
      </div>
    </motion.div>
  );
}

const features = [
  {
    icon: '🐝',
    title: 'AI Generation',
    description: 'State-of-the-art Gemini AI transforms your words into stunning visual art with unprecedented quality and creativity.',
    gradient: 'from-gold/5 to-amber-500/10',
    svgIcon: <AIGenerationIcon className="w-10 h-10" />,
  },
  {
    icon: '🎨',
    title: 'Style Transfer',
    description: 'Apply artistic styles from cyberpunk to watercolor, anime to photorealistic. Mix and match to create something truly unique.',
    gradient: 'from-violet/5 to-purple-500/10',
  },
  {
    icon: '⚡',
    title: 'Instant Refinement',
    description: 'Not quite right? Just tell the AI what to change. Natural language editing makes iteration effortless and intuitive.',
    gradient: 'from-cyan-500/5 to-blue-500/10',
  },
  {
    icon: '🌍',
    title: 'Community Gallery',
    description: 'Share your creations, discover inspiration, and remix public avatars into your own masterpieces.',
    gradient: 'from-emerald-500/5 to-teal-500/10',
  },
  {
    icon: '📦',
    title: 'Smart Collections',
    description: 'Organize avatars into themed sets. Perfect for character series, brand assets, or personal galleries.',
    gradient: 'from-rose-500/5 to-pink-500/10',
  },
  {
    icon: '🔒',
    title: 'Private Vault',
    description: 'Your creations stay yours. Keep work private, choose what to share, maintain full ownership of everything you create.',
    gradient: 'from-indigo-500/5 to-violet-500/10',
  },
];

// ============================================================================
// HOW IT WORKS SECTION
// ============================================================================

function ProcessStep({ 
  step, 
  title, 
  description, 
  icon, 
  index 
}: { 
  step: string; 
  title: string; 
  description: string; 
  icon: string;
  index: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ delay: index * 0.2, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      className="relative text-center"
    >
      {/* Connector line (desktop) */}
      {index < 2 && (
        <div className="hidden md:block absolute top-20 left-[60%] w-[80%] h-px">
          <div className="h-full bg-gradient-to-r from-gold/40 to-gold/0" />
          <motion.div 
            className="absolute top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-gold/50"
            animate={{ x: ['0%', '100%'], opacity: [0.8, 0] }}
            transition={{ duration: 2, repeat: Infinity, delay: index * 0.5 }}
          />
        </div>
      )}
      
      {/* Large step number background */}
      <div className="text-[140px] font-display font-black text-white/[0.02] absolute -top-12 left-1/2 -translate-x-1/2 pointer-events-none select-none">
        {step}
      </div>
      
      <div className="relative">
        {/* Animated icon container */}
        <motion.div 
          className="w-24 h-24 mx-auto mb-8 relative"
          whileHover={{ scale: 1.1, rotate: 5 }}
        >
          {/* Glow */}
          <div className="absolute inset-0 bg-gradient-to-br from-gold to-orange-500 rounded-3xl blur-xl opacity-40" />
          
          {/* Icon box */}
          <div className="relative w-full h-full rounded-3xl bg-gradient-to-br from-gold via-amber-500 to-orange-500 flex items-center justify-center text-5xl shadow-xl shadow-gold/30">
            {icon}
          </div>
        </motion.div>
        
        {/* Step badge */}
        <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-surface-100 border border-white/[0.06] rounded-full text-xs font-mono text-slate-400 mb-4">
          <span className="w-1.5 h-1.5 rounded-full bg-gold" />
          Step {step}
        </div>
        
        <h3 className="text-2xl font-bold text-white mb-4">{title}</h3>
        <p className="text-slate-400 text-lg max-w-xs mx-auto leading-relaxed">{description}</p>
      </div>
    </motion.div>
  );
}

// ============================================================================
// TESTIMONIALS SECTION
// ============================================================================

function TestimonialCard({ 
  quote, 
  author, 
  role, 
  avatar,
  index
}: { 
  quote: string; 
  author: string; 
  role: string; 
  avatar: string;
  index: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ delay: index * 0.1, duration: 0.6 }}
      whileHover={{ y: -5 }}
      className="glass rounded-3xl p-8 h-full relative overflow-hidden group"
    >
      {/* Hover glow */}
      <div className="absolute inset-0 bg-gradient-to-br from-gold/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
      
      <div className="relative">
        {/* Stars */}
        <div className="flex items-center gap-1 mb-6">
          {[...Array(5)].map((_, i) => (
            <motion.svg 
              key={i} 
              className="w-5 h-5 text-gold" 
              fill="currentColor" 
              viewBox="0 0 20 20"
              initial={{ opacity: 0, scale: 0 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.5 + i * 0.1 }}
            >
              <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
            </motion.svg>
          ))}
        </div>
        
        {/* Quote */}
        <p className="text-slate-300 mb-8 leading-relaxed text-lg">"{quote}"</p>
        
        {/* Author */}
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-gold to-orange-500 flex items-center justify-center text-xl shadow-lg shadow-gold/20">
            {avatar}
          </div>
          <div>
            <p className="font-semibold text-white">{author}</p>
            <p className="text-sm text-slate-500">{role}</p>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

// ============================================================================
// PRICING SECTION
// ============================================================================

function PricingCard({ 
  plan,
  index
}: { 
  plan: {
    name: string;
    price: string;
    period?: string;
    description: string;
    features: string[];
    cta: string;
    featured?: boolean;
  };
  index: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ delay: index * 0.15, duration: 0.6 }}
      whileHover={{ y: plan.featured ? -10 : -5 }}
      className={`
        relative rounded-3xl p-8 overflow-hidden
        ${plan.featured 
          ? 'bg-gradient-to-b from-gold/10 via-surface-50 to-surface-50 border-2 border-gold/30 shadow-2xl shadow-gold/10' 
          : 'glass border border-white/[0.06]'
        }
      `}
    >
      {/* Featured badge */}
      {plan.featured && (
        <motion.div 
          className="absolute -top-4 left-1/2 -translate-x-1/2"
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.5 }}
        >
          <span className="px-5 py-2 bg-gradient-to-r from-gold to-orange-500 text-black text-sm font-bold rounded-full shadow-lg shadow-gold/30 flex items-center gap-2">
            <span>🐝</span>
            Most Popular
          </span>
        </motion.div>
      )}
      
      {/* Plan info */}
      <div className="mb-8 mt-2">
        <h3 className={`text-2xl font-bold mb-2 ${plan.featured ? 'text-gold' : 'text-white'}`}>{plan.name}</h3>
        <p className="text-slate-400 text-sm">{plan.description}</p>
      </div>
      
      {/* Price */}
      <div className="mb-8">
        <span className="text-5xl font-display font-black text-white">{plan.price}</span>
        {plan.period && <span className="text-slate-400 text-lg">{plan.period}</span>}
      </div>
      
      {/* Features */}
      <ul className="space-y-4 mb-10">
        {plan.features.map((feature) => (
          <li key={feature} className="flex items-start gap-3 text-slate-300">
            <div className={`w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 ${plan.featured ? 'bg-gold/20' : 'bg-white/10'}`}>
              <svg className={`w-3 h-3 ${plan.featured ? 'text-gold' : 'text-accent'}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            {feature}
          </li>
        ))}
      </ul>
      
      {/* CTA */}
      <Link
        href={plan.featured ? '/signup' : '/pricing'}
        className={`
          block w-full py-4 text-center font-bold rounded-xl transition-all
          ${plan.featured 
            ? 'bg-gradient-to-r from-gold to-orange-500 text-black hover:from-gold-300 hover:to-orange-400 shadow-lg shadow-gold/20' 
            : 'bg-surface-100 text-white hover:bg-surface-200 border border-white/10 hover:border-gold/20'
          }
        `}
      >
        {plan.cta}
      </Link>
    </motion.div>
  );
}

const pricingPlans = [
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
];

// ============================================================================
// FINAL CTA SECTION
// ============================================================================

function FinalCTA() {
  return (
    <section className="py-32 md:py-48 relative overflow-hidden">
      {/* Background effects */}
      <AuroraBackground />
      <FloatingParticles />
      <NoiseOverlay />
      
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        className="max-w-4xl mx-auto px-6 text-center relative"
      >
        {/* Floating logo */}
        <motion.div
          animate={{ y: [0, -15, 0] }}
          transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
          className="mb-10"
        >
          <div className="relative w-24 h-24 mx-auto">
            <div className="absolute inset-0 bg-gradient-to-br from-gold to-orange-500 rounded-3xl blur-2xl opacity-50" />
            <div className="relative w-full h-full rounded-3xl bg-gradient-to-br from-gold/20 via-amber-500/20 to-orange-500/20 backdrop-blur-sm border border-gold/30 flex items-center justify-center shadow-2xl shadow-gold/30">
              <AnimatedBeeLogo className="w-16 h-16" />
            </div>
          </div>
        </motion.div>
        
        <h2 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-display font-black mb-8 leading-tight">
          Ready to Create<br />
          <span className="gradient-text-gold text-glow-gold">Something Amazing?</span>
        </h2>
        
        <p className="text-xl text-slate-400 mb-12 max-w-2xl mx-auto leading-relaxed">
          Join thousands of creators who are already transforming their imagination into stunning AI art. 
          Start your creative journey today — it's completely free.
        </p>
        
        {/* CTA Button */}
        <motion.div
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          className="inline-block relative group"
        >
          {/* Glow */}
          <div className="absolute -inset-2 bg-gradient-to-r from-gold via-amber-500 to-orange-500 rounded-2xl blur-2xl opacity-50 group-hover:opacity-75 transition-opacity duration-500" />
          
          <Link
            href="/signup"
            className="relative inline-flex items-center gap-4 px-14 py-6 overflow-hidden rounded-2xl font-bold text-xl"
          >
            {/* Animated gradient */}
            <div className="absolute inset-0 bg-gradient-to-r from-gold via-amber-500 to-orange-500 animate-gradient-x bg-[length:200%_100%]" />
            
            {/* Hover overlay */}
            <div className="absolute inset-0 bg-gradient-to-r from-gold-300 via-amber-400 to-orange-400 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
            
            {/* Shimmer */}
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent translate-x-[-200%] group-hover:translate-x-[200%] transition-transform duration-1000" />
            
            <span className="relative text-black flex items-center gap-3">
              <span>Begin Your Journey</span>
              <motion.span
                animate={{ x: [0, 6, 0] }}
                transition={{ duration: 1.5, repeat: Infinity }}
                className="text-2xl"
              >
                →
              </motion.span>
            </span>
          </Link>
        </motion.div>
        
        <p className="mt-8 text-sm text-slate-500">
          No credit card required • Free forever tier available
        </p>
      </motion.div>
    </section>
  );
}

// ============================================================================
// MAIN PAGE COMPONENT
// ============================================================================

export default function LandingPage() {
  const { scrollYProgress } = useScroll();
  const heroOpacity = useTransform(scrollYProgress, [0, 0.12], [1, 0]);
  const heroScale = useTransform(scrollYProgress, [0, 0.12], [1, 0.95]);

  return (
    <>
      <SpotlightEffect />
      
      {/* ==================== HERO SECTION ==================== */}
      <section className="relative min-h-screen flex items-center overflow-hidden">
        {/* Multi-layered background */}
        <div className="absolute inset-0">
          <AuroraBackground />
          <GridPattern />
          <FloatingParticles />
          <NoiseOverlay />
          {/* Custom SVG decorative elements */}
          <div className="absolute inset-0 opacity-20 pointer-events-none">
            <FloatingParticlesSVG count={15} />
          </div>
        </div>

        <motion.div 
          style={{ opacity: heroOpacity, scale: heroScale }}
          className="relative max-w-7xl mx-auto px-6 pt-32 pb-20 w-full"
        >
          <motion.div
            variants={staggerContainer}
            initial="initial"
            animate="animate"
            className="max-w-5xl mx-auto text-center"
          >
            <HeroBadge />
            <HeroHeadline />
            <HeroSubheadline />
            <HeroCTAs />
            
            {/* Stats */}
            <motion.div 
              variants={fadeInUp}
              className="mt-20 grid grid-cols-3 gap-6 md:gap-16 max-w-3xl mx-auto"
            >
              <AnimatedCounter value={50000} suffix="+" label="Avatars Created" />
              <AnimatedCounter value={12000} suffix="+" label="Active Creators" />
              <AnimatedCounter value={4.9} suffix="" label="User Rating" />
            </motion.div>
          </motion.div>

          {/* Avatar showcase */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.8, duration: 1 }}
            className="mt-16"
          >
            <AvatarShowcase />
          </motion.div>
        </motion.div>
        
        {/* Scroll indicator */}
        <motion.div 
          className="absolute bottom-8 left-1/2 -translate-x-1/2"
          animate={{ y: [0, 10, 0] }}
          transition={{ duration: 2, repeat: Infinity }}
        >
          <div className="flex flex-col items-center gap-3 text-slate-500">
            <span className="text-xs uppercase tracking-[0.2em]">Scroll to explore</span>
            <motion.svg 
              className="w-5 h-5" 
              viewBox="0 0 24 24" 
              fill="none" 
              stroke="currentColor" 
              strokeWidth={2}
              animate={{ opacity: [0.5, 1, 0.5] }}
              transition={{ duration: 2, repeat: Infinity }}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 14l-7 7m0 0l-7-7m7 7V3" />
            </motion.svg>
          </div>
        </motion.div>
      </section>

      {/* ==================== PROMPT DEMO SECTION ==================== */}
      <section className="py-32 md:py-40 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-gold/[0.02] to-transparent" />
        {/* Wave pattern decoration */}
        <div className="absolute bottom-0 left-0 right-0 h-32 opacity-10">
          <WavePattern />
        </div>
        
        <div className="max-w-7xl mx-auto px-6 relative">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-20"
          >
            <motion.span 
              className="inline-block px-5 py-2 bg-gold/10 border border-gold/20 rounded-full text-gold text-sm font-medium mb-8"
              whileHover={{ scale: 1.05 }}
            >
              ✨ See The Magic
            </motion.span>
            <h2 className="text-4xl md:text-5xl lg:text-6xl font-display font-black mb-6">
              Describe Your Vision,<br />
              <span className="gradient-text-gold">Watch It Come Alive</span>
            </h2>
            <p className="text-xl text-slate-400 max-w-2xl mx-auto">
              Just type what you imagine. Our AI understands context, style, and emotion 
              to create exactly what you're dreaming of.
            </p>
          </motion.div>

          <PromptDemo />
        </div>
      </section>

      {/* ==================== FEATURES SECTION ==================== */}
      <section className="py-32 md:py-40 relative">
        <div className="max-w-7xl mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-20"
          >
            <motion.span 
              className="inline-block px-5 py-2 bg-cyan-500/10 border border-cyan-500/20 rounded-full text-cyan-400 text-sm font-medium mb-8"
              whileHover={{ scale: 1.05 }}
            >
              🚀 Powerful Features
            </motion.span>
            <h2 className="text-4xl md:text-5xl lg:text-6xl font-display font-black mb-6">
              Everything You Need to{' '}
              <span className="gradient-text">Create</span>
            </h2>
            <p className="text-xl text-slate-400 max-w-2xl mx-auto">
              Professional-grade tools wrapped in an interface anyone can master.
            </p>
          </motion.div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, i) => (
              <FeatureCard key={feature.title} {...feature} index={i} svgIcon={feature.svgIcon} />
            ))}
          </div>
        </div>
      </section>

      {/* ==================== HOW IT WORKS SECTION ==================== */}
      <section className="py-32 md:py-40 bg-surface-50/30 relative overflow-hidden">
        <GridPattern />
        <NoiseOverlay />
        
        <div className="max-w-7xl mx-auto px-6 relative">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-24"
          >
            <motion.span 
              className="inline-block px-5 py-2 bg-violet/10 border border-violet/20 rounded-full text-violet text-sm font-medium mb-8"
              whileHover={{ scale: 1.05 }}
            >
              🎯 Simple Process
            </motion.span>
            <h2 className="text-4xl md:text-5xl lg:text-6xl font-display font-black mb-6">
              Three Steps to{' '}
              <span className="gradient-text">Magic</span>
            </h2>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-12 md:gap-8">
            {[
              { step: '01', title: 'Describe', description: 'Paint a picture with words. Be as detailed or abstract as you like.', icon: '💭' },
              { step: '02', title: 'Generate', description: 'Watch AI transform your description into a unique avatar in seconds.', icon: '⚡' },
              { step: '03', title: 'Perfect', description: 'Refine with edits, apply styles, then share or save to your vault.', icon: '✨' },
            ].map((item, i) => (
              <ProcessStep key={item.step} {...item} index={i} />
            ))}
          </div>
        </div>
      </section>

      {/* ==================== TESTIMONIALS SECTION ==================== */}
      <section className="py-32 md:py-40 relative">
        <div className="max-w-7xl mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-20"
          >
            <motion.span 
              className="inline-block px-5 py-2 bg-emerald-500/10 border border-emerald-500/20 rounded-full text-emerald-400 text-sm font-medium mb-8"
              whileHover={{ scale: 1.05 }}
            >
              💬 Creator Love
            </motion.span>
            <h2 className="text-4xl md:text-5xl lg:text-6xl font-display font-black mb-6">
              Trusted by{' '}
              <span className="gradient-text-gold">Thousands</span>
            </h2>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                quote: "DreamBeesArt changed how I create character art. What used to take hours now takes minutes, and the quality is absolutely incredible.",
                author: "Sarah Chen",
                role: "Digital Artist",
                avatar: "👩‍🎨",
              },
              {
                quote: "The natural language editing is a game-changer. I can iterate on designs faster than ever before. Essential tool for my workflow.",
                author: "Marcus Johnson",
                role: "Game Designer",
                avatar: "🎮",
              },
              {
                quote: "Finally, an AI art tool that understands what I'm trying to create. The results are consistently amazing and unique every time.",
                author: "Yuki Tanaka",
                role: "Content Creator",
                avatar: "✨",
              },
            ].map((testimonial, i) => (
              <TestimonialCard key={testimonial.author} {...testimonial} index={i} />
            ))}
          </div>
        </div>
      </section>

      {/* ==================== PRICING SECTION ==================== */}
      <section className="py-32 md:py-40 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-gold/[0.02] to-transparent" />
        
        <div className="max-w-7xl mx-auto px-6 relative">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-20"
          >
            <motion.span 
              className="inline-block px-5 py-2 bg-gold/10 border border-gold/20 rounded-full text-gold text-sm font-medium mb-8"
              whileHover={{ scale: 1.05 }}
            >
              💎 Simple Pricing
            </motion.span>
            <h2 className="text-4xl md:text-5xl lg:text-6xl font-display font-black mb-4">
              Start Free,{' '}
              <span className="gradient-text-gold">Scale Up</span>
            </h2>
            <p className="text-xl text-slate-400">
              No hidden fees. No commitments. Upgrade only when you need to.
            </p>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            {pricingPlans.map((plan, i) => (
              <PricingCard key={plan.name} plan={plan} index={i} />
            ))}
          </div>
        </div>
      </section>

      {/* ==================== FINAL CTA SECTION ==================== */}
      <FinalCTA />
    </>
  );
}
