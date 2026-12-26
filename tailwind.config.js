/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      colors: {
        surface: {
          950: '#0b1017',
          900: '#0f1620',
          850: '#141d29',
          800: '#192433',
          750: '#1f2c3e',
          700: '#27364a',
          600: '#33465e',
        },
        felt: {
          500: '#15803d',
          600: '#166534',
          700: '#14532d',
        },
      },
    },
  },
  plugins: [],
};
