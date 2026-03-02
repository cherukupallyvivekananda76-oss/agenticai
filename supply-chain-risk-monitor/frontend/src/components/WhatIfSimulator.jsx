/**
 * WhatIfSimulator.jsx
 * ─────────────────────────────────────────────────────────────
 * Place this file in: src/components/WhatIfSimulator.jsx
 *
 * A self-contained "what-if" panel that lets users tweak shipment
 * parameters and instantly see the predicted risk score + reasons,
 * without creating a real shipment or on-chain record.
 *
 * Props: none (fully self-contained)
 * API:   POST /simulateShipment
 * ─────────────────────────────────────────────────────────────
 */

import { useState } from "react";
import axios from "axios";
import { FlaskConical, Loader2, AlertTriangle, ChevronRight } from "lucide-react";
import RiskBadge from "./RiskBadge.jsx";

const STATUSES = ["On Time", "Delayed", "Stuck", "Delivered", "In Transit"];

// Default form values — represent a "safe" baseline scenario
const DEFAULT = {
    etaDays: 7,
    actualDays: 7,
    status: "On Time",
    value: 10000,
    pastIncidents: false,
};

export default function WhatIfSimulator() {
    const [form, setForm] = useState(DEFAULT);
    const [result, setResult] = useState(null);   // { riskScore, riskLevel, reasons }
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    // ── Generic field updater ─────────────────────────────────
    const set = (field, value) => {
        setForm((prev) => ({ ...prev, [field]: value }));
        setResult(null); // clear previous result when form changes
        setError(null);
    };

    // ── Submit simulation ─────────────────────────────────────
    const handleSimulate = async (e) => {
        e.preventDefault();
        setLoading(true);
        setResult(null);
        setError(null);

        try {
            const res = await axios.post("/simulateShipment", {
                shipment: {
                    ...form,
                    etaDays: Number(form.etaDays),
                    actualDays: Number(form.actualDays),
                    value: Number(form.value),
                    pastIncidents: Boolean(form.pastIncidents),
                },
            });

            if (res.data.success) {
                setResult(res.data.simulation);
            } else {
                setError(res.data.error || "Simulation failed.");
            }
        } catch (err) {
            const msg = err.response?.data?.error || "Simulation failed. Please check values or try again.";
            setError(msg);
        } finally {
            setLoading(false);
        }
    };

    // ── Input class helper ────────────────────────────────────
    const inputCls =
        "w-full bg-navy-900 border border-slate-700/60 text-slate-200 text-sm rounded-lg px-3 py-2 " +
        "focus:outline-none focus:border-cyan-500 transition-colors";

    return (
        <div className="glass-card p-5 flex flex-col gap-5 border border-slate-700/50">
            {/* ── Header ─────────────────────────────────────────── */}
            <div className="flex items-center gap-2">
                <FlaskConical className="w-4 h-4 text-purple-400" />
                <span className="text-sm font-semibold text-slate-200">What-if Risk Simulator</span>
            </div>

            {/* ── Form ───────────────────────────────────────────── */}
            <form onSubmit={handleSimulate} className="flex flex-col gap-4">
                {/* Row 1: ETA / Actual days */}
                <div className="grid grid-cols-2 gap-3">
                    <div className="flex flex-col gap-1.5">
                        <label className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold">
                            ETA Days
                        </label>
                        <input
                            type="number"
                            min={1}
                            value={form.etaDays}
                            onChange={(e) => set("etaDays", e.target.value)}
                            className={inputCls}
                            id="sim-eta-days"
                        />
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <label className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold">
                            Actual Days
                        </label>
                        <input
                            type="number"
                            min={1}
                            value={form.actualDays}
                            onChange={(e) => set("actualDays", e.target.value)}
                            className={inputCls}
                            id="sim-actual-days"
                        />
                    </div>
                </div>

                {/* Row 2: Status */}
                <div className="flex flex-col gap-1.5">
                    <label className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold">
                        Status
                    </label>
                    <select
                        value={form.status}
                        onChange={(e) => set("status", e.target.value)}
                        className={inputCls}
                        id="sim-status"
                    >
                        {STATUSES.map((s) => (
                            <option key={s} value={s}>{s}</option>
                        ))}
                    </select>
                </div>

                {/* Row 3: Cargo Value */}
                <div className="flex flex-col gap-1.5">
                    <label className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold">
                        Cargo Value (USD)
                    </label>
                    <input
                        type="number"
                        min={0}
                        step={1000}
                        value={form.value}
                        onChange={(e) => set("value", e.target.value)}
                        className={inputCls}
                        id="sim-value"
                    />
                    <span className="text-[10px] text-slate-600">Values above $50,000 add a risk factor</span>
                </div>

                {/* Row 4: Past Incidents toggle */}
                <div className="flex items-center justify-between">
                    <div className="flex flex-col gap-0.5">
                        <span className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold">
                            Past Incidents
                        </span>
                        <span className="text-[10px] text-slate-600">Supplier has a history of incidents</span>
                    </div>
                    {/* Toggle switch */}
                    <button
                        type="button"
                        id="sim-past-incidents-toggle"
                        onClick={() => set("pastIncidents", !form.pastIncidents)}
                        className={`
                            relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2
                            transition-colors duration-200 ease-in-out focus:outline-none
                            ${form.pastIncidents
                                ? "bg-red-500/80 border-red-500"
                                : "bg-slate-700 border-slate-600"
                            }
                        `}
                        aria-label="Toggle past incidents"
                    >
                        <span
                            className={`
                                inline-block h-4 w-4 mt-0.5 rounded-full bg-white shadow
                                transition-transform duration-200 ease-in-out
                                ${form.pastIncidents ? "translate-x-5" : "translate-x-0.5"}
                            `}
                        />
                    </button>
                </div>

                {/* Simulate button */}
                <button
                    type="submit"
                    id="simulate-risk-btn"
                    disabled={loading}
                    className="btn-primary justify-center w-full mt-1"
                    style={{ background: loading ? undefined : "linear-gradient(135deg, #7c3aed, #6d28d9)" }}
                >
                    {loading ? (
                        <><Loader2 className="w-4 h-4 animate-spin" /> Calculating…</>
                    ) : (
                        <><FlaskConical className="w-4 h-4" /> Simulate Risk</>
                    )}
                </button>

                {/* Disclaimer */}
                <p className="text-[10px] text-slate-600 text-center leading-relaxed">
                    This does not create a real shipment or on-chain alert.
                    It only simulates risk using the same engine as your real data.
                </p>
            </form>

            {/* ── Error ────────────────────────────────────────────── */}
            {error && (
                <div className="flex items-start gap-2 px-3 py-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
                    <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                    <span>{error}</span>
                </div>
            )}

            {/* ── Result ───────────────────────────────────────────── */}
            {result && (
                <div className="flex flex-col gap-3 pt-1 border-t border-slate-800/60 animate-fade-in">
                    <span className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold">
                        Simulation Result
                    </span>

                    {/* Risk badge (reuses existing component) */}
                    <RiskBadge score={result.riskScore} level={result.riskLevel} />

                    {/* Risk reasons */}
                    {result.reasons.length > 0 ? (
                        <div className="flex flex-col gap-1.5">
                            <span className="text-[10px] uppercase tracking-wider text-slate-500">Risk Factors</span>
                            <div className="flex flex-col gap-1">
                                {result.reasons.map((r, i) => (
                                    <div key={i} className="flex items-start gap-1.5">
                                        <ChevronRight className={`w-3 h-3 mt-0.5 flex-shrink-0 ${result.riskLevel === "HIGH" ? "text-red-400" : "text-amber-400"
                                            }`} />
                                        <span className={`text-xs ${result.riskLevel === "HIGH" ? "text-red-300" :
                                                result.riskLevel === "MEDIUM" ? "text-amber-300" : "text-emerald-300"
                                            }`}>
                                            {r}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ) : (
                        <p className="text-xs text-emerald-400">✓ No risk factors detected — this shipment looks safe.</p>
                    )}
                </div>
            )}
        </div>
    );
}
