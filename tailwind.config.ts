import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // The real values live in app/globals.css (dark and light).
        surface: "rgb(var(--c-surface) / <alpha-value>)",
        panel: "rgb(var(--c-panel) / <alpha-value>)",
        panelAlt: "rgb(var(--c-panel-alt) / <alpha-value>)",
        border: "rgb(var(--c-border) / <alpha-value>)",
        accent: "rgb(var(--c-accent) / <alpha-value>)",
        accentHover: "rgb(var(--c-accent-hover) / <alpha-value>)",
        textPrimary: "rgb(var(--c-text-primary) / <alpha-value>)",
        textMuted: "rgb(var(--c-text-muted) / <alpha-value>)",
      },
      fontFamily: {
        sans: ["Söhne", "ui-sans-serif", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
export default config;