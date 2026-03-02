/**
 * ShipmentWhatIfDrawer.jsx
 * ─────────────────────────────────────────────────────────────
 * Place this file in: src/components/ShipmentWhatIfDrawer.jsx
 *
 * A right-side slide-in drawer that lets the user tweak any
 * analyzed shipment's route, timing, and risk parameters, then
 * instantly compares the simulated risk against the original.
 *
 * ✅ Simulation ONLY — no DB writes, no Algorand calls.
 * ✅ User updates their CSV manually after finding a good scenario.
 *
 * Props:
 *   isOpen       boolean        — controls visibility
 *   onClose      () => void     — close callback
 *   baseShipment object | null  — analyzed shipment to pre-fill from
 * ─────────────────────────────────────────────────────────────
 */

import { useState, useEffect } from "react";
import axios from "axios";
import {
    X, RotateCcw, FlaskConical, Loader2,
    ArrowRight, MapPin, AlertTriangle,
    ChevronRight, TrendingUp, TrendingDown, Minus,
} from "lucide-react";
import RiskBadge from "./RiskBadge.jsx";

// ── Common Indian cities / ports used in shipments ────────────
// The <datalist> lets users pick from these OR type any custom city.
const LOCATIONS = [
    "Ahmedabad", "Bangalore", "Bhopal", "Bhubaneswar", "Chennai",
    "Coimbatore", "Delhi", "Goa", "Guwahati", "Gwalior",
    "Hyderabad", "Indore", "Jaipur", "Kochi", "Kolkata",
    "Lucknow", "Mumbai", "Nagpur", "Patna", "Pune",
    "Surat", "Thiruvananthapuram", "Vijayawada", "Visakhapatnam",
    // International hubs users may have in sample data
    "Shanghai", "London", "New York", "Dubai", "Los Angeles",
    "Bremen", "Seoul", "Singapore", "Tokyo",
];

const STATUSES = ["On Time", "Delayed", "Stuck", "Delivered", "In Transit"];

// ── Helpers ───────────────────────────────────────────────────
function buildFormFrom(s) {
    if (!s) return null;
    return {
        origin: s.origin ?? "",
        destination: s.destination ?? "",
        etaDays: s.etaDays ?? 1,
        actualDays: s.actualDays ?? 1,
        status: s.status ?? "On Time",
        value: s.value ?? 0,
        pastIncidents: s.pastIncidents ?? false,
    };
}

function deltaIcon(delta) {
    if (delta > 0) return <TrendingUp className="w-3.5 h-3.5 text-red-400" />;
    if (delta < 0) return <TrendingDown className="w-3.5 h-3.5 text-emerald-400" />;
    return <Minus className="w-3.5 h-3.5 text-slate-500" />;
}

// ── Shared style tokens ───────────────────────────────────────
const inputCls =
    "w-full bg-slate-900 border border-slate-700/60 text-slate-200 text-sm rounded-lg " +
    "px-3 py-2 focus:outline-none focus:border-cyan-500 transition-colors";

const labelCls = "text-[11px] uppercase tracking-wider text-slate-500 font-semibold block mb-1";

const hintCls = "text-[10px] text-slate-600 mt-1";

// ─────────────────────────────────────────────────────────────
export default function ShipmentWhatIfDrawer({ isOpen, onClose, baseShipment }) {
    const [form, setForm] = useState(null);
    const [simResult, setSimResult] = useState(null);   // { riskScore, riskLevel, reasons }
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    // Re-hydrate form whenever a new shipment opens the drawer
    useEffect(() => {
        if (baseShipment) {
            setForm(buildFormFrom(baseShipment));
            setSimResult(null);
            setError(null);
        }
    }, [baseShipment]);

    // Close on Escape key
    useEffect(() => {
        const onKey = (e) => { if (e.key === "Escape") onClose(); };
        if (isOpen) window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [isOpen, onClose]);

    if (!isOpen || !baseShipment || !form) return null;

    // ── Field updater — clears previous result on any change ──
    const set = (field, value) => {
        setForm((prev) => ({ ...prev, [field]: value }));
        setSimResult(null);
        setError(null);
    };

    const handleReset = () => {
        setForm(buildFormFrom(baseShipment));
        setSimResult(null);
        setError(null);
    };

    // ── Simulate ──────────────────────────────────────────────
    const handleSimulate = async () => {
        setLoading(true);
        setSimResult(null);
        setError(null);
        try {
            const payload = {
                shipment: {
                    shipmentId: baseShipment.shipmentId,
                    supplierId: baseShipment.supplierId,
                    origin: String(form.origin).trim() || "Origin",
                    destination: String(form.destination).trim() || "Destination",
                    etaDays: Number(form.etaDays),
                    actualDays: Number(form.actualDays),
                    status: form.status,
                    value: Number(form.value),
                    pastIncidents: Boolean(form.pastIncidents),
                },
            };
            const res = await axios.post("/simulateShipment", payload);
            if (res.data.success) {
                setSimResult(res.data.simulation);
            } else {
                setError(res.data.error || "Simulation failed.");
            }
        } catch (err) {
            setError(
                err.response?.data?.error ||
                "Simulation failed. Ensure the backend is running on port 3001."
            );
        } finally {
            setLoading(false);
        }
    };

    // ── Computed values for display ───────────────────────────
    const delay = Number(form.actualDays) - Number(form.etaDays);
    const scoreDelta = simResult ? simResult.riskScore - (baseShipment.riskScore ?? 0) : null;

    const deltaChipCls =
        scoreDelta === null ? "" :
            scoreDelta > 0 ? "bg-red-500/15 text-red-300 border-red-500/30" :
                scoreDelta < 0 ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30" :
                    "bg-slate-700/50 text-slate-400 border-slate-600/30";

    const deltaLabel =
        scoreDelta === null ? "" :
            scoreDelta > 0 ? `▲ +${scoreDelta}` :
                scoreDelta < 0 ? `▼ ${scoreDelta}` : "= No change";

    // ── Render ────────────────────────────────────────────────
    return (
        <>
            {/* Backdrop */}
            <div
                className="fixed inset-0 bg-black/55 backdrop-blur-sm z-40"
                onClick={onClose}
            />

            {/* Drawer */}
            <div
                className="fixed right-0 top-0 h-full w-full max-w-md bg-[#0d1526]
                           border-l border-slate-700/50 shadow-2xl z-50
                           flex flex-col overflow-hidden"
                style={{ animation: "slideInRight 0.22s ease-out" }}
            >
                {/* ── Header ─────────────────────────────────── */}
                <div className="flex items-start justify-between p-5 border-b border-slate-800/60 flex-shrink-0">
                    <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-2">
                            <FlaskConical className="w-4 h-4 text-purple-400" />
                            <span className="text-sm font-bold text-slate-100">
                                What-if for{" "}
                                <span className="font-mono text-cyan-400">{baseShipment.shipmentId}</span>
                            </span>
                        </div>
                        <div className="flex items-center gap-1.5 text-xs text-slate-500">
                            <MapPin className="w-3 h-3 text-slate-600" />
                            Current:&nbsp;
                            <span className="text-slate-400">{baseShipment.origin}</span>
                            <ArrowRight className="w-3 h-3 text-slate-600" />
                            <span className="text-slate-400">{baseShipment.destination}</span>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="text-slate-500 hover:text-slate-300 transition-colors p-1 -mr-1"
                        aria-label="Close drawer"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* ── Scrollable body ─────────────────────────── */}
                <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-5">

                    {/* Original risk snapshot */}
                    <div className="p-3 rounded-xl bg-slate-800/50 border border-slate-700/40">
                        <span className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold block mb-2">
                            Original Risk
                        </span>
                        <RiskBadge score={baseShipment.riskScore} level={baseShipment.riskLevel} />
                        {baseShipment.reasons?.length > 0 && (
                            <div className="mt-2 flex flex-col gap-1">
                                {baseShipment.reasons.map((r, i) => (
                                    <span key={i} className="text-[11px] text-slate-500 flex items-start gap-1">
                                        <span className="mt-0.5">•</span>{r}
                                    </span>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* ── Route ──────────────────────────────── */}
                    <section className="flex flex-col gap-3">
                        <p className="text-xs font-semibold text-slate-300">🛤 Route</p>

                        {/* Origin */}
                        <div>
                            <label htmlFor="wi-origin" className={labelCls}>
                                Origin (State / City)
                            </label>
                            <input
                                id="wi-origin"
                                list="wi-locations-origin"
                                value={form.origin}
                                onChange={(e) => set("origin", e.target.value)}
                                className={inputCls}
                                placeholder="Type or select a city…"
                                autoComplete="off"
                            />
                            <datalist id="wi-locations-origin">
                                {LOCATIONS.map((loc) => (
                                    <option key={loc} value={loc} />
                                ))}
                            </datalist>
                            <p className={hintCls}>Pick from list or type any custom city / port</p>
                        </div>

                        {/* Destination */}
                        <div>
                            <label htmlFor="wi-destination" className={labelCls}>
                                Destination (State / City)
                            </label>
                            <input
                                id="wi-destination"
                                list="wi-locations-dest"
                                value={form.destination}
                                onChange={(e) => set("destination", e.target.value)}
                                className={inputCls}
                                placeholder="Type or select a city…"
                                autoComplete="off"
                            />
                            <datalist id="wi-locations-dest">
                                {LOCATIONS.map((loc) => (
                                    <option key={loc} value={loc} />
                                ))}
                            </datalist>
                        </div>
                    </section>

                    {/* ── Timing ─────────────────────────────── */}
                    <section className="flex flex-col gap-3">
                        <p className="text-xs font-semibold text-slate-300">⏱ Timing</p>

                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label htmlFor="wi-eta" className={labelCls}>ETA Days</label>
                                <input
                                    id="wi-eta"
                                    type="number" min={1}
                                    value={form.etaDays}
                                    onChange={(e) => set("etaDays", e.target.value)}
                                    className={inputCls}
                                />
                            </div>
                            <div>
                                <label htmlFor="wi-actual" className={labelCls}>Actual Days</label>
                                <input
                                    id="wi-actual"
                                    type="number" min={1}
                                    value={form.actualDays}
                                    onChange={(e) => set("actualDays", e.target.value)}
                                    className={inputCls}
                                />
                            </div>
                        </div>

                        {/* Delay indicator */}
                        <div className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium
                            ${delay > 1 ? "bg-red-500/10 border border-red-500/25 text-red-300"
                                : delay > 0 ? "bg-amber-500/10 border border-amber-500/25 text-amber-300"
                                    : "bg-slate-800/60 border border-slate-700/40 text-slate-400"}`}
                        >
                            {deltaIcon(delay)}
                            <span>
                                {delay > 0
                                    ? `Delay = +${delay} day${delay > 1 ? "s" : ""}`
                                    : delay < 0
                                        ? `Early by ${Math.abs(delay)} day${Math.abs(delay) > 1 ? "s" : ""}`
                                        : "On time — no delay"
                                }
                            </span>
                        </div>
                        <p className={hintCls + " -mt-2"}>
                            Delay = Actual Days − ETA Days. A delay ≥ 2 days adds the highest risk factor.
                        </p>
                    </section>

                    {/* ── Status, Value, Past Incidents ──────── */}
                    <section className="flex flex-col gap-3">
                        <p className="text-xs font-semibold text-slate-300">📦 Other Parameters</p>

                        {/* Status */}
                        <div>
                            <label htmlFor="wi-status" className={labelCls}>Status</label>
                            <select
                                id="wi-status"
                                value={form.status}
                                onChange={(e) => set("status", e.target.value)}
                                className={inputCls}
                            >
                                {STATUSES.map((s) => (
                                    <option key={s} value={s}>{s}</option>
                                ))}
                            </select>
                        </div>

                        {/* Cargo value */}
                        <div>
                            <label htmlFor="wi-value" className={labelCls}>Cargo Value (USD)</label>
                            <input
                                id="wi-value"
                                type="number" min={0} step={1000}
                                value={form.value}
                                onChange={(e) => set("value", e.target.value)}
                                className={inputCls}
                            />
                            <p className={hintCls}>Values above $50,000 add a risk factor</p>
                        </div>

                        {/* Past incidents toggle */}
                        <div className="flex items-center justify-between">
                            <div>
                                <span className={labelCls}>Past Incidents</span>
                                <p className={hintCls + " mt-0"}>Supplier has incident history (+30 risk)</p>
                            </div>
                            <button
                                type="button"
                                id="wi-incidents-toggle"
                                onClick={() => set("pastIncidents", !form.pastIncidents)}
                                className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer
                                    rounded-full border-2 transition-colors duration-200 focus:outline-none
                                    ${form.pastIncidents
                                        ? "bg-red-500/80 border-red-500"
                                        : "bg-slate-700 border-slate-600"
                                    }`}
                                aria-label="Toggle past incidents"
                            >
                                <span className={`inline-block h-4 w-4 mt-0.5 rounded-full bg-white shadow
                                    transition-transform duration-200
                                    ${form.pastIncidents ? "translate-x-5" : "translate-x-0.5"}`}
                                />
                            </button>
                        </div>
                    </section>

                    {/* ── Action buttons ───────────────────────── */}
                    <div className="flex gap-2">
                        <button
                            id="wi-simulate-btn"
                            onClick={handleSimulate}
                            disabled={loading}
                            className="btn-primary flex-1 justify-center"
                            style={{
                                background: loading
                                    ? undefined
                                    : "linear-gradient(135deg, #7c3aed, #6d28d9)",
                            }}
                        >
                            {loading
                                ? <><Loader2 className="w-4 h-4 animate-spin" /> Simulating…</>
                                : <><FlaskConical className="w-4 h-4" /> Simulate New Risk</>
                            }
                        </button>
                        <button
                            id="wi-reset-btn"
                            onClick={handleReset}
                            title="Reset all fields to original shipment values"
                            className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-700/60
                                       text-slate-400 hover:text-slate-200 hover:border-slate-500
                                       text-xs transition-all flex-shrink-0"
                        >
                            <RotateCcw className="w-3.5 h-3.5" /> Reset
                        </button>
                    </div>

                    {/* Error */}
                    {error && (
                        <div className="flex items-start gap-2 px-3 py-3 rounded-xl
                                        bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
                            <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                            <span>{error}</span>
                        </div>
                    )}

                    {/* ── Simulation result ─────────────────────── */}
                    {simResult && (
                        <div className="flex flex-col gap-3 pt-4 border-t border-slate-800/60 animate-fade-in">

                            {/* Route echo */}
                            <div className="flex items-center gap-1.5 text-xs text-slate-500">
                                <MapPin className="w-3 h-3 text-slate-600" />
                                Simulated route:&nbsp;
                                <span className="text-cyan-400/80">{form.origin}</span>
                                <ArrowRight className="w-3 h-3 text-slate-600" />
                                <span className="text-cyan-400/80">{form.destination}</span>
                            </div>

                            {/* Score delta chip */}
                            {scoreDelta !== null && (
                                <span className={`inline-flex items-center gap-1.5 text-xs font-semibold
                                    px-2.5 py-1 rounded-full w-fit border ${deltaChipCls}`}>
                                    {deltaIcon(scoreDelta)}
                                    {deltaLabel} vs original
                                </span>
                            )}

                            {/* Simulated risk badge */}
                            <div>
                                <span className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold block mb-2">
                                    Simulated Risk
                                </span>
                                <RiskBadge score={simResult.riskScore} level={simResult.riskLevel} />
                            </div>

                            {/* Reasons */}
                            {simResult.reasons.length > 0 ? (
                                <div className="flex flex-col gap-1.5">
                                    <span className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">
                                        Risk Factors
                                    </span>
                                    {simResult.reasons.map((r, i) => (
                                        <div key={i} className="flex items-start gap-1.5">
                                            <ChevronRight className={`w-3 h-3 mt-0.5 flex-shrink-0 ${simResult.riskLevel === "HIGH" ? "text-red-400"
                                                    : simResult.riskLevel === "MEDIUM" ? "text-amber-400"
                                                        : "text-emerald-400"}`}
                                            />
                                            <span className={`text-xs ${simResult.riskLevel === "HIGH" ? "text-red-300"
                                                    : simResult.riskLevel === "MEDIUM" ? "text-amber-300"
                                                        : "text-emerald-300"}`}>
                                                {r}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <p className="text-xs text-emerald-400">
                                    ✓ No risk factors detected — this scenario looks safe!
                                </p>
                            )}
                        </div>
                    )}
                </div>

                {/* ── Footer ──────────────────────────────────── */}
                <div className="p-4 border-t border-slate-800/60 flex-shrink-0 flex flex-col gap-1.5">
                    <p className="text-[10px] text-slate-600 text-center leading-relaxed">
                        🔒 <strong className="text-slate-500">Sandbox only.</strong> This does not change
                        your CSV, shipment records, or on-chain alerts.
                    </p>
                    <p className="text-[10px] text-slate-700 text-center leading-relaxed">
                        Use this tool to experiment with routes and timings, then{" "}
                        <strong className="text-slate-600">manually update your CSV file</strong>{" "}
                        if you are satisfied with a new scenario.
                    </p>
                </div>
            </div>

            {/* Slide-in animation */}
            <style>{`
                @keyframes slideInRight {
                    from { transform: translateX(100%); opacity: 0; }
                    to   { transform: translateX(0);    opacity: 1; }
                }
            `}</style>
        </>
    );
}
