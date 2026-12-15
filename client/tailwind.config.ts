import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Bricolage Grotesque"', 'system-ui', 'sans-serif'],
        sans: ['"DM Sans"', 'system-ui', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'monospace'],
      },
      colors: {
        paper: '#F6F1E7',
        surface: '#EDE6D8',
        ink: '#151A2D',
        muted: '#4A5168',
        edge: '#151A2D',
        brand: '#E4572E',
        dark: '#151A2D',
        line1: '#E4572E',
        line2: '#17A2A2',
        line3: '#F2B134',
        line4: '#6C4AB6',
      },
      boxShadow: {
        'transit-sm': '2px 2px 0px #151A2D',
        transit: '4px 4px 0px #151A2D',
        'transit-lg': '6px 6px 0px #151A2D',
      },
      transitionTimingFunction: {
        transit: 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
    },
  },
  plugins: [],
} satisfies Config;
