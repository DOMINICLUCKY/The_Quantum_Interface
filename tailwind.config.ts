import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      boxShadow: {
        glow: '0 0 0 1px rgba(255,255,255,0.12), 0 20px 80px rgba(0,0,0,0.35)'
      },
      transitionProperty: {
        realm: 'background-color, border-color, color, box-shadow, transform, opacity'
      }
    }
  },
  plugins: []
};

export default config;