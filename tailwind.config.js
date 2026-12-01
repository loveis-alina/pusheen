/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        milk: {
          50: "#FFFDFB",
          100: "#FFFBF7",
          200: "#FDF3EB",
          300: "#F7E5DA"
        },
        blush: {
          50: "#FFF5F7",
          100: "#FFEAF0",
          200: "#FDE2E8",
          300: "#FAD2DC",
          400: "#F4A7B9",
          500: "#FF7B9C",
          600: "#FF5C8A"
        },
        cocoa: {
          900: "#4A3531",
          700: "#6E534D",
          500: "#947972"
        },
        brass: {
          400: "#E8BC88",
          500: "#D49B6A",
          600: "#B57B4C"
        }
      },
      fontFamily: {
        sans: ['"Nunito"', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        script: ['"Caveat"', 'cursive'],
        mono: ['"JetBrains Mono"', 'monospace']
      }
    }
  },
  plugins: []
};
