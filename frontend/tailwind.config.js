/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Clinical medical dark-mode palette
        medical: {
          bg: "#0B0F19",       // Deep Slate background
          panel: "#161D30",    // Elevated Slate panel
          border: "#243150",   // Borders
          accent: "#0E7490",   // Teal accent
          textMuted: "#94A3B8" // Muted gray text
        },
        // Classification color codes matching classes:
        // [0: Incipiente, 1: Profunda, 2: Conducto, 3: Pérdida Ósea]
        clinical: {
          incipient: "#FBBF24", // Amber/Yellow
          deep: "#EF4444",      // Red/Rose
          rootcanal: "#8B5CF6", // Violet/Purple
          boneloss: "#F97316"   // Orange
        }
      },
      fontFamily: {
        sans: ["Outfit", "Inter", "sans-serif"],
      },
    },
  },
  plugins: [],
}
