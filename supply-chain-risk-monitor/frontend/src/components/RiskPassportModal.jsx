/**
 * RiskPassportModal.jsx
 * ─────────────────────────────────────────────────────────────
 * Modal dialog showing the "Risk Passport" for a high-risk
 * alert entry from the Public Ledger.
 *
 * Props:
 *   alert   – alert object (shipmentId, supplierId, riskScore,
 *             riskLevel, reasons, txId, explorerUrl, timestamp)
 *   onClose – function to close the modal
 * ─────────────────────────────────────────────────────────────
 */

import { X, ExternalLink, ShieldAlert, Clock, Hash, AlertTriangle } from "lucide-react";
import RiskBadge from "./RiskBadge.jsx";

export default function RiskPassportModal({ alert, onClose }) {
    if (!alert) return null;

    const {
        shipmentId,
        supplierId,
        origin,
        destination,
        riskScore,
        riskLevel,
        reasons,
        txId,
        explorerUrl,
        timestamp,
    } = alert;

    // Prevent background scroll while modal is open
    // (handled by CSS overflow-hidden on overlay)

    return (
        <>
            {/* ── Dark overlay ─────────────────────────────────────── */}
            <div
                className="modal-overlay"
                onClick={onClose}
                aria-label="Close modal"
            />

            {/* ── Modal panel ──────────────────────────────────────── */}
            <div className="modal-panel" role="dialog" aria-modal="true"
                aria-label={`Risk Passport – ${shipmentId}`}>

                {/* Header */}
                <div className="modal-header">
                    <div className="flex items-center gap-3">
                        <div className="relative">
                            <ShieldAlert className="w-5 h-5 text-red-400" />
                        </div>
                        <div>
                            <h2 className="modal-title">
                                Risk Passport
                                <span className="font-mono ml-2 text-cyan-400">– {shipmentId}</span>
                            </h2>
                            {supplierId && (
                                <p className="text-xs text-slate-500 mt-0.5">
                                    {supplierId}
                                    {origin && destination && (
                                        <span className="ml-2">
                                            · {origin} <span className="text-slate-700">→</span> {destination}
                                        </span>
                                    )}
                                </p>
                            )}
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="modal-close-btn"
                        aria-label="Close"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                {/* Body */}
                <div className="modal-body">

                    {/* ── Risk level + score ─────────────────────── */}
                    <div className="modal-section">
                        <span className="modal-label">Risk Assessment</span>
                        <div className="flex items-center gap-3 mt-1.5">
                            <RiskBadge score={riskScore} level={riskLevel} />
                        </div>
                    </div>

                    {/* ── Risk reasons ──────────────────────────── */}
                    {reasons && reasons.length > 0 && (
                        <div className="modal-section">
                            <span className="modal-label">Risk Factors</span>
                            <div className="flex flex-wrap gap-1.5 mt-1.5">
                                {reasons.map((r, i) => (
                                    <span
                                        key={i}
                                        className="inline-flex items-center gap-1 text-[11px] font-medium px-2.5 py-1 rounded-full bg-red-500/10 text-red-300 border border-red-500/25"
                                    >
                                        <AlertTriangle className="w-2.5 h-2.5 flex-shrink-0" />
                                        {r}
                                    </span>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* ── Timestamp ─────────────────────────────── */}
                    <div className="modal-section">
                        <span className="modal-label">
                            <Clock className="w-3 h-3 inline mr-1 text-slate-500" />
                            Alert Logged
                        </span>
                        <p className="text-sm text-slate-200 mt-1">
                            {new Date(timestamp).toLocaleString(undefined, {
                                dateStyle: "long",
                                timeStyle: "medium",
                            })}
                        </p>
                    </div>

                    {/* ── Blockchain TxID ───────────────────────── */}
                    <div className="modal-section">
                        <span className="modal-label">
                            <Hash className="w-3 h-3 inline mr-1 text-slate-500" />
                            Algorand Transaction ID
                        </span>
                        {txId ? (
                            <div className="mt-1.5 flex items-center gap-2">
                                <a
                                    href={explorerUrl || "#"}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="txid-modal group flex items-center gap-2"
                                    title={txId}
                                >
                                    <span className="font-mono text-xs text-cyan-400 break-all group-hover:text-cyan-300 transition-colors">
                                        {txId}
                                    </span>
                                    <ExternalLink className="w-3.5 h-3.5 text-slate-600 group-hover:text-cyan-400 flex-shrink-0 transition-colors" />
                                </a>
                            </div>
                        ) : (
                            <p className="text-xs text-slate-600 italic mt-1">
                                Transaction not recorded (logging failed or localnet not running)
                            </p>
                        )}
                        {txId && (
                            <p className="text-[10px] text-slate-600 mt-1">
                                Click to verify on Algorand / Lora Explorer ↗
                            </p>
                        )}
                    </div>
                </div>

                {/* Footer */}
                <div className="modal-footer">
                    <span className="text-[10px] text-slate-600">
                        Immutable record anchored on Algorand blockchain
                    </span>
                    <button onClick={onClose} className="btn-primary text-xs px-4 py-2">
                        Close
                    </button>
                </div>
            </div>
        </>
    );
}
