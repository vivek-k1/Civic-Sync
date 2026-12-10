import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./src/pages/**/*.{ts,tsx}",
    "./src/components/**/*.{ts,tsx}",
    "./src/app/**/*.{ts,tsx}",
  ],
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: { "2xl": "1400px" },
    },
    extend: {
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        /* Soft semantic accents — icons, badges, side identity only */
        lavender: {
          DEFAULT: "#A78BFA",
          soft: "#F5F3FF",
          ink: "#5B21B6",
        },
        cyan: {
          DEFAULT: "#22D3EE",
          soft: "#ECFEFF",
          ink: "#0E7490",
        },
        amber: {
          DEFAULT: "#FBBF24",
          soft: "#FFFBEB",
          ink: "#B45309",
        },
        rose: {
          DEFAULT: "#FB7185",
          soft: "#FFF1F2",
          ink: "#BE123C",
        },
        emerald: {
          DEFAULT: "#34D399",
          soft: "#ECFDF5",
          ink: "#047857",
        },
        /* Legacy semantic aliases → soft modern equivalents */
        statute: {
          DEFAULT: "#22D3EE",
          glow: "#67E8F9",
          dim: "#0E7490",
        },
        prosecution: {
          DEFAULT: "#FB7185",
          glow: "#FDA4AF",
          dim: "#BE123C",
        },
        defence: {
          DEFAULT: "#34D399",
          glow: "#6EE7B7",
          dim: "#047857",
        },
        bench: {
          DEFAULT: "#FBBF24",
          glow: "#FCD34D",
          dim: "#B45309",
        },
        titanium: {
          DEFAULT: "#64748B",
          light: "#94A3B8",
          dark: "#334155",
        },
        carbon: {
          DEFAULT: "#FFFFFF",
          50: "#FFFFFF",
          100: "#F8FAFC",
          200: "#F1F5F9",
          300: "#E2E8F0",
          400: "#94A3B8",
          500: "#64748B",
          600: "#475569",
          700: "#334155",
          800: "#1E293B",
          900: "#0F172A",
          950: "#0A0A0A",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      boxShadow: {
        soft: "0 8px 30px rgb(0,0,0,0.04)",
        float: "0 20px 50px -12px rgba(15, 23, 42, 0.12)",
        "float-lg": "0 32px 64px -16px rgba(15, 23, 42, 0.14)",
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
        "pulse-soft": {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.55" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-14px)" },
        },
        "float-delayed": {
          "0%, 100%": { transform: "translateY(0px) rotate(-1deg)" },
          "50%": { transform: "translateY(-10px) rotate(1deg)" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        "pulse-soft": "pulse-soft 2.4s ease-in-out infinite",
        float: "float 7s ease-in-out infinite",
        "float-delayed": "float-delayed 8.5s ease-in-out infinite",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};

export default config;
