/**
 * scripts/deployAlertApp.js
 * ──────────────────────────────────────────────────────────────────────
 * One-time deployment script for the ChainGuard Alert Smart Contract.
 *
 * Prerequisites:
 *   1. AlgoKit localnet running:  algokit localnet start
 *   2. Valid ALGO_MNEMONIC in .env (funded account)
 *
 * Usage:
 *   node scripts/deployAlertApp.js
 *   -- or --
 *   npm run contract:deploy
 *
 * After running, copy the printed ALGO_APP_ID into your .env:
 *   ALGO_APP_ID=<number>
 *
 * Safe to re-run — each run creates a NEW application instance.
 * ──────────────────────────────────────────────────────────────────────
 */

require("dotenv").config({ path: require("path").resolve(__dirname, "../.env") });
const algosdk = require("algosdk");
const { APPROVAL_TEAL, CLEAR_TEAL, compileTeal, algodClient } = require("../services/alertContract");

// ── Load sender account ───────────────────────────────────────────────
const mnemonic = process.env.ALGO_MNEMONIC;
if (!mnemonic || mnemonic.startsWith("word1")) {
    console.error("[deploy] ❌ ALGO_MNEMONIC not set or still placeholder in .env");
    console.error("[deploy] ℹ️  Get a funded mnemonic from: algokit localnet console");
    process.exit(1);
}
const senderAccount = algosdk.mnemonicToSecretKey(mnemonic);
console.log("[deploy] Sender address:", senderAccount.addr.toString());

async function deploy() {
    console.log("[deploy] Compiling approval program...");
    const approvalBytes = await compileTeal(APPROVAL_TEAL);
    console.log(`[deploy] ✅ Approval program: ${approvalBytes.length} bytes`);

    console.log("[deploy] Compiling clear-state program...");
    const clearBytes = await compileTeal(CLEAR_TEAL);
    console.log(`[deploy] ✅ Clear program: ${clearBytes.length} bytes`);

    // ── Get suggested params ──────────────────────────────────────────
    const suggestedParams = await algodClient.getTransactionParams().do();

    // ── Build the create transaction ──────────────────────────────────
    // Global state schema:
    //   17 uints  → 1 alert_count + up to 16 per-supplier incident counters
    //               keys like "inc:SUP-001" are stored as uint counters
    //    3 bytes  → last_shipment_id, last_risk_level, (spare)
    // No local state (users don't opt-in)
    const createTxn = algosdk.makeApplicationCreateTxnFromObject({
        sender: senderAccount.addr.toString(),
        suggestedParams,
        onComplete: algosdk.OnApplicationComplete.NoOpOC,
        approvalProgram: approvalBytes,
        clearProgram: clearBytes,
        numGlobalInts: 17,          // 1 alert_count + 16 supplier incident counters
        numGlobalByteSlices: 3,     // last_shipment_id, last_risk_level, spare
        numLocalInts: 0,
        numLocalByteSlices: 0,
    });

    // ── Sign + submit ─────────────────────────────────────────────────
    console.log("[deploy] Submitting create transaction...");
    const signedTxn = createTxn.signTxn(senderAccount.sk);
    const { txid } = await algodClient.sendRawTransaction(signedTxn).do();
    console.log("[deploy] TxId:", txid);

    // ── Wait for confirmation ─────────────────────────────────────────
    console.log("[deploy] Waiting for confirmation...");
    const result = await algosdk.waitForConfirmation(algodClient, txid, 4);

    const appId = result["application-index"] ?? result.applicationIndex;

    console.log("\n" + "=".repeat(60));
    console.log("✅  Alert app deployed successfully!");
    console.log(`    ALGO_APP_ID=${appId}`);
    console.log("=".repeat(60));
    console.log("\n👉  Add this to your backend/.env file:");
    console.log(`    ALGO_APP_ID=${appId}`);
    console.log("\n🔍  View on Lora Explorer:");
    console.log(`    https://lora.algokit.io/localnet/application/${appId}`);
    console.log("=".repeat(60) + "\n");
}

deploy().catch((err) => {
    console.error("[deploy] ❌ Deployment failed:", err.message);
    process.exit(1);
});
