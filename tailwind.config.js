/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    container: {
      center: true,
    },
    extend: {
      colors: {
        brand: {
          DEFAULT: '#6366F1',
          light: '#818CF8',
        },
        accent: {
          DEFAULT: '#6366F1',
          light: '#818CF8',
        },
        warm: {
          DEFAULT: '#E2E8F0',
          light: '#F1F5F9',
        },
        bg: '#F8FAFC',
      },
      fontFamily: {
        display: ['Inter', 'Noto Sans SC', 'sans-serif'],
        sans: ['Inter', 'Noto Sans SC', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
