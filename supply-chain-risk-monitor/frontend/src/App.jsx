import { useState } from "react";
import { ShieldAlert, ShieldCheck, Globe, Truck } from "lucide-react";
import SupplierView from "./views/SupplierView.jsx";
import DistributorView from "./views/DistributorView.jsx";
import PublicView from "./views/PublicView.jsx";

const ROLES = [
    {
        id: "supplier",
        label: "Supplier",
        icon: Truck,
        description: "View your shipments & risk scores",
    },
    {
        id: "distributor",
        label: "Distributor",
        icon: ShieldAlert,
        description: "Monitor all shipments across suppliers",
    },
    {
        id: "public",
        label: "Public Ledger",
        icon: Globe,
        description: "Blockchain-verified risk alerts",
    },
];

export default function App() {
    const [activeRole, setActiveRole] = useState("distributor");

    // ── Shared analysis state ─────────────────────────────────
    // Lifted here so analyzed shipments survive tab switches.
    const [analyzedShipments, setAnalyzedShipments] = useState([]);
    const [analysisStats, setAnalysisStats] = useState({
        total: 0, high: 0, medium: 0, low: 0,
    });

    return (
        <div className="min-h-screen" style={{ background: "#0a0f1e" }}>
            {/* ── Header ─────────────────────────────────────────── */}
            <header className="border-b border-slate-800/60 backdrop-blur-sm sticky top-0 z-50"
                style={{ background: "rgba(4,11,26,0.85)" }}>
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
                    {/* Logo */}
                    <div className="flex items-center gap-3">
                        <div className="relative">
                            <ShieldCheck className="w-8 h-8 text-cyan-400" />
                            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-emerald-400 rounded-full border border-navy-900 animate-pulse-slow" />
                        </div>
                        <div>
                            <h1 className="text-lg font-bold tracking-tight text-white leading-none">
                                Chain<span className="text-cyan-400">Guard</span>
                            </h1>
                            <p className="text-[10px] text-slate-500 uppercase tracking-widest leading-none mt-0.5">
                                AI Supply Chain Risk Monitor
                            </p>
                        </div>
                    </div>

                    {/* Algorand badge */}
                    <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-navy-800 border border-slate-700/50">
                        <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse-slow" />
                        <span className="text-xs text-slate-400 font-medium">Algorand Localnet</span>
                    </div>
                </div>
            </header>

            {/* ── Role Selector ──────────────────────────────────── */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
                <div className="flex flex-col sm:flex-row gap-3 sm:items-center mb-8">
                    <span className="text-xs font-semibold tracking-widest uppercase text-slate-500 pr-2">
                        View as:
                    </span>
                    <div className="flex gap-2 flex-wrap">
                        {ROLES.map((role) => {
                            const Icon = role.icon;
                            return (
                                <button
                                    key={role.id}
                                    id={`role-btn-${role.id}`}
                                    onClick={() => setActiveRole(role.id)}
                                    className={`role-tab flex items-center gap-2 ${activeRole === role.id ? "active" : ""}`}
                                >
                                    <Icon className="w-4 h-4" />
                                    {role.label}
                                </button>
                            );
                        })}
                    </div>
                    <span className="text-xs text-slate-500 sm:ml-2">
                        {ROLES.find((r) => r.id === activeRole)?.description}
                    </span>
                </div>

                {/* ── Active View ──────────────────────────────────── */}
                <div className="animate-fade-in pb-16">
                    {activeRole === "supplier" && <SupplierView />}
                    {activeRole === "distributor" && (
                        <DistributorView
                            analyzedShipments={analyzedShipments}
                            setAnalyzedShipments={setAnalyzedShipments}
                            analysisStats={analysisStats}
                            setAnalysisStats={setAnalysisStats}
                        />
                    )}
                    {activeRole === "public" && (
                        <PublicView analysisStats={analysisStats} />
                    )}
                </div>
            </div>

            {/* ── Footer ─────────────────────────────────────────── */}
            <footer className="fixed bottom-0 left-0 right-0 border-t border-slate-800/40 bg-navy-950/80 backdrop-blur-sm">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 h-10 flex items-center justify-between text-[11px] text-slate-600">
                    <span>ChainGuard — Hackathon MVP · Built on Algorand</span>
                    <a
                        href="https://lora.algokit.io/localnet"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-cyan-600 hover:text-cyan-400 transition-colors"
                    >
                        Lora Explorer ↗
                    </a>
                </div>
            </footer>
        </div>
    );
}
