/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{ts,tsx}", "./src/index.html"],
  theme: {
    extend: {
      colors: {
        navy: {
          base: "#0A0F1E",
          panel: "#101828",
          panel2: "#0D1526",
          line: "rgba(255,255,255,0.06)",
          accent: "#3B82F6",
          accentSoft: "rgba(59,130,246,0.12)"
        }
      }
    }
  },
  plugins: []
};
