/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Bebas Neue"', 'Impact', 'sans-serif'],
        body: ['"DM Sans"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      colors: {
        brand: {
          black: '#0a0a0a',
          white: '#f5f5f0',
          yellow: '#f5c518',
          red: '#e63946',
          gray: {
            900: '#111111',
            800: '#1a1a1a',
            700: '#2a2a2a',
            600: '#3a3a3a',
            500: '#555555',
            400: '#888888',
            300: '#aaaaaa',
          },
        },
      },
      animation: {
        'card-flip': 'cardFlip 0.6s ease-in-out',
        'winner-glow': 'winnerGlow 1s ease-in-out infinite alternate',
        'slide-up': 'slideUp 0.4s ease-out',
        'fade-in': 'fadeIn 0.3s ease-out',
        'pulse-slow': 'pulse 3s ease-in-out infinite',
        'bounce-in': 'bounceIn 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275)',
      },
      keyframes: {
        cardFlip: {
          '0%': { transform: 'rotateY(90deg)', opacity: '0' },
          '100%': { transform: 'rotateY(0deg)', opacity: '1' },
        },
        winnerGlow: {
          '0%': { boxShadow: '0 0 20px #f5c518, 0 0 40px #f5c518' },
          '100%': { boxShadow: '0 0 40px #f5c518, 0 0 80px #f5c518, 0 0 120px #f5c518' },
        },
        slideUp: {
          '0%': { transform: 'translateY(20px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        bounceIn: {
          '0%': { transform: 'scale(0.3)', opacity: '0' },
          '50%': { transform: 'scale(1.05)' },
          '70%': { transform: 'scale(0.9)' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
      },
    },
  },
  plugins: [],
};
