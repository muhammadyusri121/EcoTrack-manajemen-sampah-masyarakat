/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ["class"],
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: "#065F46",
          foreground: "#FFFFFF",
        },
        secondary: {
          DEFAULT: "#D1FAE5",
          foreground: "#064E3B",
        },
        accent: {
          DEFAULT: "#D97706",
          foreground: "#FFFFFF",
        },
        background: {
          DEFAULT: "#F9FAFB",
          paper: "#FFFFFF",
        },
        text: {
          primary: "#111827",
          secondary: "#4B5563",
          muted: "#9CA3AF",
        },
        status: {
          success: "#10B981",
          warning: "#F59E0B",
          error: "#EF4444",
          info: "#3B82F6",
        },
        border: "#E5E7EB",
        input: "#E5E7EB",
        ring: "#065F46",
      },
      fontFamily: {
        heading: ['Outfit', 'sans-serif'],
        body: ['Plus Jakarta Sans', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      borderRadius: {
        lg: "0.75rem",
        md: "0.5rem",
        sm: "0.25rem",
      },
      boxShadow: {
        'card': '0 2px 8px rgba(0,0,0,0.04)',
        'floating': '0 12px 24px rgba(6,95,70,0.15)',
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};