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
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
      },
    },
  },
  plugins: [],
};
