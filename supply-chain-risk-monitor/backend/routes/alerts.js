/**
 * routes/alerts.js
 * ─────────────────────────────────────────────────────────────
 * GET /alerts
 *
 * Returns all high-risk alerts confirmed on Algorand, now fetched
 * from PostgreSQL (via alertStore → db.js) instead of an in-memory
 * array.  The JSON response shape is unchanged.
 * ─────────────────────────────────────────────────────────────
 */

const express = require("express");
const router = express.Router();
const { getRecentAlerts } = require("../services/alertStore");

router.get("/", async (req, res) => {
    try {
        const alerts = await getRecentAlerts(100);
        return res.json({
            success: true,
            count: alerts.length,
            alerts,
        });
    } catch (err) {
        console.error("[GET /alerts] Unexpected error:", err);
        return res.status(500).json({ error: "Failed to fetch alerts", details: err.message });
    }
});

module.exports = router;
