/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#eef7fb',
          100: '#d6edf5',
          200: '#addbea',
          300: '#7cc2db',
          400: '#46a3c6',
          500: '#2587ad',
          600: '#1b6c8f',
          700: '#185774',
          800: '#174860',
          900: '#163c50',
        },
        teal: {
          50: '#effaf8',
          100: '#d4f2ec',
          200: '#a9e4da',
          300: '#73cfc1',
          400: '#43b3a4',
          500: '#2a978a',
          600: '#207a71',
          700: '#1d625b',
          800: '#1b4f4a',
          900: '#19423e',
        },
        sage: {
          50: '#f2f8f1',
          100: '#e0efdd',
          400: '#7fb874',
          500: '#5c9a51',
          600: '#477c3e',
        },
        ink: {
          900: '#10212b',
          700: '#33495a',
          500: '#5b7183',
          300: '#9fb0be',
        },
      },
      fontFamily: {
        sans: ['"Inter"', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', '"Inter"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(16,33,43,0.04), 0 4px 16px rgba(16,33,43,0.06)',
        lift: '0 8px 30px rgba(16,33,43,0.10)',
      },
      borderRadius: {
        xl2: '1.25rem',
      },
    },
  },
  plugins: [],
};
