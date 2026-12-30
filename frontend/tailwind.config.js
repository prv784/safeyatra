/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: { sans: ['"Public Sans"', 'system-ui', 'Segoe UI', 'Arial', 'sans-serif'] },
      colors: {
        navy: { 50: '#f1f4f9', 100: '#dde5f0', 200: '#b9c8de', 300: '#8da4c6', 400: '#5f7fae', 500: '#3f6091', 600: '#2f4b77', 700: '#1f3a5f', 800: '#172e4d', 900: '#0f2038' },
        leaf: { 50: '#eef7f1', 100: '#d5ebdc', 200: '#aed7bd', 500: '#3a9468', 600: '#2d7d56', 700: '#256646' },
      },
    },
  },
  plugins: [],
};
