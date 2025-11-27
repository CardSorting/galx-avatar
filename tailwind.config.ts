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
        // Deep charcoal base
        surface: {
          DEFAULT: '#0a0a0f',
          50: '#18181f',
          100: '#1a1a24',
          200: '#22222e',
          300: '#2a2a38',
          400: '#3a3a4a',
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
          radial-gradient(at 40% 20%, rgba(0, 240, 255, 0.15) 0px, transparent 50%),
          radial-gradient(at 80% 0%, rgba(255, 0, 170, 0.1) 0px, transparent 50%),
          radial-gradient(at 0% 50%, rgba(0, 240, 255, 0.1) 0px, transparent 50%),
          radial-gradient(at 80% 50%, rgba(255, 0, 170, 0.08) 0px, transparent 50%),
          radial-gradient(at 0% 100%, rgba(0, 240, 255, 0.08) 0px, transparent 50%)
        `,
        'glow-cyan': 'radial-gradient(circle, rgba(0, 240, 255, 0.15) 0%, transparent 70%)',
        'glow-magenta': 'radial-gradient(circle, rgba(255, 0, 170, 0.15) 0%, transparent 70%)',
      },
      boxShadow: {
        'glow-sm': '0 0 15px -3px rgba(0, 240, 255, 0.3)',
        'glow': '0 0 30px -5px rgba(0, 240, 255, 0.4)',
        'glow-lg': '0 0 50px -10px rgba(0, 240, 255, 0.5)',
        'glow-magenta': '0 0 30px -5px rgba(255, 0, 170, 0.4)',
        'inner-glow': 'inset 0 0 20px rgba(0, 240, 255, 0.1)',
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
        'spin-slow': 'spin 3s linear infinite',
        'gradient-x': 'gradientX 3s ease infinite',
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
      },
      transitionTimingFunction: {
        'bounce-in': 'cubic-bezier(0.68, -0.55, 0.265, 1.55)',
      },
    },
  },
  plugins: [],
};

export default config;
