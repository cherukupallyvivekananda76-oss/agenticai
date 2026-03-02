import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
    plugins: [react()],
    server: {
        port: 5173,
        proxy: {
            // Proxy API calls to the backend during development
            "/analyzeShipments": "http://localhost:3001",
            "/alerts": "http://localhost:3001",
            "/simulateShipment": "http://localhost:3001",   // What-if drawer
            "/supplierRisk": "http://localhost:3001",   // Supplier Risk Passport
        },
    },
});
