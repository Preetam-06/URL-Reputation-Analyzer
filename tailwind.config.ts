import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        void: "var(--c-void)",
        panel: "var(--c-panel)",
        "panel-raised": "var(--c-panel-raised)",
        line: "var(--c-line)",
        "line-soft": "var(--c-line-soft)",
        ink: "var(--c-ink)",
        dim: "var(--c-dim)",
        faint: "var(--c-faint)",
        brand: "#5EEAD4",
        "brand-dim": "#1F3A38",
        safe: "#34D399",
        low: "#A3E635",
        medium: "#FBBF24",
        high: "#FB923C",
        malicious: "#F87171",
        "malicious-strong": "#DC2626"
      },
      fontFamily: {
        mono: ["var(--font-mono)", "ui-monospace", "SFMono-Regular", "monospace"],
        sans: ["var(--font-sans)", "ui-sans-serif", "system-ui", "sans-serif"]
      },
      boxShadow: {
        glow: "0 0 0 1px rgba(94,234,212,0.15), 0 0 24px rgba(94,234,212,0.08)"
      },
      keyframes: {
        sweep: {
          "0%": { transform: "rotate(0deg)" },
          "100%": { transform: "rotate(360deg)" }
        },
        blink: {
          "0%, 49%": { opacity: "1" },
          "50%, 100%": { opacity: "0" }
        },
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" }
        }
      },
      animation: {
        sweep: "sweep 3s linear infinite",
        blink: "blink 1s step-start infinite",
        "fade-up": "fade-up 0.35s ease-out both"
      }
    }
  },
  plugins: []
};

export default config;
