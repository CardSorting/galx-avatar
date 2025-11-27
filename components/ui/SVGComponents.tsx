'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';

// Animated Bee Logo SVG
export function AnimatedBeeLogo({ className = "w-12 h-12" }: { className?: string }) {
  return (
    <motion.svg
      viewBox="0 0 100 100"
      className={className}
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ duration: 0.5 }}
    >
      <defs>
        <linearGradient id="beeGradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFD700" />
          <stop offset="50%" stopColor="#FFA500" />
          <stop offset="100%" stopColor="#FF8C00" />
        </linearGradient>
        <linearGradient id="beeBodyGradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFE55C" />
          <stop offset="50%" stopColor="#FFD700" />
          <stop offset="100%" stopColor="#FFA500" />
        </linearGradient>
        <filter id="glow">
          <feGaussianBlur stdDeviation="2" result="coloredBlur"/>
          <feMerge>
            <feMergeNode in="coloredBlur"/>
            <feMergeNode in="SourceGraphic"/>
          </feMerge>
        </filter>
      </defs>
      
      {/* Wings */}
      <motion.g
        animate={{
          rotate: [0, 5, -5, 0],
        }}
        transition={{
          duration: 2,
          repeat: Infinity,
          ease: "easeInOut"
        }}
        style={{ transformOrigin: '50px 50px' }}
      >
        <ellipse cx="35" cy="40" rx="12" ry="18" fill="rgba(255, 255, 255, 0.3)" opacity="0.6" />
        <ellipse cx="65" cy="40" rx="12" ry="18" fill="rgba(255, 255, 255, 0.3)" opacity="0.6" />
      </motion.g>
      
      {/* Body */}
      <motion.ellipse
        cx="50"
        cy="50"
        rx="20"
        ry="28"
        fill="url(#beeBodyGradient)"
        filter="url(#glow)"
        animate={{
          scale: [1, 1.02, 1],
        }}
        transition={{
          duration: 3,
          repeat: Infinity,
          ease: "easeInOut"
        }}
      />
      
      {/* Stripes */}
      <rect x="40" y="38" width="20" height="4" fill="#1a1a1a" rx="2" />
      <rect x="40" y="46" width="20" height="4" fill="#1a1a1a" rx="2" />
      <rect x="40" y="54" width="20" height="4" fill="#1a1a1a" rx="2" />
      
      {/* Head */}
      <circle cx="50" cy="30" r="12" fill="url(#beeGradient)" />
      <circle cx="46" cy="28" r="2" fill="#1a1a1a" />
      <circle cx="54" cy="28" r="2" fill="#1a1a1a" />
      
      {/* Antennae */}
      <motion.line
        x1="42"
        y1="22"
        x2="38"
        y2="16"
        stroke="url(#beeGradient)"
        strokeWidth="2"
        strokeLinecap="round"
        animate={{
          y: [0, -2, 0],
        }}
        transition={{
          duration: 1.5,
          repeat: Infinity,
          ease: "easeInOut",
          delay: 0
        }}
      />
      <motion.circle
        cx="38"
        cy="16"
        r="2"
        fill="url(#beeGradient)"
        animate={{
          scale: [1, 1.2, 1],
        }}
        transition={{
          duration: 1.5,
          repeat: Infinity,
          ease: "easeInOut",
          delay: 0
        }}
      />
      <motion.line
        x1="58"
        y1="22"
        x2="62"
        y2="16"
        stroke="url(#beeGradient)"
        strokeWidth="2"
        strokeLinecap="round"
        animate={{
          y: [0, -2, 0],
        }}
        transition={{
          duration: 1.5,
          repeat: Infinity,
          ease: "easeInOut",
          delay: 0.2
        }}
      />
      <motion.circle
        cx="62"
        cy="16"
        r="2"
        fill="url(#beeGradient)"
        animate={{
          scale: [1, 1.2, 1],
        }}
        transition={{
          duration: 1.5,
          repeat: Infinity,
          ease: "easeInOut",
          delay: 0.2
        }}
      />
      
      {/* Sparkles */}
      <motion.circle
        cx="25"
        cy="35"
        r="1.5"
        fill="#FFD700"
        opacity="0.8"
        animate={{
          scale: [0, 1, 0],
          opacity: [0, 0.8, 0],
        }}
        transition={{
          duration: 2,
          repeat: Infinity,
          delay: 0
        }}
      />
      <motion.circle
        cx="75"
        cy="45"
        r="1.5"
        fill="#FFD700"
        opacity="0.8"
        animate={{
          scale: [0, 1, 0],
          opacity: [0, 0.8, 0],
        }}
        transition={{
          duration: 2,
          repeat: Infinity,
          delay: 1
        }}
      />
    </motion.svg>
  );
}

// Decorative Hexagon Pattern
export function HexagonPattern({ className = "w-full h-full" }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 200" className={className} preserveAspectRatio="none">
      <defs>
        <pattern id="hexPattern" x="0" y="0" width="40" height="40" patternUnits="userSpaceOnUse">
          <polygon
            points="20,5 35,12.5 35,27.5 20,35 5,27.5 5,12.5"
            fill="none"
            stroke="rgba(255, 215, 0, 0.1)"
            strokeWidth="0.5"
          />
        </pattern>
        <radialGradient id="hexGradient">
          <stop offset="0%" stopColor="rgba(255, 215, 0, 0.2)" />
          <stop offset="100%" stopColor="rgba(255, 215, 0, 0)" />
        </radialGradient>
      </defs>
      <rect width="200" height="200" fill="url(#hexPattern)" />
    </svg>
  );
}

// Floating Magic Sparkles
export function MagicSparkles({ count = 12 }: { count?: number }) {
  return (
    <>
      {Array.from({ length: count }).map((_, i) => {
        const angle = (360 / count) * i;
        const radius = 60 + Math.random() * 40;
        const x = 50 + Math.cos((angle * Math.PI) / 180) * radius;
        const y = 50 + Math.sin((angle * Math.PI) / 180) * radius;
        const delay = i * 0.1;
        
        return (
          <motion.g
            key={i}
            initial={{ opacity: 0, scale: 0 }}
            animate={{
              opacity: [0, 1, 0],
              scale: [0, 1, 0],
              x: [x, x + (Math.random() - 0.5) * 20],
              y: [y, y + (Math.random() - 0.5) * 20],
            }}
            transition={{
              duration: 3 + Math.random() * 2,
              repeat: Infinity,
              delay,
              ease: "easeInOut",
            }}
          >
            <path
              d="M0,0 L2,0 L1,3 L-1,3 L-2,0 Z"
              fill="#FFD700"
              opacity="0.8"
              transform={`translate(${x}, ${y}) rotate(${angle})`}
            />
          </motion.g>
        );
      })}
    </>
  );
}

// AI Generation Icon SVG
export function AIGenerationIcon({ className = "w-16 h-16" }: { className?: string }) {
  return (
    <motion.svg
      viewBox="0 0 100 100"
      className={className}
      whileHover={{ scale: 1.1, rotate: 5 }}
      transition={{ type: "spring", stiffness: 300 }}
    >
      <defs>
        <linearGradient id="aiGradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFD700" />
          <stop offset="50%" stopColor="#8B5CF6" />
          <stop offset="100%" stopColor="#00f0ff" />
        </linearGradient>
        <filter id="aiGlow">
          <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
          <feMerge>
            <feMergeNode in="coloredBlur"/>
            <feMergeNode in="SourceGraphic"/>
          </feMerge>
        </filter>
      </defs>
      
      {/* Neural network nodes */}
      <circle cx="20" cy="30" r="6" fill="url(#aiGradient)" filter="url(#aiGlow)" />
      <circle cx="50" cy="20" r="6" fill="url(#aiGradient)" filter="url(#aiGlow)" />
      <circle cx="80" cy="30" r="6" fill="url(#aiGradient)" filter="url(#aiGlow)" />
      <circle cx="30" cy="60" r="6" fill="url(#aiGradient)" filter="url(#aiGlow)" />
      <circle cx="70" cy="60" r="6" fill="url(#aiGradient)" filter="url(#aiGlow)" />
      <circle cx="50" cy="80" r="8" fill="url(#aiGradient)" filter="url(#aiGlow)" />
      
      {/* Connections */}
      <motion.line
        x1="20"
        y1="30"
        x2="50"
        y2="20"
        stroke="url(#aiGradient)"
        strokeWidth="1.5"
        opacity="0.4"
        animate={{ opacity: [0.4, 0.8, 0.4] }}
        transition={{ duration: 2, repeat: Infinity }}
      />
      <motion.line
        x1="50"
        y1="20"
        x2="80"
        y2="30"
        stroke="url(#aiGradient)"
        strokeWidth="1.5"
        opacity="0.4"
        animate={{ opacity: [0.4, 0.8, 0.4] }}
        transition={{ duration: 2, repeat: Infinity, delay: 0.3 }}
      />
      <motion.line
        x1="20"
        y1="30"
        x2="30"
        y2="60"
        stroke="url(#aiGradient)"
        strokeWidth="1.5"
        opacity="0.4"
        animate={{ opacity: [0.4, 0.8, 0.4] }}
        transition={{ duration: 2, repeat: Infinity, delay: 0.6 }}
      />
      <motion.line
        x1="80"
        y1="30"
        x2="70"
        y2="60"
        stroke="url(#aiGradient)"
        strokeWidth="1.5"
        opacity="0.4"
        animate={{ opacity: [0.4, 0.8, 0.4] }}
        transition={{ duration: 2, repeat: Infinity, delay: 0.9 }}
      />
      <motion.line
        x1="30"
        y1="60"
        x2="50"
        y2="80"
        stroke="url(#aiGradient)"
        strokeWidth="1.5"
        opacity="0.4"
        animate={{ opacity: [0.4, 0.8, 0.4] }}
        transition={{ duration: 2, repeat: Infinity, delay: 1.2 }}
      />
      <motion.line
        x1="70"
        y1="60"
        x2="50"
        y2="80"
        stroke="url(#aiGradient)"
        strokeWidth="1.5"
        opacity="0.4"
        animate={{ opacity: [0.4, 0.8, 0.4] }}
        transition={{ duration: 2, repeat: Infinity, delay: 1.5 }}
      />
    </motion.svg>
  );
}

// Decorative Wave Pattern
export function WavePattern({ className = "w-full h-full" }: { className?: string }) {
  return (
    <svg viewBox="0 0 1200 200" className={className} preserveAspectRatio="none">
      <defs>
        <linearGradient id="waveGradient" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="rgba(255, 215, 0, 0.1)" />
          <stop offset="50%" stopColor="rgba(139, 92, 246, 0.1)" />
          <stop offset="100%" stopColor="rgba(0, 240, 255, 0.1)" />
        </linearGradient>
      </defs>
      <motion.path
        d="M0,100 Q150,50 300,100 T600,100 T900,100 T1200,100 L1200,200 L0,200 Z"
        fill="url(#waveGradient)"
        animate={{
          d: [
            "M0,100 Q150,50 300,100 T600,100 T900,100 T1200,100 L1200,200 L0,200 Z",
            "M0,100 Q150,80 300,100 T600,120 T900,100 T1200,100 L1200,200 L0,200 Z",
            "M0,100 Q150,50 300,100 T600,100 T900,100 T1200,100 L1200,200 L0,200 Z",
          ],
        }}
        transition={{
          duration: 8,
          repeat: Infinity,
          ease: "easeInOut",
        }}
      />
    </svg>
  );
}

// Geometric Shapes Background
export function GeometricShapes({ className = "w-full h-full" }: { className?: string }) {
  return (
    <svg viewBox="0 0 400 400" className={className} preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="shapeGradient1" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="rgba(255, 215, 0, 0.15)" />
          <stop offset="100%" stopColor="rgba(255, 215, 0, 0)" />
        </linearGradient>
        <linearGradient id="shapeGradient2" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="rgba(139, 92, 246, 0.15)" />
          <stop offset="100%" stopColor="rgba(139, 92, 246, 0)" />
        </linearGradient>
        <linearGradient id="shapeGradient3" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="rgba(0, 240, 255, 0.15)" />
          <stop offset="100%" stopColor="rgba(0, 240, 255, 0)" />
        </linearGradient>
      </defs>
      
      {/* Animated shapes */}
      <motion.circle
        cx="100"
        cy="100"
        r="40"
        fill="url(#shapeGradient1)"
        animate={{
          scale: [1, 1.2, 1],
          x: [100, 120, 100],
          y: [100, 80, 100],
        }}
        transition={{
          duration: 6,
          repeat: Infinity,
          ease: "easeInOut",
        }}
      />
      
      <motion.polygon
        points="300,150 350,200 300,250 250,200"
        fill="url(#shapeGradient2)"
        animate={{
          rotate: [0, 90, 0],
          scale: [1, 1.1, 1],
        }}
        transition={{
          duration: 8,
          repeat: Infinity,
          ease: "easeInOut",
        }}
      />
      
      <motion.rect
        x="150"
        y="250"
        width="60"
        height="60"
        fill="url(#shapeGradient3)"
        rx="8"
        animate={{
          rotate: [0, 45, 0],
          scale: [1, 1.15, 1],
        }}
        transition={{
          duration: 7,
          repeat: Infinity,
          ease: "easeInOut",
        }}
      />
    </svg>
  );
}

// Floating Particles SVG
export function FloatingParticlesSVG({ count = 20 }: { count?: number }) {
  const [particles, setParticles] = useState<Array<{
    x: number;
    y: number;
    size: number;
    delay: number;
    color: string;
    duration: number;
  }>>([]);

  // Generate particles only on client to avoid hydration mismatch
  useEffect(() => {
    const generatedParticles = Array.from({ length: count }).map(() => {
      const colors = ['#FFD700', '#8B5CF6', '#00f0ff'];
      return {
        x: Math.random() * 400,
        y: Math.random() * 400,
        size: 2 + Math.random() * 3,
        delay: Math.random() * 2,
        color: colors[Math.floor(Math.random() * colors.length)],
        duration: 4 + Math.random() * 2,
      };
    });
    setParticles(generatedParticles);
  }, [count]);

  return (
    <svg viewBox="0 0 400 400" className="absolute inset-0 w-full h-full" preserveAspectRatio="none">
      {particles.map((particle, i) => (
        <motion.circle
          key={i}
          cx={particle.x}
          cy={particle.y}
          r={particle.size}
          fill={particle.color}
          opacity="0.6"
          animate={{
            y: [particle.y, particle.y - 100, particle.y],
            opacity: [0.6, 1, 0.6],
            scale: [1, 1.5, 1],
          }}
          transition={{
            duration: particle.duration,
            repeat: Infinity,
            delay: particle.delay,
            ease: "easeInOut",
          }}
        />
      ))}
    </svg>
  );
}

