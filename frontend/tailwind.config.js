/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: [
    "./index.html",
    "./src/**/*.{js,jsx}",
  ],
  theme: {
    extend: {
      colors: {
        "dark-bg": "#0f172a",        // slate-900
        "dark-card": "#020617",      // slate-950
        "dark-text": "#e5e7eb",      // gray-200
        "dark-muted": "#9ca3af",     // gray-400
        "dark-border": "#1e293b",    // slate-800

        "accent-primary": "#6366f1", // indigo-500
        "accent-secondary": "#8b5cf6", // cyan-400
        "accent-error": "#ef4444",   // red-500
      },
    },
  },
  plugins: [],
};
