/**
 * AlertsTable.jsx — Table of blockchain-logged high-risk events (Public view)
 * Props:
 *   alerts      – array of alert objects from GET /alerts
 *   onRowClick  – callback(alert) when a row is clicked
 */

import { ExternalLink, ShieldAlert } from "lucide-react";
import RiskBadge from "./RiskBadge.jsx";

export default function AlertsTable({ alerts, onRowClick }) {
    if (!alerts || alerts.length === 0) {
        return (
            <div className="glass-card p-12 flex flex-col items-center justify-center gap-3 text-center">
                <ShieldAlert className="w-10 h-10 text-slate-700" />
                <p className="text-slate-500 text-sm">No blockchain alerts recorded yet.</p>
                <p className="text-slate-600 text-xs">Run an analysis first — high-risk shipments will appear here.</p>
            </div>
        );
    }

    return (
        <div className="glass-card overflow-hidden">
            <div className="overflow-x-auto">
                <table className="w-full risk-table">
                    <thead>
                        <tr>
                            <th>Shipment ID</th>
                            <th>Supplier</th>
                            <th>Route</th>
                            <th>Risk</th>
                            <th>Timestamp</th>
                            <th>Reasons</th>
                            <th>Txn ID</th>
                        </tr>
                    </thead>
                    <tbody>
                        {alerts.map((alert, i) => (
                            <tr
                                key={i}
                                className="hover:bg-red-500/5 cursor-pointer transition-colors"
                                onClick={() => onRowClick && onRowClick(alert)}
                                title="Click to view Risk Passport"
                            >
                                <td>
                                    <span className="font-mono text-xs text-cyan-400 bg-navy-800 px-2 py-0.5 rounded">
                                        {alert.shipmentId}
                                    </span>
                                </td>
                                <td className="text-slate-400">{alert.supplierId}</td>
                                <td>
                                    <span className="text-slate-300">
                                        {alert.origin} <span className="text-slate-600">→</span> {alert.destination}
                                    </span>
                                </td>
                                <td>
                                    <RiskBadge score={alert.riskScore} level={alert.riskLevel} />
                                </td>
                                <td className="text-slate-500 text-xs whitespace-nowrap">
                                    {new Date(alert.timestamp).toLocaleString()}
                                </td>
                                <td>
                                    <div className="flex flex-col gap-0.5">
                                        {alert.reasons?.map((r, j) => (
                                            <span key={j} className="text-xs text-slate-500">• {r}</span>
                                        ))}
                                    </div>
                                </td>
                                <td>
                                    {alert.txId ? (
                                        <a
                                            href={alert.explorerUrl || "#"}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="flex items-center gap-1 group"
                                            title={alert.txId}
                                            onClick={(e) => e.stopPropagation()}
                                        >
                                            <span className="txid group-hover:text-cyan-300 transition-colors">
                                                {alert.txId.slice(0, 8)}…{alert.txId.slice(-6)}
                                            </span>
                                            <ExternalLink className="w-3 h-3 text-slate-600 group-hover:text-cyan-400 transition-colors" />
                                        </a>
                                    ) : (
                                        <span className="text-xs text-slate-600 italic">Logging failed</span>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            <div className="px-4 py-2 border-t border-slate-800/60 text-[10px] text-slate-600">
                Click any row to view the full Risk Passport
            </div>
        </div>
    );
}
