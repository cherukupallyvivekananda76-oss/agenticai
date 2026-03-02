/**
 * ShipmentCard.jsx — Individual shipment display card
 * Props: shipment (enriched with riskScore, riskLevel, reasons, txId)
 */

import { MapPin, Clock, DollarSign, AlertTriangle, ExternalLink, FlaskConical } from "lucide-react";
import RiskBadge from "./RiskBadge.jsx";

const STATUS_COLORS = {
    Delivered: "text-emerald-400 bg-emerald-400/10",
    "In Transit": "text-cyan-400 bg-cyan-400/10",
    Delayed: "text-amber-400 bg-amber-400/10",
    Stuck: "text-red-400 bg-red-400/10",
};

export default function ShipmentCard({ shipment, onWhatIfClick }) {
    const {
        shipmentId, supplierId, origin, destination,
        etaDays, actualDays, status, value,
        riskScore, riskLevel, reasons, txId, explorerUrl,
    } = shipment;

    const cardClass =
        riskLevel === "HIGH" ? "card-high" :
            riskLevel === "MEDIUM" ? "card-medium" : "card-low";

    const statusStyle = STATUS_COLORS[status] || "text-slate-400 bg-slate-400/10";
    const delay = actualDays - etaDays;

    return (
        <div className={`glass-card ${cardClass} p-5 flex flex-col gap-4 animate-slide-up`}>
            {/* ── Header ───────────────────────────────────────────── */}
            <div className="flex items-start justify-between gap-3">
                <div>
                    <div className="flex items-center gap-2 mb-1">
                        <span className="font-mono text-xs text-slate-500">{shipmentId}</span>
                        <span className="text-slate-700">·</span>
                        <span className="text-xs text-slate-500">{supplierId}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-100">
                        <MapPin className="w-3.5 h-3.5 text-cyan-400 flex-shrink-0" />
                        <span>{origin}</span>
                        <span className="text-slate-600">→</span>
                        <span>{destination}</span>
                    </div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                    <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${statusStyle}`}>
                        {status}
                    </span>
                </div>
            </div>

            {/* ── Risk badge ───────────────────────────────────────── */}
            <RiskBadge score={riskScore} level={riskLevel} />

            {/* ── Stats row ───────────────────────────────────────── */}
            <div className="grid grid-cols-3 gap-3">
                <div className="flex flex-col gap-0.5">
                    <span className="text-[10px] uppercase tracking-wider text-slate-500">ETA</span>
                    <span className="text-sm font-medium text-slate-200 flex items-center gap-1">
                        <Clock className="w-3 h-3 text-slate-500" />
                        {etaDays}d
                    </span>
                </div>
                <div className="flex flex-col gap-0.5">
                    <span className="text-[10px] uppercase tracking-wider text-slate-500">Actual</span>
                    <span className={`text-sm font-medium flex items-center gap-1 ${delay > 0 ? "text-red-400" : "text-emerald-400"}`}>
                        <Clock className="w-3 h-3" />
                        {actualDays}d
                        {delay > 0 && <span className="text-[10px] text-red-400">(+{delay})</span>}
                    </span>
                </div>
                <div className="flex flex-col gap-0.5">
                    <span className="text-[10px] uppercase tracking-wider text-slate-500">Value</span>
                    <span className="text-sm font-medium text-slate-200 flex items-center gap-1">
                        <DollarSign className="w-3 h-3 text-slate-500" />
                        {(value / 1000).toFixed(0)}k
                    </span>
                </div>
            </div>

            {/* ── Risk reasons (only for MEDIUM / HIGH) ─────────────── */}
            {(riskLevel === "HIGH" || riskLevel === "MEDIUM") && reasons && reasons.length > 0 && (
                <div className="flex flex-col gap-1.5 pt-2 border-t border-slate-800/60">
                    <span className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold mb-0.5">
                        Risk Factors
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                        {reasons.map((r, i) => (
                            <span
                                key={i}
                                className={`inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full border
                                    ${riskLevel === "HIGH"
                                        ? "bg-red-500/10 text-red-300 border-red-500/25"
                                        : "bg-amber-500/10 text-amber-300 border-amber-500/25"
                                    }`}
                            >
                                <AlertTriangle className="w-2.5 h-2.5 flex-shrink-0" />
                                {r}
                            </span>
                        ))}
                    </div>
                </div>
            )}

            {/* ── Algorand txId ────────────────────────────────────── */}
            {txId && (
                <div className="flex items-center justify-between pt-1 border-t border-slate-800/60">
                    <span className="text-[10px] uppercase tracking-wider text-slate-500">Algorand TxID</span>
                    <a
                        href={explorerUrl || "#"}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1.5 group"
                        title={txId}
                    >
                        <span className="txid group-hover:text-cyan-300 transition-colors">
                            {txId.slice(0, 8)}…{txId.slice(-6)}
                        </span>
                        <ExternalLink className="w-3 h-3 text-slate-600 group-hover:text-cyan-400 transition-colors" />
                    </a>
                </div>
            )}

            {/* ── What-if button (only when callback provided) ─────── */}
            {onWhatIfClick && (
                <button
                    onClick={() => onWhatIfClick(shipment)}
                    className="flex items-center gap-1.5 text-[11px] font-medium text-purple-400
                               hover:text-purple-300 transition-colors self-start mt-0.5"
                    id={`whatif-btn-${shipmentId}`}
                >
                    <FlaskConical className="w-3 h-3" />
                    What-if
                </button>
            )}
        </div>
    );
}
