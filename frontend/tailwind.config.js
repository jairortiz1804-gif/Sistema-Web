/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // Paleta basada en los wireframes de CRISMA
        brand: {
          50:  '#eef3fb',
          100: '#d6e2f2',
          200: '#a9c0e3',
          300: '#7a9ed2',
          400: '#4c7cc0',
          500: '#2e5ea8',
          600: '#1d4a8c',
          700: '#163a73',
          800: '#0f2b58',
          900: '#0a2e5c',  // azul principal del header
          950: '#061a3a'
        },
        ink: {
          50:  '#f5f7fa',
          100: '#e4e9f0',
          200: '#c6d0dd',
          300: '#9aa8bc',
          400: '#6b7a91',
          500: '#4b5b74',
          600: '#3a4862',
          700: '#2a3650',
          800: '#1a2438',  // fondo principal dark
          900: '#0f1624',  // sidebar
          950: '#080c16'   // fondo mas oscuro
        }
      },
      fontFamily: {
        sans: ['-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'Helvetica', 'Arial', 'sans-serif']
      }
    }
  },
  plugins: []
};
