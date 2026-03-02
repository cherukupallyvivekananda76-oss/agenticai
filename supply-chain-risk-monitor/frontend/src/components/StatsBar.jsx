/**
 * StatsBar.jsx — Summary stat cards for Distributor view
 * Props: results (array of scored shipments)
 *
 * Shows 4 cards: Total Shipments | High Risk (highlighted) | Medium Risk | Low Risk
 */

import { Package, ShieldAlert, TrendingUp, CheckCircle } from "lucide-react";

export default function StatsBar({ results }) {
    if (!results || results.length === 0) return null;

    const total  = results.length;
    const high   = results.filter(r => r.riskLevel === "HIGH").length;
    const medium = results.filter(r => r.riskLevel === "MEDIUM").length;
    const low    = results.filter(r => r.riskLevel === "LOW").length;

    const tiles = [
        {
            icon: Package,
            label: "Total Analyzed",
            value: total,
            valueClass: "text-slate-100",
            iconClass: "text-cyan-400",
            cardExtra: "",
        },
        {
            icon: ShieldAlert,
            label: "High Risk",
            value: high,
            valueClass: "text-red-400",
            iconClass: "text-red-400",
            sub: `${Math.round((high / total) * 100)}% of shipments`,
            cardExtra: "stat-tile-high",
        },
        {
            icon: TrendingUp,
            label: "Medium Risk",
            value: medium,
            valueClass: medium > 0 ? "text-amber-400" : "text-slate-400",
            iconClass: "text-amber-400",
            sub: `${Math.round((medium / total) * 100)}% of shipments`,
            cardExtra: "",
        },
        {
            icon: CheckCircle,
            label: "Low Risk",
            value: low,
            valueClass: low > 0 ? "text-emerald-400" : "text-slate-400",
            iconClass: "text-emerald-400",
            sub: `${Math.round((low / total) * 100)}% of shipments`,
            cardExtra: "",
        },
    ];

    return (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            {tiles.map((t, i) => {
                const Icon = t.icon;
                return (
                    <div key={i} className={`stat-tile ${t.cardExtra}`}>
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-medium text-slate-500 uppercase tracking-wide">
                                {t.label}
                            </span>
                            <Icon className={`w-4 h-4 ${t.iconClass}`} />
                        </div>
                        <div className={`text-3xl font-bold mt-1 ${t.valueClass}`}>
                            {t.value}
                        </div>
                        {t.sub && (
                            <div className="text-xs text-slate-600 mt-0.5">{t.sub}</div>
                        )}
                    </div>
                );
            })}
        </div>
    );
}
