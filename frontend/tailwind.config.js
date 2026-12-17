/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        saheli: {
          navy: "#002970",
          blue: "#0052CC",
          cyan: "#00BAF2",
          sky: "#E6F7FD",
          ice: "#F4F9FE",
          ink: "#0F172A",
        },
      },
      fontFamily: {
        sans: ["Inter", "Noto Sans", "Noto Sans Telugu", "Noto Sans Devanagari", "Noto Sans Tamil", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
