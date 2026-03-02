/**
 * routes/analyze.js
 * ─────────────────────────────────────────────────────────────
 * POST /analyzeShipments
 *
 * Accepts an array of shipment objects (or { shipments: [...] }),
 * scores each one, logs high-risk (score >= 70) alerts to Algorand,
 * and returns the enriched array with risk data + txIds.
 * ─────────────────────────────────────────────────────────────
 */

const express = require("express");
const router = express.Router();
const { scoreShipment, getRiskLevel } = require("../services/riskEngine");
const { logAlertToAlgorand, getExplorerUrl } = require("../services/algorandLogger");
const { addAlert } = require("../services/alertStore");

const HIGH_RISK_THRESHOLD = 70;

router.post("/", async (req, res) => {
    try {
        // Accept either a root array or { shipments: [...] }
        const shipments = Array.isArray(req.body)
            ? req.body
            : req.body.shipments;

        if (!Array.isArray(shipments) || shipments.length === 0) {
            return res.status(400).json({
                error: "Expected a non-empty array of shipments (or { shipments: [...] })",
            });
        }

        const results = [];

        // Process shipments sequentially so Algorand calls don't flood the node
        for (const shipment of shipments) {
            const { score, reasons } = scoreShipment(shipment);
            const riskLevel = getRiskLevel(score);
            const timestamp = new Date().toISOString();

            const result = {
                ...shipment,
                riskScore: score,
                riskLevel,
                reasons,
                timestamp,
                txId: null,
                explorerUrl: null,
            };

            // Log HIGH-risk shipments to Algorand
            if (score >= HIGH_RISK_THRESHOLD) {
                const alertPayload = {
                    shipmentId: shipment.shipmentId,
                    supplierId: shipment.supplierId,
                    riskScore: score,
                    riskLevel,
                    reasons,
                    timestamp,
                };

                const txId = await logAlertToAlgorand(alertPayload);
                result.txId = txId;
                result.explorerUrl = txId ? getExplorerUrl(txId) : null;

                // Persist alert to PostgreSQL (non-blocking — DB failure won't fail the response)
                try {
                    await addAlert({
                        ...alertPayload,
                        origin: shipment.origin,
                        destination: shipment.destination,
                        value: shipment.value,
                        txId,
                        explorerUrl: result.explorerUrl,
                    });
                } catch (dbErr) {
                    console.warn(`[/analyzeShipments] DB persist failed for ${shipment.shipmentId}:`, dbErr.message);
                }
            }

            results.push(result);
        }

        const highRiskCount = results.filter(
            (r) => r.riskScore >= HIGH_RISK_THRESHOLD
        ).length;

        return res.json({
            success: true,
            analyzed: results.length,
            highRiskCount,
            results,
        });
    } catch (err) {
        console.error("[/analyzeShipments] Unexpected error:", err);
        return res.status(500).json({ error: "Internal server error", details: err.message });
    }
});

module.exports = router;
