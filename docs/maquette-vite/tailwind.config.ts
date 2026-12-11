import type { Config } from "tailwindcss";

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: { sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"] },
      colors: {
        ink: "#0b0b0c", "ink-soft": "#6e6e73", panel: "#f3f3f4", win: "#121214",
        accent: { 300: "#ffb57a", 500: "#ff6b1a" },
      },
      keyframes: {
        rise: { from: { opacity: "0", transform: "translateY(6px)" }, to: { opacity: "1", transform: "none" } },
        pulse2: { "0%,100%": { opacity: ".5" }, "50%": { opacity: "1" } },
        sweep: { to: { transform: "rotate(360deg)" } },
      },
      animation: { rise: "rise .4s cubic-bezier(.2,.7,.2,1) both", pulse2: "pulse2 1.4s ease-in-out infinite", sweep: "sweep 3.2s linear infinite" },
    },
  },
  plugins: [],
} satisfies Config;
