/**
 * routes/supplierRisk.js
 * ──────────────────────────────────────────────────────────────────────
 * GET /supplierRisk/:supplierId
 *
 * Reads the per-supplier incident counter directly from Algorand global
 * app state — NO database involved.
 *
 * How it works:
 *   1. Fetch the app's global state via algod.
 *   2. Find the key "inc:<supplierId>" (base64-encoded in the API response).
 *   3. Return { supplierId, incidentCount, reputation }.
 *
 * Reputation thresholds:
 *   0–1  → TRUSTED
 *   2–3  → MODERATE_RISK
 *   ≥ 4  → HIGH_RISK
 *
 * NOTE: If ALGO_APP_ID is not configured or the Algorand node is
 * unreachable, the endpoint returns incidentCount = 0 with a warning
 * so the frontend still renders gracefully.
 * ──────────────────────────────────────────────────────────────────────
 */

const express = require("express");
const router = express.Router();
const { algodClient } = require("../services/alertContract");

const ALGO_APP_ID = parseInt(process.env.ALGO_APP_ID || "0", 10);

// ── Reputation thresholds ─────────────────────────────────────────────
function getReputation(count) {
    if (count >= 4) return "HIGH_RISK";
    if (count >= 2) return "MODERATE_RISK";
    return "TRUSTED";
}

// ── Decode global state key from base64 → UTF-8 string ───────────────
function decodeKey(b64) {
    return Buffer.from(b64, "base64").toString("utf8");
}

// ─────────────────────────────────────────────────────────────────────
router.get("/:supplierId", async (req, res) => {
    const { supplierId } = req.params;

    // The key we stored on-chain (composed by algorandLogger.js)
    const targetKey = `inc:${supplierId}`;

    // ── No app configured — return zero count gracefully ─────────────
    if (!ALGO_APP_ID) {
        return res.json({
            supplierId,
            incidentCount: 0,
            reputation: "TRUSTED",
            warning: "ALGO_APP_ID not configured — incident data unavailable.",
        });
    }

    try {
        // ── Read app global state from Algorand ──────────────────────
        // algosdk v3: getApplicationByID returns the full app object
        const appInfo = await algodClient.getApplicationByID(ALGO_APP_ID).do();
        const globalState = appInfo.params["global-state"] || [];

        // Find the matching key; AVM returns keys base64-encoded
        let incidentCount = 0;
        for (const kv of globalState) {
            const decodedKey = decodeKey(kv.key);
            if (decodedKey === targetKey) {
                // uint type: value.uint  (bytes type would be value.bytes)
                incidentCount = Number(kv.value.uint || 0);
                break;
            }
        }

        return res.json({
            supplierId,
            incidentCount,
            reputation: getReputation(incidentCount),
        });

    } catch (err) {
        console.error(`[supplierRisk] ❌ Failed to read app state: ${err.message}`);
        return res.status(500).json({
            supplierId,
            incidentCount: 0,
            reputation: "TRUSTED",
            warning: `Could not reach Algorand node: ${err.message}`,
        });
    }
});

module.exports = router;
