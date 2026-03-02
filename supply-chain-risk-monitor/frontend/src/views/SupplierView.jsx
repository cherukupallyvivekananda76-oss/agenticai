/**
 * SupplierView.jsx
 * ─────────────────────────────────────────────────────────────
 * Supplier role: select a supplier ID, analyze shipments,
 * and see only your own shipments with risk scores.
 *
 * NEW: "Supplier Risk Passport (On-Chain)" panel.
 *      Fetches GET /supplierRisk/:supplierId and shows the
 *      incident count + reputation from Algorand global state.
 * ─────────────────────────────────────────────────────────────
 */

import { useState, useEffect } from "react";
import axios from "axios";
import { Search, RefreshCw, ShieldCheck, ShieldAlert, ShieldX, Link } from "lucide-react";
import ShipmentCard from "../components/ShipmentCard.jsx";
import sampleData from "../data/sampleShipments.json";

const SUPPLIERS = ["SUP-001", "SUP-002", "SUP-003", "SUP-004", "SUP-005"];

// ── Reputation config ──────────────────────────────────────────
const REPUTATION_CONFIG = {
    TRUSTED: {
        label: "Trusted",
        color: "text-emerald-400",
        border: "border-emerald-500/30",
        bg: "bg-emerald-500/10",
        Icon: ShieldCheck,
    },
    MODERATE_RISK: {
        label: "Moderate Risk",
        color: "text-amber-400",
        border: "border-amber-500/30",
        bg: "bg-amber-500/10",
        Icon: ShieldAlert,
    },
    HIGH_RISK: {
        label: "High Risk",
        color: "text-red-400",
        border: "border-red-500/30",
        bg: "bg-red-500/10",
        Icon: ShieldX,
    },
};

// ── Supplier Risk Passport component ──────────────────────────
function SupplierRiskPassport({ supplierId }) {
    const [passport, setPassport] = useState(null);
    const [passLoading, setLoading] = useState(false);
    const [passError, setError] = useState(null);

    useEffect(() => {
        if (!supplierId) return;
        setPassport(null);
        setError(null);
        setLoading(true);

        axios.get(`/supplierRisk/${supplierId}`)
            .then((res) => setPassport(res.data))
            .catch((err) => setError(
                err.response?.data?.warning || "Could not reach Algorand node."
            ))
            .finally(() => setLoading(false));
    }, [supplierId]);

    const cfg = REPUTATION_CONFIG[passport?.reputation] ?? REPUTATION_CONFIG.TRUSTED;
    const Icon = cfg.Icon;

    return (
        <div className={`glass-card px-5 py-4 border ${passport ? cfg.border : "border-slate-700/40"} mb-6`}>
            {/* Header */}
            <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                    <Link className="w-3.5 h-3.5 text-cyan-500" />
                    <span className="text-xs font-bold uppercase tracking-widest text-slate-400">
                        Supplier Risk Passport
                    </span>
                    <span className="text-[10px] text-slate-600 font-medium px-1.5 py-0.5 rounded bg-slate-800">
                        On-Chain · Algorand
                    </span>
                </div>
                {passport && (
                    <span className={`text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full border ${cfg.bg} ${cfg.color} ${cfg.border}`}>
                        {cfg.label}
                    </span>
                )}
            </div>

            {/* Loading */}
            {passLoading && (
                <div className="flex items-center gap-2 text-slate-500 text-xs">
                    <div className="spinner" style={{ width: 14, height: 14 }} />
                    Reading Algorand global state…
                </div>
            )}

            {/* Error */}
            {passError && !passLoading && (
                <p className="text-xs text-amber-400/80">
                    ⚠ {passError}
                </p>
            )}

            {/* Passport data */}
            {passport && !passLoading && (
                <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
                    {/* Icon block */}
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${cfg.bg}`}>
                        <Icon className={`w-6 h-6 ${cfg.color}`} />
                    </div>

                    {/* Stats */}
                    <div className="flex flex-col gap-0.5">
                        <span className="text-slate-200 font-mono font-bold text-sm">
                            {passport.supplierId}
                        </span>
                        <span className="text-slate-400 text-xs">
                            On-chain HIGH-risk incidents:&nbsp;
                            <span className={`font-bold ${cfg.color}`}>
                                {passport.incidentCount}
                            </span>
                        </span>
                        {passport.warning && (
                            <span className="text-slate-600 text-[10px] mt-0.5">
                                ℹ {passport.warning}
                            </span>
                        )}
                    </div>

                    {/* Divider + description */}
                    <div className="sm:ml-auto text-right hidden sm:block">
                        <p className="text-[11px] text-slate-500 leading-relaxed">
                            Threshold: 0–1 = Trusted · 2–3 = Moderate · ≥4 = High Risk
                        </p>
                        <p className="text-[10px] text-slate-600 mt-0.5">
                            Incident count stored in Algorand global state key{" "}
                            <code className="font-mono">inc:{passport.supplierId}</code>
                        </p>
                    </div>
                </div>
            )}
        </div>
    );
}

// ── Main Supplier View ─────────────────────────────────────────
export default function SupplierView() {
    const [selectedSupplier, setSelectedSupplier] = useState("SUP-001");
    const [results, setResults] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [analyzed, setAnalyzed] = useState(false);

    const analyze = async () => {
        setLoading(true);
        setError(null);
        try {
            const response = await axios.post("/analyzeShipments", sampleData);
            const all = response.data.results || [];
            setResults(all.filter((r) => r.supplierId === selectedSupplier));
            setAnalyzed(true);
        } catch {
            setError("Failed to connect to backend. Is the server running on port 3001?");
        } finally {
            setLoading(false);
        }
    };

    const displayed = analyzed ? results : [];
    const highRisk = displayed.filter((r) => r.riskLevel === "HIGH").length;

    return (
        <div className="animate-fade-in">
            {/* ── Controls ───────────────────────────────────────────── */}
            <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center mb-6">
                <div className="flex items-center gap-2">
                    <label className="text-xs font-semibold text-slate-400 uppercase tracking-wide whitespace-nowrap">
                        Supplier ID:
                    </label>
                    <select
                        id="supplier-select"
                        value={selectedSupplier}
                        onChange={(e) => {
                            setSelectedSupplier(e.target.value);
                            setAnalyzed(false);
                        }}
                        className="bg-navy-800 border border-slate-700/60 text-slate-200 text-sm rounded-lg px-3 py-2 focus:outline-none focus:border-cyan-500 transition-colors"
                    >
                        {SUPPLIERS.map((s) => (
                            <option key={s} value={s}>{s}</option>
                        ))}
                    </select>
                </div>

                <button
                    id="analyze-btn-supplier"
                    onClick={analyze}
                    disabled={loading}
                    className="btn-primary"
                >
                    {loading ? (
                        <>
                            <div className="spinner" style={{ width: 16, height: 16 }} />
                            Analyzing…
                        </>
                    ) : (
                        <>
                            <Search className="w-4 h-4" />
                            Analyze My Shipments
                        </>
                    )}
                </button>

                {analyzed && (
                    <span className="text-xs text-slate-500">
                        {displayed.length} shipment(s) found
                        {highRisk > 0 && (
                            <span className="text-red-400 ml-1">· {highRisk} HIGH RISK</span>
                        )}
                    </span>
                )}
            </div>

            {/* ── Supplier Risk Passport (On-Chain) ──────────────────── */}
            <SupplierRiskPassport supplierId={selectedSupplier} />

            {/* ── Error ─────────────────────────────────────────────── */}
            {error && (
                <div className="mb-4 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
                    {error}
                </div>
            )}

            {/* ── Empty state ───────────────────────────────────────── */}
            {!analyzed && !loading && (
                <div className="glass-card p-12 flex flex-col items-center justify-center gap-3 text-center">
                    <RefreshCw className="w-10 h-10 text-slate-700" />
                    <p className="text-slate-500 text-sm">Select your Supplier ID and click "Analyze My Shipments"</p>
                </div>
            )}

            {/* ── Shipment cards ────────────────────────────────────── */}
            {analyzed && displayed.length === 0 && !loading && (
                <div className="glass-card p-8 text-center text-slate-500 text-sm">
                    No shipments found for {selectedSupplier}.
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {displayed.map((s, i) => (
                    <ShipmentCard key={i} shipment={s} />
                ))}
            </div>
        </div>
    );
}
