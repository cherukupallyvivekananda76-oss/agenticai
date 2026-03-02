/**
 * server.js
 * ─────────────────────────────────────────────────────────────
 * Supply Chain Risk Monitor — Express Server
 * Port: 3001 (configure via PORT env var)
 * ─────────────────────────────────────────────────────────────
 */

require("dotenv").config();
const express = require("express");
const cors = require("cors");
const { getSenderAddress } = require("./services/algorandLogger");

const app = express();
const PORT = process.env.PORT || 3001;

// ── Middleware ────────────────────────────────────────────────
app.use(cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
    methods: ["GET", "POST"],
    allowedHeaders: ["Content-Type"],
}));
app.use(express.json({ limit: "1mb" }));

// ── Routes ────────────────────────────────────────────────────
app.use("/analyzeShipments", require("./routes/analyze"));
app.use("/alerts", require("./routes/alerts"));
app.use("/simulateShipment", require("./routes/simulate"));      // what-if — no Algorand/DB
app.use("/supplierRisk", require("./routes/supplierRisk"));  // on-chain supplier passport

// ── Health check ──────────────────────────────────────────────
app.get("/", (req, res) => {
    res.json({
        status: "ok",
        service: "Supply Chain Risk Monitor",
        version: "1.0.0",
        algorandAddress: getSenderAddress(),
        endpoints: {
            analyze: "POST /analyzeShipments",
            alerts: "GET  /alerts",
        },
    });
});

// ── 404 handler ───────────────────────────────────────────────
app.use((req, res) => {
    res.status(404).json({ error: "Endpoint not found" });
});

// ── Start ─────────────────────────────────────────────────────
app.listen(PORT, () => {
    console.log(`\n🚀 Supply Chain Risk Monitor API running on http://localhost:${PORT}`);
    console.log(`📦 Algorand sender address: ${getSenderAddress()}`);
    console.log(
        `💡 Make sure AlgoKit localnet is running: algokit localnet start\n`
    );
});
