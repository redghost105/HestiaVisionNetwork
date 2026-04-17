/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // TradingView-inspired dark with burgundy accent
        'hv-bg': '#0a0e17',
        'hv-panel': '#131722',
        'hv-panel-2': '#1b1f2e',
        'hv-border': '#2a2e39',
        'hv-text': '#d1d4dc',
        'hv-muted': '#787b86',
        'hv-accent': '#8b3a3a',
        'hv-accent-2': '#a84545',
        'hv-rose': '#b88c8c',
        'hv-taupe': '#6b5b5b',
        'hv-gold': '#c9a96e',
        'hv-green': '#26a69a',
        'hv-red': '#ef5350',
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        'hv-panel': '0 8px 24px rgba(0,0,0,0.45)',
      },
    },
  },
  plugins: [],
};
