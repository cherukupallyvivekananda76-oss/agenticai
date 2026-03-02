/**
 * DistributorView.jsx
 * ────────────────────────────────────────────────────────────
 * Distributor role: see ALL shipments from all suppliers,
 * stat tiles, and a filterable/sortable table view.
 *
 * analyzedShipments and analysisStats are LIFTED to App.jsx so
 * they survive tab switches. This component receives them as props.
 * ────────────────────────────────────────────────────────────
 */

import { useState } from "react";
import axios from "axios";
import { BarChart3, RefreshCw, Filter } from "lucide-react";
import ShipmentCard from "../components/ShipmentCard.jsx";
import StatsBar from "../components/StatsBar.jsx";
import RiskBadge from "../components/RiskBadge.jsx";
import CsvUploadPanel from "../components/CsvUploadPanel.jsx";
import WhatIfSimulator from "../components/WhatIfSimulator.jsx";
import ShipmentWhatIfDrawer from "../components/ShipmentWhatIfDrawer.jsx";
import ShipmentsStaticMap from "../components/ShipmentsStaticMap.jsx";
import sampleData from "../data/sampleShipments.json";

const SORT_OPTIONS = [
    { value: "risk-desc", label: "Risk: High → Low" },
    { value: "risk-asc", label: "Risk: Low → High" },
    { value: "value-desc", label: "Value: High → Low" },
    { value: "id-asc", label: "Shipment ID" },
];

export default function DistributorView({
    analyzedShipments,
    setAnalyzedShipments,
    analysisStats,
    setAnalysisStats,
}) {
    // UI-only state — fine to keep local (doesn't need to survive tab switches)
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [filter, setFilter] = useState("ALL");   // ALL | HIGH | MEDIUM | LOW
    const [sort, setSort] = useState("risk-desc");
    const [viewMode, setViewMode] = useState("cards"); // cards | table | map

    // Per-shipment What-if drawer state
    const [whatIfOpen, setWhatIfOpen] = useState(false);
    const [selectedShipmentForWhatIf, setSelectedShipmentForWhatIf] = useState(null);

    // Derived: has analysis been run yet?
    const analyzed = analyzedShipments.length > 0;

    const openWhatIf = (shipment) => {
        setSelectedShipmentForWhatIf(shipment);
        setWhatIfOpen(true);
    };

    const analyze = async () => {
        setLoading(true);
        setError(null);
        try {
            const res = await axios.post("/analyzeShipments", sampleData);
            const results = res.data.results || [];
            setAnalyzedShipments(results);  // store in App-level state
            setAnalysisStats({
                total: results.length,
                high: results.filter((r) => r.riskLevel === "HIGH").length,
                medium: results.filter((r) => r.riskLevel === "MEDIUM").length,
                low: results.filter((r) => r.riskLevel === "LOW").length,
            });
        } catch {
            setError("Failed to connect to backend. Is the server running on port 3001?");
        } finally {
            setLoading(false);
        }
    };

    /**
     * handleCsvAnalyze — called by CsvUploadPanel once the backend
     * has responded successfully with enriched shipment data.
     * Replaces the current results with the CSV-sourced analysis.
     */
    const handleCsvAnalyze = (enrichedResults) => {
        setAnalyzedShipments(enrichedResults);  // persist in App-level state
        setAnalysisStats({
            total: enrichedResults.length,
            high: enrichedResults.filter((r) => r.riskLevel === "HIGH").length,
            medium: enrichedResults.filter((r) => r.riskLevel === "MEDIUM").length,
            low: enrichedResults.filter((r) => r.riskLevel === "LOW").length,
        });
        setError(null);
    };

    const displayed = analyzed
        ? analyzedShipments
            .filter((r) => filter === "ALL" || r.riskLevel === filter)
            .sort((a, b) => {
                if (sort === "risk-desc") return b.riskScore - a.riskScore;
                if (sort === "risk-asc") return a.riskScore - b.riskScore;
                if (sort === "value-desc") return b.value - a.value;
                return a.shipmentId.localeCompare(b.shipmentId);
            })
        : [];

    return (
        <>
            <div className="animate-fade-in">
                {/* ── Stats bar (visible after analysis) ───────────────── */}
                {analyzed && <StatsBar results={analyzedShipments} />}

                {/* ── Controls ────────────────────────────────────────── */}
                <div className="flex flex-wrap gap-3 items-center mb-6">
                    <button
                        id="analyze-btn-distributor"
                        onClick={analyze}
                        disabled={loading}
                        className="btn-primary"
                    >
                        {loading ? (
                            <><div className="spinner" style={{ width: 16, height: 16 }} /> Analyzing…</>
                        ) : (
                            <><BarChart3 className="w-4 h-4" /> Analyze All Shipments</>
                        )}
                    </button>

                    {analyzed && (
                        <>
                            {/* Risk filter pills */}
                            <div className="flex items-center gap-1.5">
                                <Filter className="w-3.5 h-3.5 text-slate-500" />
                                {["ALL", "HIGH", "MEDIUM", "LOW"].map((f) => (
                                    <button
                                        key={f}
                                        onClick={() => setFilter(f)}
                                        className={`
                    px-3 py-1 rounded-lg text-xs font-semibold transition-all
                    ${filter === f
                                                ? f === "HIGH" ? "bg-red-500/20 text-red-400 border border-red-500/40"
                                                    : f === "MEDIUM" ? "bg-amber-500/20 text-amber-400 border border-amber-500/40"
                                                        : f === "LOW" ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40"
                                                            : "bg-cyan-500/20 text-cyan-400 border border-cyan-500/40"
                                                : "text-slate-500 border border-transparent hover:text-slate-300"
                                            }
                  `}
                                    >
                                        {f}
                                    </button>
                                ))}
                            </div>

                            {/* Sort */}
                            <select
                                value={sort}
                                onChange={(e) => setSort(e.target.value)}
                                className="ml-auto bg-navy-800 border border-slate-700/60 text-slate-300 text-xs rounded-lg px-3 py-1.5 focus:outline-none"
                            >
                                {SORT_OPTIONS.map((o) => (
                                    <option key={o.value} value={o.value}>{o.label}</option>
                                ))}
                            </select>

                            {/* View toggle: Cards / Table / Map */}
                            <div className="flex rounded-lg overflow-hidden border border-slate-700/60">
                                {["cards", "table", "map"].map((m) => (
                                    <button
                                        key={m}
                                        onClick={() => setViewMode(m)}
                                        className={`px-3 py-1.5 text-xs font-medium transition-all capitalize ${viewMode === m
                                            ? "bg-cyan-500/20 text-cyan-400"
                                            : "text-slate-500 hover:text-slate-300 bg-navy-800"
                                            }`}
                                    >
                                        {m}
                                    </button>
                                ))}
                            </div>
                        </>
                    )}
                </div>

                {/* ── Tools row: CSV upload + What-if Simulator ───────── */}
                {/* Responsive 2-col grid — stacks on mobile, side-by-side on lg */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
                    <CsvUploadPanel onAnalyze={handleCsvAnalyze} />
                    <WhatIfSimulator />
                </div>

                {/* ── Error ───────────────────────────────────────────── */}
                {error && (
                    <div className="mb-4 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
                        {error}
                    </div>
                )}

                {/* ── Empty state ─────────────────────────────────────── */}
                {!analyzed && !loading && (
                    <div className="glass-card p-12 flex flex-col items-center justify-center gap-3 text-center">
                        <RefreshCw className="w-10 h-10 text-slate-700" />
                        <p className="text-slate-500 text-sm">Click "Analyze All Shipments" to load the risk dashboard</p>
                    </div>
                )}

                {/* ── Cards view ──────────────────────────────────────── */}
                {analyzed && viewMode === "cards" && (
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                        {displayed.map((s, i) => (
                            <ShipmentCard key={i} shipment={s} onWhatIfClick={openWhatIf} />
                        ))}
                    </div>
                )}

                {/* ── Table view ──────────────────────────────────────── */}
                {analyzed && viewMode === "table" && (
                    <div className="glass-card overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full risk-table">
                                <thead>
                                    <tr>
                                        <th>Shipment</th>
                                        <th>Supplier</th>
                                        <th>Route</th>
                                        <th>Status</th>
                                        <th>ETA / Actual</th>
                                        <th>Value</th>
                                        <th>Risk</th>
                                        <th>Txn</th>
                                        <th></th>{/* What-if column */}
                                    </tr>
                                </thead>
                                <tbody>
                                    {displayed.map((r, i) => (
                                        <tr key={i}>
                                            <td className="font-mono text-xs text-cyan-400">{r.shipmentId}</td>
                                            <td className="text-slate-400">{r.supplierId}</td>
                                            <td className="text-slate-300 text-xs">{r.origin} → {r.destination}</td>
                                            <td>
                                                <span className="text-xs text-slate-400">{r.status}</span>
                                            </td>
                                            <td className="text-xs">
                                                <span className="text-slate-400">{r.etaDays}d ETA</span>
                                                {" / "}
                                                <span className={r.actualDays > r.etaDays ? "text-red-400" : "text-emerald-400"}>
                                                    {r.actualDays}d actual
                                                </span>
                                            </td>
                                            <td className="text-slate-300">${(r.value / 1000).toFixed(0)}k</td>
                                            <td><RiskBadge score={r.riskScore} level={r.riskLevel} /></td>
                                            <td>
                                                {r.txId ? (
                                                    <a href={r.explorerUrl} target="_blank" rel="noopener noreferrer"
                                                        className="txid hover:text-cyan-300 transition-colors">
                                                        {r.txId.slice(0, 6)}…
                                                    </a>
                                                ) : <span className="text-slate-700 text-xs">—</span>}
                                            </td>
                                            <td>
                                                {/* What-if button in table row */}
                                                <button
                                                    onClick={() => openWhatIf(r)}
                                                    className="flex items-center gap-1 text-[11px] font-medium
                                                           text-purple-400 hover:text-purple-300 transition-colors
                                                           whitespace-nowrap"
                                                >
                                                    <svg xmlns="http://www.w3.org/2000/svg" className="w-3 h-3" viewBox="0 0 24 24"
                                                        fill="none" stroke="currentColor" strokeWidth="2">
                                                        <path d="M9 3H5a2 2 0 0 0-2 2v4m6-6h10a2 2 0 0 1 2 2v4M9 3v18
                                                             m0 0h10a2 2 0 0 0 2-2V9M9 21H5a2 2 0 0 1-2-2V9m0 0h18"/>
                                                    </svg>
                                                    What-if
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}
            </div>

            {/* ── Map view ────────────────────────────────────── */}
            {analyzed && viewMode === "map" && (
                <ShipmentsStaticMap shipments={displayed} />
            )}

            {/* ── Per-shipment What-if drawer ─────────────────────── */}
            <ShipmentWhatIfDrawer
                isOpen={whatIfOpen}
                onClose={() => setWhatIfOpen(false)}
                baseShipment={selectedShipmentForWhatIf}
            />
        </>
    );
}
