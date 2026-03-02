/**
 * services/alertContract.js
 * ──────────────────────────────────────────────────────────────────────
 * ChainGuard Alert Smart Contract — AVM TEAL (AVM 8+, algosdk v3)
 *
 * No Python / PyTeal required. TEAL programs are plain strings compiled
 * at runtime via algod's REST compile endpoint.
 *
 * ── Global State Schema ──────────────────────────────────────────────
 *  alert_count        uint   — total HIGH-risk alerts logged
 *  last_shipment_id   bytes  — shipmentId from AppArgs[0]
 *  last_risk_level    bytes  — riskLevel  from AppArgs[1]
 *  inc:<supplierId>   uint   — per-supplier incident counter
 *                              e.g. "inc:SUP-001" → 3
 *                              Written when AppArgs[3] is provided.
 *
 * ── Global State Allocation ──────────────────────────────────────────
 *  numGlobalInts  : 17  (1 alert_count + up to 16 supplier counters)
 *  numGlobalBytes : 3   (last_shipment_id, last_risk_level, spare)
 *
 * ── Deploy (once) ────────────────────────────────────────────────────
 *  node scripts/deployAlertApp.js
 *  → prints ALGO_APP_ID, paste into .env
 *
 * ── NoOp call args ────────────────────────────────────────────────────
 *  AppArgs[0]  Uint8Array  shipmentId  (UTF-8)
 *  AppArgs[1]  Uint8Array  riskLevel   (UTF-8, e.g. "HIGH")
 *  AppArgs[2]  Uint8Array  riskScore   (algosdk.encodeUint64)
 *  AppArgs[3]  Uint8Array  supplierId  (UTF-8)  ← NEW: for incident counter
 * ──────────────────────────────────────────────────────────────────────
 */

require("dotenv").config();
const algosdk = require("algosdk");

// ── Shared algod client (re-used by deploy + logger) ─────────────────
const algodClient = new algosdk.Algodv2(
    process.env.ALGOD_TOKEN || "a".repeat(64),
    process.env.ALGOD_SERVER || "http://localhost",
    parseInt(process.env.ALGOD_PORT || "4001", 10)
);

// ─────────────────────────────────────────────────────────────────────
// APPROVAL PROGRAM
//
// Handles:
//   • Creation  (txn.ApplicationID == 0) → initialise globals
//   • NoOp      (OnCompletion == NoOp)   → update globals, increment
//                                           supplier incident counter
// All other calls are rejected.
//
// Per-supplier incident tracking:
//   AppArgs[3] carries the supplierId string (e.g. "SUP-001").
//   We compose the key "inc:" + supplierId and increment it in global state.
//   TEAL does not support string concatenation natively, so we pass the
//   full key "inc:SUP-001" pre-composed from Node.js and store under that key.
//   The AVM allows up to 64 global state KV pairs, so this scales to 60+
//   unique suppliers before a contract upgrade is needed.
// ─────────────────────────────────────────────────────────────────────
const APPROVAL_TEAL = `#pragma version 8

// ── Branch on transaction type ──────────────────────────────────────
txn ApplicationID
bz handle_creation        // ApplicationID == 0 → first deploy

// ── Existing app call — only allow NoOp ─────────────────────────────
txn OnCompletion
int NoOp
==
bz reject                 // anything other than NoOp → reject

// ── NoOp handler ─────────────────────────────────────────────────────

// 1. Increment global alert_count
byte "alert_count"
app_global_get
int 1
+
byte "alert_count"
swap
app_global_put

// 2. Store last_shipment_id from AppArgs[0]
byte "last_shipment_id"
txna ApplicationArgs 0
app_global_put

// 3. Store last_risk_level from AppArgs[1]
byte "last_risk_level"
txna ApplicationArgs 1
app_global_put

// 4. Increment per-supplier incident counter from AppArgs[3]
//    AppArgs[3] carries the pre-composed key e.g. "inc:SUP-001"
//    We read the current value (0 if key not yet set), add 1, and store.
txn NumAppArgs
int 4
>=
bz skip_supplier          // if fewer than 4 args, skip supplier tracking

txna ApplicationArgs 3    // key = "inc:<supplierId>" (e.g. "inc:SUP-001")
app_global_get            // for uint keys, returns 0 if not yet set — no ex needed
int 1
+
txna ApplicationArgs 3    // key again for the put
swap
app_global_put

skip_supplier:
int 1                     // approve
return

// ── Creation handler ──────────────────────────────────────────────────
handle_creation:
byte "alert_count"
int 0
app_global_put

byte "last_shipment_id"
byte ""
app_global_put

byte "last_risk_level"
byte ""
app_global_put

int 1                     // approve
return

// ── Reject all other calls ────────────────────────────────────────────
reject:
int 0
return
`;

// ─────────────────────────────────────────────────────────────────────
// CLEAR STATE PROGRAM — always approves (required by AVM)
// ─────────────────────────────────────────────────────────────────────
const CLEAR_TEAL = `#pragma version 8
int 1
return
`;

/**
 * Compile a TEAL source string via the algod REST endpoint.
 *
 * @param {string} tealSource
 * @returns {Promise<Uint8Array>} compiled program bytes
 */
async function compileTeal(tealSource) {
    const compiled = await algodClient.compile(tealSource).do();
    // algosdk v3: compiled.result is the base64 string
    return new Uint8Array(Buffer.from(compiled.result, "base64"));
}

module.exports = {
    APPROVAL_TEAL,
    CLEAR_TEAL,
    compileTeal,
    algodClient,   // shared client — avoids creating multiple connections
};
