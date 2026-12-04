/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        limestone: '#F5F3EE',
        parchment: '#E6E0D5',
        white: '#FFFFFF',
        charcoal: '#252724',
        stone: '#77766D',
        bronze: {
          DEFAULT: '#A68C67',
          dark: '#8A7250',
          light: '#D9C9AE',
          pale: '#F1ECE3',
        },
        sage: { DEFAULT: '#DDE5DD', ink: '#3F5B44' },
        clay: '#E9DFD7',
        sand: '#E8E4D9',
        mist: { DEFAULT: '#DCE3E8', ink: '#4A6272' },
        ochre: { DEFAULT: '#EADCB8', ink: '#8A6A22' },
        terracotta: { DEFAULT: '#EED9D2', ink: '#9B4F3D' },
        line: { DEFAULT: '#DDD8CD', strong: '#CDC7B9' },
      },
      fontFamily: {
        sans: ['Manrope', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['DM Serif Display', 'Georgia', 'serif'],
      },
      borderRadius: {
        sm: '6px',
        DEFAULT: '8px',
        md: '8px',
        lg: '10px',
        xl: '12px',
        '2xl': '14px',
      },
      boxShadow: {
        hairline: '0 1px 0 rgba(37, 39, 36, 0.03)',
        card: '0 1px 2px rgba(37, 39, 36, 0.03), 0 8px 24px rgba(37, 39, 36, 0.035)',
        raised: '0 2px 4px rgba(37, 39, 36, 0.05), 0 16px 40px rgba(37, 39, 36, 0.07)',
        overlay: '0 24px 60px rgba(37, 39, 36, 0.18)',
      },
      transitionTimingFunction: {
        editorial: 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
    },
  },
  plugins: [],
};
