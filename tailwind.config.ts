import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        bg: { DEFAULT: '#0a0e1a', soft: '#111726', card: '#151c2e', hover: '#1a2238' },
        border: { DEFAULT: '#1f2940', soft: '#2a3654' },
        accent: { DEFAULT: '#3b82f6', soft: '#1e40af', glow: '#60a5fa' },
        ok: '#10b981',
        warn: '#f59e0b',
        bad: '#ef4444',
        muted: '#64748b',
        text: { DEFAULT: '#e2e8f0', dim: '#94a3b8' },
      },
      fontFamily: {
        sans: ['ui-sans-serif', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      boxShadow: {
        glow: '0 0 0 1px rgba(59,130,246,0.3), 0 8px 24px -8px rgba(59,130,246,0.4)',
        card: '0 1px 0 rgba(255,255,255,0.04) inset, 0 8px 24px -16px rgba(0,0,0,0.6)',
      },
    },
  },
  plugins: [],
};
export default config;
