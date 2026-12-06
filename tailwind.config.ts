import type { Config } from "tailwindcss";

const ksaColor = (name: string, fallback: string) => `var(--ksa-${name}, ${fallback})`;

const config: Config = {
  darkMode: "class",
  content: ["./app/**/*.{js,ts,jsx,tsx,mdx}", "./components/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        academy: {
          burgundy: "#a51f3d",
          blue: "#173d70",
          navy: "#12325f",
          red: "#b12040",
        },
        navy: {
          DEFAULT: ksaColor("navy", "#0f2340"),
          2: ksaColor("navy-2", "#1b3a63"),
        },
        orange: {
          DEFAULT: ksaColor("orange", "#e85d25"),
          d: ksaColor("orange-d", "#b7430f"),
          strong: ksaColor("orange-strong", "#e85d25"),
          stronger: ksaColor("orange-stronger", "#b7430f"),
        },
        paper: ksaColor("paper", "#f4f2ec"),
        card: {
          DEFAULT: ksaColor("card", "#ffffff"),
          foreground: ksaColor("card-foreground", "#151515"),
        },
        line: ksaColor("line", "#e3e0d6"),
        ink: {
          DEFAULT: ksaColor("ink", "#151515"),
          2: ksaColor("ink-2", "#5b5b55"),
          3: ksaColor("ink-3", "#8a8a82"),
        },
        green: {
          DEFAULT: ksaColor("green", "#1f7a4d"),
          bg: ksaColor("green-bg", "#e6f3ea"),
        },
        amber: {
          DEFAULT: ksaColor("amber", "#b7791f"),
          bg: ksaColor("amber-bg", "#fbf0dc"),
        },
        red: {
          DEFAULT: ksaColor("red", "#b23a2e"),
          bg: ksaColor("red-bg", "#fbe9e6"),
        },
        input: ksaColor("input", "#d9d5c8"),
        "button-hover": ksaColor("button-hover", "#f4f2ec"),
        accent: {
          DEFAULT: ksaColor("accent", "#fbe7dc"),
          foreground: ksaColor("accent-foreground", "#b7430f"),
        },
        background: ksaColor("background", "#f4f2ec"),
        foreground: ksaColor("foreground", "#151515"),
        primary: {
          DEFAULT: ksaColor("primary", "#e85d25"),
          foreground: ksaColor("primary-foreground", "#ffffff"),
        },
        secondary: {
          DEFAULT: ksaColor("secondary", "#eceadf"),
          foreground: ksaColor("secondary-foreground", "#0f2340"),
        },
        muted: {
          DEFAULT: ksaColor("muted", "#eeece4"),
          foreground: ksaColor("muted-foreground", "#5b5b55"),
        },
        destructive: {
          DEFAULT: ksaColor("destructive", "#b23a2e"),
          foreground: ksaColor("destructive-foreground", "#ffffff"),
        },
        popover: {
          DEFAULT: ksaColor("popover", "#ffffff"),
          foreground: ksaColor("popover-foreground", "#151515"),
        },
        ring: ksaColor("ring", "#e85d25"),
      },
      fontFamily: {
        sans: ["var(--font-inter)", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["var(--font-space-grotesk)", "var(--font-inter)", "sans-serif"],
        mono: ["var(--font-jetbrains-mono)", "ui-monospace", "monospace"],
      },
    },
  },
  plugins: [],
};

export default config;
