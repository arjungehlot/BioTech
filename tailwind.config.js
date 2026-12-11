/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: { sans: ['Inter', 'ui-sans-serif', 'system-ui', 'Segoe UI', 'Roboto', 'sans-serif'] },
      colors: {
        primary: { 50: '#effaf3', 100: '#d8f3e2', 200: '#b3e6c8', 300: '#82d3a6', 400: '#4dba80', 500: '#2a9d62', 600: '#1e7f4e', 700: '#196641', 800: '#175136', 900: '#14432e' },
        navy: { 50: '#f1f4f9', 100: '#e1e7f1', 200: '#c5cfe2', 500: '#4a5d85', 700: '#1f2f52', 800: '#16233f', 900: '#0f1a30' },
        canvas: '#F7F9FC',
      },
      borderRadius: { xl: '12px', '2xl': '14px' },
      boxShadow: { soft: '0 1px 2px rgba(16,24,40,.04), 0 1px 3px rgba(16,24,40,.06)', lift: '0 8px 24px rgba(16,24,40,.10)', drawer: '-12px 0 40px rgba(16,24,40,.14)' },
    },
  },
  plugins: [],
};
