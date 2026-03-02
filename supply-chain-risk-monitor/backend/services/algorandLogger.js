/**
 * algorandLogger.js
 * ────────────────────────────────────────────────────────────────
 * Algorand Integration — Log High-Risk Alerts via Smart Contract
 *
 * When ALGO_APP_ID is set in .env, submits an ApplicationNoOpTxn
 * to the ChainGuard Alert contract (deployed via deployAlertApp.js).
 * The NOTE field carries the same full JSON audit payload as before.
 *
 * Fallback: if ALGO_APP_ID is 0 / missing, falls back to the original
 * zero-value payment transaction (useful before first deploy).
 *
 * PUBLIC INTERFACE UNCHANGED:
 *   logAlertToAlgorand(alert) → Promise<string|null>  (txId or null)
 *   getSenderAddress()        → string
 *   getExplorerUrl(txId)      → string
 *
 * SETUP:
 *   1. Deploy contract once:  node scripts/deployAlertApp.js
 *   2. Add to .env:           ALGO_APP_ID=<printed number>
 *   3. Restart backend:       npm run dev
 *
 * NETWORK CONFIG:
 *   Localnet → ALGOD_SERVER=http://localhost  ALGOD_PORT=4001
 *   Testnet  → ALGOD_SERVER=https://testnet-api.algonode.cloud  ALGOD_PORT=443
 * ────────────────────────────────────────────────────────────────
 */

require("dotenv").config();
const algosdk = require("algosdk");

// ── Shared algod client (from alertContract module) ──────────────────
const { algodClient } = require("./alertContract");

// ── Sender account ────────────────────────────────────────────────────
let senderAccount;
try {
    const mnemonic = process.env.ALGO_MNEMONIC;
    if (!mnemonic || mnemonic.startsWith("word1")) {
        throw new Error("Placeholder mnemonic detected");
    }
    senderAccount = algosdk.mnemonicToSecretKey(mnemonic);
} catch (err) {
    senderAccount = algosdk.generateAccount();
    console.warn(
        "[algorandLogger] ⚠️  No valid mnemonic. Using ephemeral account:",
        senderAccount.addr.toString()
    );
    console.warn("[algorandLogger] ℹ️  Fund via: algokit localnet console");
    console.warn("[algorandLogger] ℹ️  Or testnet: https://lora.algokit.io/testnet/fund");
}

// ── App ID (0 = not configured, use fallback payment tx) ─────────────
const ALGO_APP_ID = parseInt(process.env.ALGO_APP_ID || "0", 10);
if (ALGO_APP_ID > 0) {
    console.log(`[algorandLogger] 🔗 Smart contract mode: appId=${ALGO_APP_ID}`);
} else {
    console.warn(
        "[algorandLogger] ⚠️  ALGO_APP_ID not set. Using fallback payment tx. " +
        "Run `npm run contract:deploy` and add ALGO_APP_ID to .env."
    );
}

// ── Helpers ───────────────────────────────────────────────────────────
/** Encode a string as Uint8Array (UTF-8) for appArgs */
function encodeStr(str) {
    return new TextEncoder().encode(String(str));
}

// ─────────────────────────────────────────────────────────────────────
/**
 * Build the JSON NOTE payload (max 1024 bytes) used on every transaction.
 * Unchanged from original — keeps the full audit trail in the NOTE field.
 */
function buildNoteBytes(alert) {
    const notePayload = {
        app: "SC-RISK-MONITOR",
        version: "1.0",
        shipmentId: alert.shipmentId,
        supplierId: alert.supplierId,
        riskScore: alert.riskScore,
        riskLevel: alert.riskLevel,
        reasons: alert.reasons,
        timestamp: alert.timestamp,
    };
    const noteString = JSON.stringify(notePayload);
    const noteBytes = new Uint8Array(Buffer.from(noteString, "utf8"));
    if (noteBytes.length > 1024) {
        throw new Error("NOTE payload exceeds 1024 bytes limit");
    }
    return noteBytes;
}

// ─────────────────────────────────────────────────────────────────────
/**
 * Log a supply-chain risk alert to the Algorand blockchain.
 *
 * If ALGO_APP_ID > 0 → ApplicationNoOpTxn to the Alert smart contract.
 * Otherwise          → zero-value payment tx (legacy fallback).
 *
 * @param {object} alert - { shipmentId, supplierId, riskScore, riskLevel, reasons, timestamp }
 * @returns {Promise<string|null>} txId on success, null on failure
 */
async function logAlertToAlgorand(alert) {
    try {
        const noteBytes = buildNoteBytes(alert);
        const suggestedParams = await algodClient.getTransactionParams().do();

        let txn;

        if (ALGO_APP_ID > 0) {
            // ── Smart contract application call ──────────────────────
            // AppArgs:
            //   [0] shipmentId  — UTF-8 string bytes
            //   [1] riskLevel   — UTF-8 string bytes  (e.g. "HIGH")
            //   [2] riskScore   — uint64 big-endian 8 bytes
            //   [3] supplierKey — UTF-8 "inc:<supplierId>"
            //                     → TEAL increments global state at this key
            //                     → Used by GET /supplierRisk/:id to read count
            const supplierKey = `inc:${alert.supplierId}`;
            txn = algosdk.makeApplicationNoOpTxnFromObject({
                sender: senderAccount.addr.toString(),
                suggestedParams,
                appIndex: ALGO_APP_ID,
                appArgs: [
                    encodeStr(alert.shipmentId),
                    encodeStr(alert.riskLevel),
                    algosdk.encodeUint64(alert.riskScore),
                    encodeStr(supplierKey),             // ← NEW: supplier incident key
                ],
                note: noteBytes,
            });

            console.log(
                `[algorandLogger] 📝 App call | appId=${ALGO_APP_ID} | shipment=${alert.shipmentId} | supplierKey=${supplierKey}`
            );
        } else {
            // ── Fallback: zero-value payment tx ──────────────────────
            txn = algosdk.makePaymentTxnWithSuggestedParamsFromObject({
                sender: senderAccount.addr.toString(),
                receiver: senderAccount.addr.toString(),
                amount: 0,
                note: noteBytes,
                suggestedParams,
            });

            console.log(
                `[algorandLogger] 💸 Fallback payment tx | shipment=${alert.shipmentId}`
            );
        }

        // ── Sign → submit → confirm ───────────────────────────────────
        const signedTxn = txn.signTxn(senderAccount.sk);
        const { txid } = await algodClient.sendRawTransaction(signedTxn).do();
        await algosdk.waitForConfirmation(algodClient, txid, 4);

        console.log(
            `[algorandLogger] ✅ Alert logged | shipmentId=${alert.shipmentId} | txId=${txid}`
        );

        return txid;

    } catch (error) {
        console.error(`[algorandLogger] ❌ Failed to log to Algorand: ${error.message}`);
        console.error("[algorandLogger] ℹ️  Is AlgoKit localnet running? Try: algokit localnet start");
        return null;
    }
}

/**
 * Get the public address of the sender account.
 * @returns {string}
 */
function getSenderAddress() {
    return senderAccount.addr.toString();
}

/**
 * Build the Algorand block explorer URL for a given txId.
 * @param {string} txId
 * @returns {string}
 */
function getExplorerUrl(txId) {
    const isTestnet =
        (process.env.ALGOD_SERVER || "").includes("testnet") ||
        (process.env.ALGOD_SERVER || "").includes("algonode");

    const network = isTestnet ? "testnet" : "localnet";
    return `https://lora.algokit.io/${network}/transaction/${txId}`;
}

module.exports = { logAlertToAlgorand, getSenderAddress, getExplorerUrl };

