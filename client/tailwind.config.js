export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: { DEFAULT: '#D01A4D', dark: '#A8123C', light: '#FDE8EE' },
        ink: '#1B1730',
        lavender: '#F0EEFB',
        mint: { DEFAULT: '#7FEFC4', dark: '#0F7A52' },
        page: '#FBF9FE',
      },
      keyframes: {
        'fade-in': { from: { opacity: '0' }, to: { opacity: '1' } },
        'pop-in': { from: { opacity: '0', transform: 'translateY(-8px) scale(0.96)' }, to: { opacity: '1', transform: 'none' } },
        'modal-in': { from: { opacity: '0', transform: 'translateY(16px) scale(0.97)' }, to: { opacity: '1', transform: 'none' } },
        'slide-down': { from: { opacity: '0', transform: 'translateY(-10px)' }, to: { opacity: '1', transform: 'none' } },
      },
      animation: {
        'fade-in': 'fade-in 0.35s ease both',
        'pop-in': 'pop-in 0.18s cubic-bezier(0.22, 1, 0.36, 1) both',
        'modal-in': 'modal-in 0.3s cubic-bezier(0.22, 1, 0.36, 1) both',
        'slide-down': 'slide-down 0.22s ease both',
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
      },
    },
  },
  plugins: [],
};
