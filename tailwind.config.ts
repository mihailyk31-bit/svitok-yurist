import type { Config } from 'tailwindcss'

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: ['class', '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: {
        // Theme-adaptive via CSS custom properties — both solid and /opacity modifiers work
        base:      { DEFAULT: 'rgb(var(--color-base-rgb)      / <alpha-value>)' },
        card:      { DEFAULT: 'rgb(var(--color-card-rgb)      / <alpha-value>)' },
        border:    { DEFAULT: 'rgb(var(--color-border-rgb)    / <alpha-value>)' },
        primary:   { DEFAULT: 'rgb(var(--color-primary-rgb)   / <alpha-value>)' },
        secondary: { DEFAULT: 'rgb(var(--color-secondary-rgb) / <alpha-value>)' },
        // Semantic — same in both themes
        accent:  { DEFAULT: '#2563EB' },
        success: { DEFAULT: '#22C55E' },
        warning: { DEFAULT: '#F59E0B' },
        danger:  { DEFAULT: '#EF4444' },
      },
      fontFamily: {
        sans: ['Satoshi', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      fontSize: {
        '2xs': ['0.625rem', { lineHeight: '0.875rem' }],
      },
      transitionTimingFunction: {
        micro:  'cubic-bezier(0.25, 0.46, 0.45, 0.94)',
        enter:  'cubic-bezier(0.22, 1, 0.36, 1)',
        exit:   'cubic-bezier(0.22, 1, 0.36, 1)',
      },
      transitionDuration: {
        micro:  '150ms',
        enter:  '280ms',
        exit:   '200ms',
      },
      keyframes: {
        'fade-in': {
          from: { opacity: '0', transform: 'translateY(6px) scale(0.98)' },
          to:   { opacity: '1', transform: 'translateY(0)   scale(1)' },
        },
        'slide-in-right': {
          from: { opacity: '0', transform: 'translateX(16px)' },
          to:   { opacity: '1', transform: 'translateX(0)' },
        },
        shimmer: {
          from: { backgroundPosition: '-200% 0' },
          to:   { backgroundPosition: '200% 0' },
        },
        pulse: {
          '0%, 100%': { opacity: '1' },
          '50%':      { opacity: '0.4' },
        },
      },
      animation: {
        'fade-in':        'fade-in 280ms cubic-bezier(0.22, 1, 0.36, 1) both',
        'slide-in-right': 'slide-in-right 280ms cubic-bezier(0.22, 1, 0.36, 1) both',
        shimmer:          'shimmer 2.2s linear infinite',
        pulse:            'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },
      backgroundSize: {
        shimmer: '400% 100%',
      },
      spacing: {
        '18': '4.5rem',
        '88': '22rem',
        '100': '25rem',
        '112': '28rem',
        '128': '32rem',
      },
      borderRadius: {
        '4xl': '2rem',
      },
    },
  },
  plugins: [],
}

export default config
