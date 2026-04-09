import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './app/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './lib/**/*.{ts,tsx}',
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        background: '#06070B',
        surface: '#0D0E15',
        'surface-2': '#13141F',
        border: '#1A1B26',
        'border-2': '#252636',
        violet: {
          DEFAULT: '#8B5CF6',
          hover: '#7C3AED',
          muted: '#4C1D95',
          subtle: 'rgba(139, 92, 246, 0.1)',
        },
        cyan: {
          DEFAULT: '#06B6D4',
          hover: '#0891B2',
          muted: '#164E63',
          subtle: 'rgba(6, 182, 212, 0.1)',
        },
        text: {
          primary: '#FFFFFF',
          secondary: '#94A3B8',
          muted: '#64748B',
          disabled: '#374151',
        },
        status: {
          open: '#10B981',
          'open-bg': 'rgba(16, 185, 129, 0.1)',
          active: '#8B5CF6',
          'active-bg': 'rgba(139, 92, 246, 0.1)',
          defaulted: '#EF4444',
          'defaulted-bg': 'rgba(239, 68, 68, 0.1)',
          complete: '#06B6D4',
          'complete-bg': 'rgba(6, 182, 212, 0.1)',
        },
        success: '#10B981',
        warning: '#F59E0B',
        error: '#EF4444',
      },
      fontFamily: {
        sans: ['var(--font-satoshi)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-jetbrains)', 'ui-monospace', 'monospace'],
      },
      borderRadius: {
        DEFAULT: '8px',
        lg: '12px',
        xl: '16px',
        '2xl': '20px',
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
        'gradient-violet':
          'linear-gradient(135deg, rgba(139, 92, 246, 0.15) 0%, transparent 60%)',
        'gradient-cyan':
          'linear-gradient(135deg, rgba(6, 182, 212, 0.15) 0%, transparent 60%)',
        'card-glow':
          'linear-gradient(180deg, rgba(139, 92, 246, 0.05) 0%, transparent 100%)',
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'fade-in': 'fadeIn 0.2s ease-in-out',
        'slide-up': 'slideUp 0.3s ease-out',
        'proof-progress': 'proofProgress 45s linear forwards',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { transform: 'translateY(8px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        proofProgress: {
          '0%': { width: '0%' },
          '100%': { width: '100%' },
        },
      },
      boxShadow: {
        glow: '0 0 20px rgba(139, 92, 246, 0.3)',
        'glow-cyan': '0 0 20px rgba(6, 182, 212, 0.3)',
        card: '0 1px 3px rgba(0, 0, 0, 0.5), 0 1px 2px rgba(0, 0, 0, 0.3)',
      },
    },
  },
  plugins: [],
};

export default config;
