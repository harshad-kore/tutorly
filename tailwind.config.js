/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#f3f5f9',
          100: '#e6ebf2',
          200: '#cbd5e4',
          300: '#a6b7cf',
          400: '#6f87ab',
          500: '#3f5275',
          600: '#2e3d58',
          700: '#243046',
          800: '#1b2435',
          900: '#141b28',
        },
        sand: {
          50: '#faf6f0',
          100: '#f5efe6',
          200: '#e7d4ba',
          300: '#dcc19d',
          400: '#d6b489',
          500: '#b88c58',
          600: '#8f693c',
          800: '#5a4021',
        },
      },
      fontFamily: {
        sans: [
          'Plus Jakarta Sans',
          'Inter',
          'system-ui',
          '-apple-system',
          'BlinkMacSystemFont',
          'Segoe UI',
          'sans-serif',
        ],
      },
    },
  },
  plugins: [],
};
