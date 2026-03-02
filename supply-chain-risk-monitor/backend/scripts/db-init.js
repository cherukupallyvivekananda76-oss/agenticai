/**
 * scripts/db-init.js
 * ─────────────────────────────────────────────────────────────
 * One-time database migration / initialisation script.
 *
 * Creates the `alerts` table if it does not already exist.
 * Safe to run multiple times (CREATE TABLE IF NOT EXISTS).
 *
 * Usage:
 *   node scripts/db-init.js
 *   -- or --
 *   npm run db:init
 * ─────────────────────────────────────────────────────────────
 */

require("dotenv").config({ path: require("path").resolve(__dirname, "../.env") });
const { query, pool } = require("../services/db");

const CREATE_ALERTS_TABLE = `
  CREATE TABLE IF NOT EXISTS alerts (
    id           SERIAL PRIMARY KEY,
    shipment_id  TEXT          NOT NULL,
    supplier_id  TEXT,
    risk_score   INT           NOT NULL,
    risk_level   TEXT          NOT NULL,
    reasons      JSONB         NOT NULL,
    tx_id        TEXT          NOT NULL,
    explorer_url TEXT,
    created_at   TIMESTAMPTZ   NOT NULL DEFAULT NOW()
  );
`;

// Optional: index on created_at for fast descending queries
const CREATE_INDEX = `
  CREATE INDEX IF NOT EXISTS idx_alerts_created_at
    ON alerts (created_at DESC);
`;

async function init() {
    console.log("[db-init] Connecting to database...");
    try {
        await query(CREATE_ALERTS_TABLE);
        console.log("[db-init] ✅ alerts table ready.");

        await query(CREATE_INDEX);
        console.log("[db-init] ✅ idx_alerts_created_at index ready.");

        console.log("[db-init] 🎉 Database initialisation complete.");
    } catch (err) {
        console.error("[db-init] ❌ Initialisation failed:", err.message);
        process.exit(1);
    } finally {
        await pool.end();
    }
}

init();
