/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        espresso: {
          950: '#140C08',
          900: '#1E130D',
          800: '#2D1D14',
          700: '#3E271A',
          600: '#553624',
        },
        caramel: {
          700: '#8E5A31',
          600: '#A96E3E',
          500: '#C68B59',
          400: '#D6A476',
          300: '#E5C39F',
        },
        cream: {
          50: '#FFFDF9',
          100: '#FAF5ED',
          200: '#F3E9DA',
          300: '#E8D9C3',
          400: '#D9C3A5',
        },
        gold: {
          600: '#B18B24',
          500: '#C9A227',
          400: '#D9B94E',
          300: '#E8D284',
          200: '#F2E5B7',
        },
      },
      fontFamily: {
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
        display: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        luxe: '0 24px 60px -18px rgba(20, 12, 8, 0.35)',
        soft: '0 12px 35px -12px rgba(45, 29, 20, 0.16)',
        gold: '0 0 36px -8px rgba(201, 162, 39, 0.45)',
      },
      keyframes: {
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        steam: {
          '0%': { transform: 'translateY(0) scaleX(1)', opacity: '0' },
          '40%': { opacity: '0.6' },
          '100%': { transform: 'translateY(-18px) scaleX(1.25)', opacity: '0' },
        },
      },
      animation: {
        shimmer: 'shimmer 2.8s linear infinite',
        steam: 'steam 2.2s ease-out infinite',
      },
    },
  },
  plugins: [],
};
