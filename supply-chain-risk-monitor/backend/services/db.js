/**
 * services/db.js
 * ─────────────────────────────────────────────────────────────
 * PostgreSQL connection pool (node-postgres / pg)
 *
 * Usage anywhere in the backend:
 *   const db = require('./services/db');
 *   const { rows } = await db.query('SELECT * FROM alerts');
 *
 * Connection string is read from process.env.DATABASE_URL.
 * ─────────────────────────────────────────────────────────────
 */

require("dotenv").config();
const { Pool } = require("pg");

// pg natively reads PGHOST / PGPORT / PGUSER / PGPASSWORD / PGDATABASE
// from the environment when no connectionString is provided.
// This matches the .env setup (individual PG* vars, not DATABASE_URL).
if (!process.env.PGHOST && !process.env.DATABASE_URL) {
    console.warn(
        "[db] ⚠️  No PGHOST or DATABASE_URL found. " +
        "Set PGHOST/PGPORT/PGUSER/PGPASSWORD/PGDATABASE in your .env file."
    );
}

const pool = new Pool({
    // No connectionString — pg reads PG* env vars automatically.
    // To use DATABASE_URL instead, set:  connectionString: process.env.DATABASE_URL
    ssl: process.env.DATABASE_URL && !process.env.DATABASE_URL.includes("localhost")
        ? { rejectUnauthorized: false }
        : false,
});

// Log unexpected pool-level errors (e.g. connection drops) without crashing
pool.on("error", (err) => {
    console.error("[db] ❌ Unexpected pool error:", err.message);
});

/**
 * Run a parameterised SQL query.
 *
 * @param {string} text   - SQL string, use $1/$2/… for parameters
 * @param {Array}  params - Parameter values (optional)
 * @returns {Promise<import('pg').QueryResult>}
 */
async function query(text, params) {
    const start = Date.now();
    try {
        const result = await pool.query(text, params);
        const ms = Date.now() - start;
        console.log(`[db] query OK (${ms}ms) rows=${result.rowCount}`);
        return result;
    } catch (err) {
        console.error("[db] ❌ Query failed:", err.message);
        console.error("[db]    SQL:", text);
        throw err; // re-throw so callers can decide how to handle
    }
}

module.exports = { query, pool };
