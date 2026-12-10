import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        serif: ['Fraunces', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      colors: {
        paper: {
          50: '#FAF7F2',
          100: '#F3EDE2',
          200: '#E6DDD0',
          300: '#D4C7B4',
        },
        ink: {
          900: '#1B1A1E',
          700: '#3D3B44',
          500: '#5C5866',
          400: '#7D7888',
        },
        crest: {
          50: '#FDF2F4',
          100: '#FBE5E9',
          200: '#F5C7D0',
          300: '#EB9CA9',
          500: '#B42A3E',
          600: '#8B1E2D',
          700: '#6E1522',
          800: '#53101A',
        },
        brass: {
          50: '#FEF8EC',
          100: '#FBECC9',
          300: '#E8B959',
          600: '#A66E12',
          700: '#85550B',
        },
      },
      boxShadow: {
        paper: '0 1px 2px rgba(27, 26, 30, 0.05), 0 4px 14px rgba(27, 26, 30, 0.04)',
        'paper-lg': '0 2px 6px rgba(27, 26, 30, 0.06), 0 12px 32px rgba(27, 26, 30, 0.08)',
      },
      animation: {
        'fade-in': 'fadeIn 0.2s ease-out',
        'slide-up': 'slideUp 0.25s ease-out',
      },
      keyframes: {
        fadeIn: { from: { opacity: '0' }, to: { opacity: '1' } },
        slideUp: {
          from: { transform: 'translateY(10px)', opacity: '0' },
          to: { transform: 'translateY(0)', opacity: '1' },
        },
      },
    },
  },
  plugins: [],
} satisfies Config;
