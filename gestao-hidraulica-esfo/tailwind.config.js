/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: { sans: ['Roboto', 'system-ui', 'sans-serif'], display: ['"Barlow Condensed"', 'Roboto', 'sans-serif'] },
      colors: {
        navy: { 50: '#eef1f7', 100: '#d9dfeb', 200: '#b3bfd6', 300: '#8395b8', 400: '#566c96', 500: '#34497a', 600: '#22356a', 700: '#18285a', 800: '#111d44', 900: '#0a1230' },
        gold: { 100: '#fff6d6', 200: '#fdeaa3', 300: '#ffdf6e', 400: '#f5c400', 500: '#e0b000', 600: '#c79a00', 700: '#8a6a00' },
        graphite: { 600: '#4b5563', 700: '#374151', 800: '#1f2937', 900: '#111827' },
      },
    },
  },
  plugins: [],
};
