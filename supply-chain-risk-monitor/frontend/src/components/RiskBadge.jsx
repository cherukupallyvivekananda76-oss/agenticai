/**
 * RiskBadge.jsx — Color-coded risk level pill
 * Props: score (number), level ("LOW" | "MEDIUM" | "HIGH")
 */

const LEVEL_CONFIG = {
    HIGH: { label: "HIGH RISK", bg: "bg-red-500/15", text: "text-red-400", border: "border-red-500/40", dot: "bg-red-400" },
    MEDIUM: { label: "MEDIUM RISK", bg: "bg-amber-500/15", text: "text-amber-400", border: "border-amber-500/40", dot: "bg-amber-400" },
    LOW: { label: "LOW RISK", bg: "bg-emerald-500/15", text: "text-emerald-400", border: "border-emerald-500/40", dot: "bg-emerald-400" },
};

export default function RiskBadge({ score, level }) {
    const cfg = LEVEL_CONFIG[level] || LEVEL_CONFIG.LOW;
    return (
        <span
            className={`
        inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold
        border ${cfg.bg} ${cfg.text} ${cfg.border}
      `}
        >
            <span className={`relative flex h-2 w-2`}>
                {level === "HIGH" && (
                    <span className={`animate-ping absolute inline-flex h-full w-full rounded-full ${cfg.dot} opacity-60`} />
                )}
                <span className={`relative inline-flex rounded-full h-2 w-2 ${cfg.dot}`} />
            </span>
            {score} · {cfg.label}
        </span>
    );
}
