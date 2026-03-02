/**
 * routes/simulate.js
 * ─────────────────────────────────────────────────────────────
 * POST /simulateShipment
 *
 * A pure "what-if" calculator. Runs the same riskEngine logic as
 * /analyzeShipments but NEVER touches Algorand or PostgreSQL.
 * ─────────────────────────────────────────────────────────────
 */

const express = require("express");
const router = express.Router();
const { scoreShipment, getRiskLevel } = require("../services/riskEngine");

const VALID_STATUSES = new Set(["On Time", "Delayed", "Stuck", "Delivered", "In Transit"]);

router.post("/", (req, res) => {
    try {
        // Accept { shipment: {...} } or a bare object at the root
        const raw = req.body?.shipment ?? req.body;

        // ── Validate required fields ──────────────────────────────
        const { etaDays, actualDays, status, value, pastIncidents } = raw ?? {};

        if (
            typeof etaDays !== "number" ||
            typeof actualDays !== "number" ||
            typeof value !== "number"
        ) {
            return res.status(400).json({
                success: false,
                error: "etaDays, actualDays, and value must be numbers.",
            });
        }

        if (!VALID_STATUSES.has(status)) {
            return res.status(400).json({
                success: false,
                error: `status must be one of: ${[...VALID_STATUSES].join(", ")}.`,
            });
        }

        if (typeof pastIncidents !== "boolean") {
            return res.status(400).json({
                success: false,
                error: "pastIncidents must be a boolean.",
            });
        }

        // ── Build a full shipment object (optional fields get defaults) ──
        const shipment = {
            shipmentId: raw.shipmentId ?? "SIM-001",
            supplierId: raw.supplierId ?? "SIM-SUP",
            origin: raw.origin ?? "Origin",
            destination: raw.destination ?? "Destination",
            etaDays,
            actualDays,
            status,
            value,
            pastIncidents,
        };

        // ── Score — identical logic to /analyzeShipments ──────────
        const { score, reasons } = scoreShipment(shipment);
        const riskLevel = getRiskLevel(score);

        return res.json({
            success: true,
            simulation: {
                shipment,       // full object that was scored
                riskScore: score,
                riskLevel,
                reasons,
            },
        });
    } catch (err) {
        console.error("[POST /simulateShipment] Unexpected error:", err);
        return res.status(500).json({
            success: false,
            error: "Internal server error. Check backend logs.",
        });
    }
});

module.exports = router;
