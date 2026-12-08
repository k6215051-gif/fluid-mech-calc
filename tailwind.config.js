/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ivory: '#FAF9F6',
        surface: '#FFFFFF',
        ink: '#263238',
        muted: '#718096',
        gold: {
          DEFAULT: '#B58A3A',
          light: '#F4E8C8',
          dark: '#8F6A26',
        },
        border: '#E9E3D7',
        success: '#36856B',
        warning: '#D49A35',
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        card: '0 1px 3px rgba(38, 50, 56, 0.05), 0 1px 2px rgba(38, 50, 56, 0.03)',
        elevated: '0 6px 20px rgba(38, 50, 56, 0.07), 0 2px 6px rgba(38, 50, 56, 0.04)',
      },
    },
  },
  plugins: [],
};
