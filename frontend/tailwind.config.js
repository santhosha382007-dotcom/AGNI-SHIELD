/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#f0fdf4',
          500: '#22c55e',
          600: '#16a34a',
          700: '#15803d',
        },
        firesafe: {
          orange: '#ea580c',
          red: '#dc2626',
          dark: '#0f172a',
          surface: '#1e293b',
          card: '#182234',
          border: '#334155'
        }
      }
    },
  },
  plugins: [],
}
