import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './lib/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-geist-sans)', 'system-ui', 'sans-serif'],
        display: ['var(--font-cabinet)', 'var(--font-orbitron)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-geist-mono)', 'ui-monospace', 'monospace'],
      },
      colors: {
        // Deep charcoal base with richer tones
        surface: {
          DEFAULT: '#050508',
          50: '#0d0d12',
          100: '#121218',
          200: '#1a1a22',
          300: '#24242f',
          400: '#32323f',
          500: '#42424f',
        },
        // Electric cyan accent
        accent: {
          DEFAULT: '#00f0ff',
          50: '#e0feff',
          100: '#b3fcff',
          200: '#80faff',
          300: '#4df7ff',
          400: '#1af5ff',
          500: '#00f0ff',
          600: '#00c4d4',
          700: '#0098a8',
          800: '#006c7c',
          900: '#004050',
        },
        // Magenta secondary
        magenta: {
          DEFAULT: '#ff00aa',
          50: '#ffe0f3',
          100: '#ffb3e1',
          200: '#ff80cd',
          300: '#ff4db9',
          400: '#ff1aa5',
          500: '#ff00aa',
          600: '#d40090',
          700: '#a80075',
          800: '#7c005a',
          900: '#50003f',
        },
        // Premium gold palette
        gold: {
          DEFAULT: '#FFD700',
          50: '#FFFDF0',
          100: '#FFF9D6',
          200: '#FFF3AD',
          300: '#FFEC85',
          400: '#FFE55C',
          500: '#FFD700',
          600: '#E6C200',
          700: '#B39500',
          800: '#806B00',
          900: '#4D4000',
        },
        // Luxe violet for premium elements
        violet: {
          DEFAULT: '#8B5CF6',
          50: '#F5F3FF',
          100: '#EDE9FE',
          200: '#DDD6FE',
          300: '#C4B5FD',
          400: '#A78BFA',
          500: '#8B5CF6',
          600: '#7C3AED',
          700: '#6D28D9',
          800: '#5B21B6',
          900: '#4C1D95',
        },
        // Keep brand for backwards compatibility
        brand: {
          50: '#eef2ff',
          100: '#e0e7ff',
          200: '#c7d2fe',
          300: '#a5b4fc',
          400: '#818cf8',
          500: '#6366f1',
          600: '#4f46e5',
          700: '#4338ca',
          800: '#3730a3',
          900: '#312e81',
          950: '#1e1b4b',
        },
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
        'gradient-conic': 'conic-gradient(from 180deg at 50% 50%, var(--tw-gradient-stops))',
        'gradient-mesh': `
          radial-gradient(at 40% 20%, rgba(255, 215, 0, 0.12) 0px, transparent 50%),
          radial-gradient(at 80% 0%, rgba(139, 92, 246, 0.1) 0px, transparent 50%),
          radial-gradient(at 0% 50%, rgba(0, 240, 255, 0.08) 0px, transparent 50%),
          radial-gradient(at 80% 50%, rgba(255, 0, 170, 0.06) 0px, transparent 50%),
          radial-gradient(at 0% 100%, rgba(255, 215, 0, 0.08) 0px, transparent 50%)
        `,
        'gradient-aurora': `
          linear-gradient(135deg, rgba(255, 215, 0, 0.1) 0%, transparent 50%),
          linear-gradient(225deg, rgba(139, 92, 246, 0.1) 0%, transparent 50%),
          linear-gradient(315deg, rgba(0, 240, 255, 0.08) 0%, transparent 50%),
          linear-gradient(45deg, rgba(255, 0, 170, 0.06) 0%, transparent 50%)
        `,
        'gradient-spotlight': 'radial-gradient(ellipse 80% 50% at var(--spotlight-x, 50%) var(--spotlight-y, 50%), rgba(255, 215, 0, 0.15), transparent 60%)',
        'glow-cyan': 'radial-gradient(circle, rgba(0, 240, 255, 0.15) 0%, transparent 70%)',
        'glow-magenta': 'radial-gradient(circle, rgba(255, 0, 170, 0.15) 0%, transparent 70%)',
        'glow-gold': 'radial-gradient(circle, rgba(255, 215, 0, 0.2) 0%, transparent 70%)',
        'noise': "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E\")",
      },
      boxShadow: {
        'glow-sm': '0 0 15px -3px rgba(0, 240, 255, 0.3)',
        'glow': '0 0 30px -5px rgba(0, 240, 255, 0.4)',
        'glow-lg': '0 0 50px -10px rgba(0, 240, 255, 0.5)',
        'glow-magenta': '0 0 30px -5px rgba(255, 0, 170, 0.4)',
        'glow-gold': '0 0 40px -5px rgba(255, 215, 0, 0.4)',
        'glow-gold-lg': '0 0 80px -10px rgba(255, 215, 0, 0.5)',
        'glow-violet': '0 0 40px -5px rgba(139, 92, 246, 0.4)',
        'inner-glow': 'inset 0 0 20px rgba(0, 240, 255, 0.1)',
        'inner-glow-gold': 'inset 0 0 30px rgba(255, 215, 0, 0.1)',
        'elevation-1': '0 2px 8px -2px rgba(0, 0, 0, 0.5)',
        'elevation-2': '0 4px 16px -4px rgba(0, 0, 0, 0.6)',
        'elevation-3': '0 8px 32px -8px rgba(0, 0, 0, 0.7)',
        'elevation-4': '0 16px 64px -16px rgba(0, 0, 0, 0.8)',
      },
      animation: {
        'fade-in': 'fadeIn 0.3s ease-out',
        'fade-in-up': 'fadeInUp 0.5s ease-out',
        'fade-in-down': 'fadeInDown 0.5s ease-out',
        'scale-in': 'scaleIn 0.2s ease-out',
        'slide-in-right': 'slideInRight 0.3s ease-out',
        'slide-in-left': 'slideInLeft 0.3s ease-out',
        'slide-in-up': 'slideInUp 0.4s ease-out',
        'bounce-in': 'bounceIn 0.4s ease-out',
        'pop-in': 'popIn 0.2s ease-out',
        'pulse-glow': 'pulseGlow 2s ease-in-out infinite',
        'shimmer': 'shimmer 2s linear infinite',
        'float': 'float 3s ease-in-out infinite',
        'float-slow': 'float 6s ease-in-out infinite',
        'float-delayed': 'float 4s ease-in-out infinite 1s',
        'spin-slow': 'spin 8s linear infinite',
        'spin-slower': 'spin 20s linear infinite',
        'gradient-x': 'gradientX 3s ease infinite',
        'gradient-y': 'gradientY 4s ease infinite',
        'aurora': 'aurora 8s ease-in-out infinite',
        'aurora-delayed': 'aurora 8s ease-in-out infinite 4s',
        'morph': 'morph 8s ease-in-out infinite',
        'glow-pulse': 'glowPulse 3s ease-in-out infinite',
        'text-shimmer': 'textShimmer 3s ease-in-out infinite',
        'spotlight': 'spotlight 4s ease-in-out infinite',
        'sparkle': 'sparkle 1.5s ease-in-out infinite',
        'orbit': 'orbit 20s linear infinite',
        'orbit-reverse': 'orbit 25s linear infinite reverse',
        'wave': 'wave 2.5s ease-in-out infinite',
        'magnetic': 'magnetic 0.3s ease-out',
        'reveal-up': 'revealUp 0.8s cubic-bezier(0.16, 1, 0.3, 1)',
        'reveal-scale': 'revealScale 0.6s cubic-bezier(0.16, 1, 0.3, 1)',
        'breathe': 'breathe 4s ease-in-out infinite',
        'ripple': 'ripple 1s cubic-bezier(0, 0, 0.2, 1)',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        fadeInUp: {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        fadeInDown: {
          '0%': { opacity: '0', transform: 'translateY(-20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        scaleIn: {
          '0%': { opacity: '0', transform: 'scale(0.95)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        slideInRight: {
          '0%': { opacity: '0', transform: 'translateX(20px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        slideInLeft: {
          '0%': { opacity: '0', transform: 'translateX(-20px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        slideInUp: {
          '0%': { opacity: '0', transform: 'translateY(30px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        bounceIn: {
          '0%': { opacity: '0', transform: 'scale(0.3)' },
          '50%': { transform: 'scale(1.05)' },
          '70%': { transform: 'scale(0.9)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        popIn: {
          '0%': { opacity: '0', transform: 'scale(0.8)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        pulseGlow: {
          '0%, 100%': { boxShadow: '0 0 20px rgba(0, 240, 255, 0.3)' },
          '50%': { boxShadow: '0 0 40px rgba(0, 240, 255, 0.6)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        gradientX: {
          '0%, 100%': { backgroundPosition: '0% 50%' },
          '50%': { backgroundPosition: '100% 50%' },
        },
        gradientY: {
          '0%, 100%': { backgroundPosition: '50% 0%' },
          '50%': { backgroundPosition: '50% 100%' },
        },
        aurora: {
          '0%, 100%': { 
            transform: 'translateX(0) translateY(0) rotate(0deg) scale(1)',
            opacity: '0.5',
          },
          '25%': { 
            transform: 'translateX(10%) translateY(-5%) rotate(5deg) scale(1.1)',
            opacity: '0.7',
          },
          '50%': { 
            transform: 'translateX(-5%) translateY(10%) rotate(-3deg) scale(0.95)',
            opacity: '0.6',
          },
          '75%': { 
            transform: 'translateX(5%) translateY(5%) rotate(2deg) scale(1.05)',
            opacity: '0.8',
          },
        },
        morph: {
          '0%, 100%': { 
            borderRadius: '60% 40% 30% 70%/60% 30% 70% 40%',
            transform: 'rotate(0deg)',
          },
          '50%': { 
            borderRadius: '30% 60% 70% 40%/50% 60% 30% 60%',
            transform: 'rotate(180deg)',
          },
        },
        glowPulse: {
          '0%, 100%': { 
            boxShadow: '0 0 20px rgba(255, 215, 0, 0.3), 0 0 40px rgba(255, 215, 0, 0.1)',
          },
          '50%': { 
            boxShadow: '0 0 40px rgba(255, 215, 0, 0.5), 0 0 80px rgba(255, 215, 0, 0.2)',
          },
        },
        textShimmer: {
          '0%': { backgroundPosition: '0% 50%' },
          '50%': { backgroundPosition: '100% 50%' },
          '100%': { backgroundPosition: '0% 50%' },
        },
        spotlight: {
          '0%, 100%': { 
            opacity: '0.5',
            transform: 'scale(1)',
          },
          '50%': { 
            opacity: '1',
            transform: 'scale(1.2)',
          },
        },
        sparkle: {
          '0%, 100%': { 
            opacity: '0',
            transform: 'scale(0) rotate(0deg)',
          },
          '50%': { 
            opacity: '1',
            transform: 'scale(1) rotate(180deg)',
          },
        },
        orbit: {
          '0%': { transform: 'rotate(0deg) translateX(150px) rotate(0deg)' },
          '100%': { transform: 'rotate(360deg) translateX(150px) rotate(-360deg)' },
        },
        wave: {
          '0%, 100%': { transform: 'translateY(0) rotate(0deg)' },
          '25%': { transform: 'translateY(-5px) rotate(1deg)' },
          '75%': { transform: 'translateY(5px) rotate(-1deg)' },
        },
        magnetic: {
          '0%': { transform: 'translate(0, 0)' },
          '100%': { transform: 'translate(var(--magnetic-x, 0), var(--magnetic-y, 0))' },
        },
        revealUp: {
          '0%': { 
            opacity: '0', 
            transform: 'translateY(60px)',
            filter: 'blur(10px)',
          },
          '100%': { 
            opacity: '1', 
            transform: 'translateY(0)',
            filter: 'blur(0)',
          },
        },
        revealScale: {
          '0%': { 
            opacity: '0', 
            transform: 'scale(0.9)',
            filter: 'blur(8px)',
          },
          '100%': { 
            opacity: '1', 
            transform: 'scale(1)',
            filter: 'blur(0)',
          },
        },
        breathe: {
          '0%, 100%': { transform: 'scale(1)' },
          '50%': { transform: 'scale(1.05)' },
        },
        ripple: {
          '0%': { 
            transform: 'scale(0)',
            opacity: '1',
          },
          '100%': { 
            transform: 'scale(4)',
            opacity: '0',
          },
        },
      },
      transitionTimingFunction: {
        'bounce-in': 'cubic-bezier(0.68, -0.55, 0.265, 1.55)',
        'smooth': 'cubic-bezier(0.16, 1, 0.3, 1)',
        'spring': 'cubic-bezier(0.175, 0.885, 0.32, 1.275)',
      },
      backdropBlur: {
        xs: '2px',
        '3xl': '64px',
      },
      spacing: {
        '18': '4.5rem',
        '88': '22rem',
        '112': '28rem',
        '128': '32rem',
      },
    },
  },
  plugins: [],
};

export default config;
