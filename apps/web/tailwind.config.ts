import type { Config } from "tailwindcss";
import animate from "tailwindcss-animate";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
    "../../packages/**/*.{ts,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        muted: "var(--muted)",
        line: "var(--line)",
        card: "var(--card)",
        gold: {
          DEFAULT: "var(--gold)",
          soft: "var(--gold-soft)"
        },
        demo: {
          DEFAULT: "var(--demo)"
        },
        real: {
          DEFAULT: "var(--real)"
        }
      },
      fontFamily: {
        sans: ["var(--font-space-grotesk)", "sans-serif"],
        mono: ["var(--font-ibm-plex-mono)", "monospace"]
      },
      boxShadow: {
        glow: "0 0 0 1px rgba(255,255,255,0.06), 0 18px 60px rgba(0,0,0,0.34)",
        soft: "0 18px 60px rgba(0,0,0,0.24)"
      },
      backgroundImage: {
        "hero-grid":
          "radial-gradient(circle at top, rgba(245, 201, 106, 0.16), transparent 38%), linear-gradient(180deg, rgba(255,255,255,0.04), transparent 30%), linear-gradient(135deg, rgba(255,255,255,0.02) 25%, transparent 25%)",
        "panel-glow":
          "radial-gradient(circle at top left, rgba(245, 201, 106, 0.12), transparent 40%), linear-gradient(180deg, rgba(255,255,255,0.02), transparent)"
      }
    }
  },
  plugins: [animate]
};

export default config;
