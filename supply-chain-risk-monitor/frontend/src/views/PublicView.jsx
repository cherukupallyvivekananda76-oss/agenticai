/**
 * PublicView.jsx
 * ─────────────────────────────────────────────────────────────
 * Public / Audit role: shows all HIGH-RISK events that were
 * confirmed on Algorand, with on-chain transaction IDs.
 * Clicking a row opens the Risk Passport modal.
 * ─────────────────────────────────────────────────────────────
 */

import { useState, useEffect } from "react";
import axios from "axios";
import { Globe, RefreshCw, ShieldAlert } from "lucide-react";
import AlertsTable from "../components/AlertsTable.jsx";
import RiskPassportModal from "../components/RiskPassportModal.jsx";

// analysisStats is optional — passed from App.jsx when Distributor has run an analysis.
// { total, high, medium, low }
export default function PublicView({ analysisStats }) {
    const [alerts, setAlerts] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [fetched, setFetched] = useState(false);
    const [selectedAlert, setSelectedAlert] = useState(null);

    const fetchAlerts = async () => {
        setLoading(true);
        setError(null);
        try {
            const res = await axios.get("/alerts");
            setAlerts(res.data.alerts || []);
            setFetched(true);
        } catch {
            setError("Failed to fetch alerts. Is the server running on port 3001?");
        } finally {
            setLoading(false);
        }
    };

    // Auto-fetch on mount
    useEffect(() => { fetchAlerts(); }, []);

    // Close modal on Escape key
    useEffect(() => {
        const handleKey = (e) => { if (e.key === "Escape") setSelectedAlert(null); };
        window.addEventListener("keydown", handleKey);
        return () => window.removeEventListener("keydown", handleKey);
    }, []);

    return (
        <div className="animate-fade-in">
            {/* ── Header section ───────────────────────────────────── */}
            <div className="mb-6 flex flex-col sm:flex-row sm:items-center gap-4 justify-between">
                <div>
                    <h2 className="text-lg font-bold text-white flex items-center gap-2">
                        <Globe className="w-5 h-5 text-cyan-400" />
                        Public Blockchain Audit Ledger
                    </h2>
                    <p className="text-xs text-slate-500 mt-1">
                        High-risk supply chain events anchored on Algorand — immutable &amp; verifiable by anyone.
                    </p>
                </div>

                <button
                    id="refresh-alerts-btn"
                    onClick={fetchAlerts}
                    disabled={loading}
                    className="btn-primary self-start sm:self-auto"
                >
                    {loading ? (
                        <><div className="spinner" style={{ width: 16, height: 16 }} /> Loading…</>
                    ) : (
                        <><RefreshCw className="w-4 h-4" /> Refresh</>
                    )}
                </button>
            </div>

            {/* ── Alert count banner ───────────────────────────────── */}
            {fetched && alerts.length > 0 && (
                <div className="mb-4 flex items-center gap-3 px-4 py-3 rounded-xl bg-red-500/8 border border-red-500/20">
                    <ShieldAlert className="w-4 h-4 text-red-400 flex-shrink-0" />
                    <span className="text-sm text-red-300 font-medium">
                        {alerts.length} high-risk event{alerts.length > 1 ? "s" : ""} recorded on Algorand this session
                    </span>
                </div>
            )}

            {/* ── Error ───────────────────────────────────────────── */}
            {error && (
                <div className="mb-4 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
                    {error}
                </div>
            )}

            {/* ── How it works info ───────────────────────────────── */}
            {fetched && alerts.length === 0 && !loading && (
                <div className="mb-6 px-4 py-4 rounded-xl bg-navy-800/60 border border-slate-700/40 text-sm text-slate-500">
                    <p className="font-semibold text-slate-400 mb-1">ℹ️ How this works</p>
                    <ol className="list-decimal list-inside space-y-1 text-xs">
                        <li>Switch to the <strong className="text-slate-300">Distributor</strong> view and click "Analyze All Shipments".</li>
                        <li>The AI engine scores each shipment — high-risk ones (score ≥ 70) get logged to Algorand.</li>
                        <li>Return here to see the immutable on-chain record with transaction IDs you can verify.</li>
                    </ol>
                </div>
            )}

            {/* ── Alerts table ────────────────────────────────────── */}
            <AlertsTable alerts={alerts} onRowClick={(alert) => setSelectedAlert(alert)} />

            {/* ── Footer note ─────────────────────────────────────── */}
            {fetched && alerts.length > 0 && (
                <p className="mt-4 text-xs text-slate-600 text-center">
                    Transactions verifiable on{" "}
                    <a
                        href="https://lora.algokit.io/localnet"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-cyan-700 hover:text-cyan-400 transition-colors"
                    >
                        Lora Explorer (localnet)
                    </a>
                    {" "}or{" "}
                    <a
                        href="https://lora.algokit.io/testnet"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-cyan-700 hover:text-cyan-400 transition-colors"
                    >
                        testnet
                    </a>
                </p>
            )}

            {/* ── Risk Passport Modal ──────────────────────────────── */}
            {selectedAlert && (
                <RiskPassportModal
                    alert={selectedAlert}
                    onClose={() => setSelectedAlert(null)}
                />
            )}
        </div>
    );
}
