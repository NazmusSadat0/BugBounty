export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "Fira Code", "monospace"],
      },
      colors: {
        bg: "#090b10",
        surface: "#10141f",
        panel: "#151a27",
        border: "#22293b",
        accent: "#a3e635",
      },
    },
  },
  plugins: [],
};