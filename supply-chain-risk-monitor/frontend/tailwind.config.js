/** @type {import('tailwindcss').Config} */
export default {
    content: ["./index.html", "./src/**/*.{js,jsx}"],
    theme: {
        extend: {
            fontFamily: {
                sans: ["Inter", "system-ui", "sans-serif"],
                mono: ["JetBrains Mono", "monospace"],
            },
            colors: {
                // Dark logistics brand palette
                navy: {
                    950: "#040b1a",
                    900: "#0a0f1e",
                    800: "#0d1526",
                    700: "#111d35",
                    600: "#162244",
                },
                cyan: {
                    400: "#22d3ee",
                    500: "#06b6d4",
                    600: "#0891b2",
                },
                amber: {
                    400: "#fbbf24",
                    500: "#f59e0b",
                },
                risk: {
                    low: "#10b981", // emerald
                    medium: "#f59e0b", // amber
                    high: "#ef4444", // red
                },
            },
            backgroundImage: {
                "hero-gradient":
                    "linear-gradient(135deg, #040b1a 0%, #0a0f1e 50%, #060d20 100%)",
                "card-gradient":
                    "linear-gradient(145deg, rgba(22,34,68,0.8) 0%, rgba(13,21,38,0.9) 100%)",
            },
            animation: {
                "pulse-slow": "pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite",
                "fade-in": "fadeIn 0.4s ease-out",
                "slide-up": "slideUp 0.5s ease-out",
            },
            keyframes: {
                fadeIn: {
                    "0%": { opacity: "0" },
                    "100%": { opacity: "1" },
                },
                slideUp: {
                    "0%": { opacity: "0", transform: "translateY(16px)" },
                    "100%": { opacity: "1", transform: "translateY(0)" },
                },
            },
        },
    },
    plugins: [],
};
