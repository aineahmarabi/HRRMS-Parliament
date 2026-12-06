const token = (name) => `rgb(var(--${name}) / <alpha-value>)`;

/** @type {import("tailwindcss").Config} */
const config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        background: token("background"),
        surface: token("surface"),
        foreground: token("foreground"),
        muted: { DEFAULT: token("muted"), foreground: token("muted-foreground") },
        border: token("border"),
        primary: { DEFAULT: token("primary"), foreground: token("primary-foreground"), soft: token("primary-soft") },
        accent: { DEFAULT: token("accent"), foreground: token("accent-foreground"), soft: token("accent-soft") },
        gold: { DEFAULT: token("gold"), soft: token("gold-soft") },
        danger: token("danger"),
        warning: { DEFAULT: token("warning"), soft: token("warning-soft") },
        success: { DEFAULT: token("success"), soft: token("success-soft") },
        info: { DEFAULT: token("info"), soft: token("info-soft") },
        neutral: { DEFAULT: token("neutral"), soft: token("neutral-soft") },
        flag: { black: token("flag-black"), red: token("flag-red"), green: token("flag-green") },
      },
      fontFamily: {
        serif: ["var(--font-serif)", "Georgia", "serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      boxShadow: { card: "var(--shadow-card)", pop: "var(--shadow-pop)" },
      borderRadius: { DEFAULT: "0.375rem", lg: "0.5rem" },
    },
  },
  plugins: [],
};
export default config;
