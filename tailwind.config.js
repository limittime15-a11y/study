/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,jsx}",
    "./components/**/*.{js,jsx}",
    "./lib/**/*.{js,jsx}"
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        ink: "#202327",
        mist: "#f4f7fb",
        panel: "#ffffff",
        line: "#dfe5ee",
        teal: "#0f766e",
        coral: "#e45645",
        amber: "#b7791f"
      },
      boxShadow: {
        soft: "0 16px 40px rgba(31, 41, 55, 0.08)"
      }
    }
  },
  plugins: []
};
