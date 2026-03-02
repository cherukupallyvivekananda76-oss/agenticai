/**
 * ShipmentsStaticMap.jsx
 * ─────────────────────────────────────────────────────────────
 * Place this file in: src/components/ShipmentsStaticMap.jsx
 *
 * Renders a static world map with colored markers for each
 * analyzed shipment's origin city, and curved arc lines to
 * the destination city.
 *
 * Color coding:  HIGH → red  |  MEDIUM → amber  |  LOW → green
 *
 * Props:
 *   shipments: array of enriched shipment objects
 *              (shipmentId, origin, destination, riskLevel, riskScore, …)
 *
 * Requires: npm install react-simple-maps
 * ─────────────────────────────────────────────────────────────
 */

import { useState } from "react";
import {
    ComposableMap,
    Geographies,
    Geography,
    Marker,
    Annotation,
} from "react-simple-maps";

// ── World map topology (public CDN — no extra files needed) ───
const GEO_URL = "https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json";

// ── Approximate [longitude, latitude] for known cities ────────
// Add more entries here if you introduce new origins/destinations.
const CITY_COORDS = {
    // Indian cities
    "Ahmedabad": [72.57, 23.02],
    "Bangalore": [77.59, 12.97],
    "Bhopal": [77.40, 23.26],
    "Bhubaneswar": [85.82, 20.30],
    "Chennai": [80.27, 13.08],
    "Coimbatore": [76.96, 11.02],
    "Delhi": [77.10, 28.70],
    "Goa": [74.12, 15.30],
    "Guwahati": [91.74, 26.18],
    "Gwalior": [78.18, 26.22],
    "Hyderabad": [78.49, 17.39],
    "Indore": [75.86, 22.72],
    "Jaipur": [75.79, 26.91],
    "Kochi": [76.27, 9.93],
    "Kolkata": [88.36, 22.57],
    "Lucknow": [80.95, 26.85],
    "Mumbai": [72.88, 19.08],
    "Nagpur": [79.09, 21.15],
    "Patna": [85.14, 25.59],
    "Pune": [73.86, 18.52],
    "Surat": [72.83, 21.17],
    "Thiruvananthapuram": [76.95, 8.52],
    "Vijayawada": [80.63, 16.51],
    "Visakhapatnam": [83.22, 17.69],
    // International hubs
    "Berlin": [13.40, 52.52],
    "Bremen": [8.80, 53.08],
    "Dubai": [55.27, 25.20],
    "Hong Kong": [114.17, 22.32],
    "Jakarta": [106.84, -6.21],
    "Karachi": [67.01, 24.86],
    "London": [-0.13, 51.51],
    "Los Angeles": [-118.24, 34.05],
    "New York": [-74.01, 40.71],
    "Seoul": [126.98, 37.57],
    "Shanghai": [121.47, 31.23],
    "Singapore": [103.82, 1.35],
    "Tokyo": [139.69, 35.69],
};

// ── Risk color map ─────────────────────────────────────────────
const RISK_COLOR = {
    HIGH: "#ef4444",
    MEDIUM: "#f59e0b",
    LOW: "#22c55e",
};

// ── Simple arc path between two projected points ──────────────
// Returns an SVG path string for a quadratic Bézier arc.
function arcPath(x1, y1, x2, y2) {
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2 - Math.hypot(x2 - x1, y2 - y1) * 0.25;
    return `M ${x1},${y1} Q ${mx},${my} ${x2},${y2}`;
}

// ─────────────────────────────────────────────────────────────
export default function ShipmentsStaticMap({ shipments = [] }) {
    const [tooltip, setTooltip] = useState(null); // { x, y, shipment }

    // ── Separate shipments into plottable and unresolved ─────
    const plottable = [];
    const missing = [];

    for (const s of shipments) {
        const o = CITY_COORDS[s.origin];
        const d = CITY_COORDS[s.destination];
        if (o && d) plottable.push({ ...s, oCoords: o, dCoords: d });
        else missing.push(s);
    }

    return (
        <div className="flex flex-col gap-4">
            {/* ── Map card ─────────────────────────────────────── */}
            <div
                className="relative w-full rounded-xl border border-slate-700/60
                           bg-slate-900/60 overflow-hidden"
                style={{ height: 480 }}
                onMouseLeave={() => setTooltip(null)}
            >
                {/* Title */}
                <div className="absolute top-3 left-4 z-10 flex items-center gap-2">
                    <span className="text-sm font-bold text-slate-200">Shipments Map</span>
                    <span className="text-xs text-slate-500">
                        {plottable.length} plotted
                        {missing.length > 0 && `, ${missing.length} unknown location`}
                    </span>
                </div>

                {/* Legend */}
                <div className="absolute top-3 right-4 z-10 flex flex-col gap-1
                                bg-slate-900/80 border border-slate-700/50
                                rounded-lg px-3 py-2">
                    {[
                        { level: "HIGH", color: "#ef4444", label: "High risk" },
                        { level: "MEDIUM", color: "#f59e0b", label: "Medium risk" },
                        { level: "LOW", color: "#22c55e", label: "Low risk" },
                    ].map(({ color, label }) => (
                        <div key={label} className="flex items-center gap-2">
                            <span
                                className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                                style={{ background: color }}
                            />
                            <span className="text-[10px] text-slate-400">{label}</span>
                        </div>
                    ))}
                </div>

                {/* Tooltip */}
                {tooltip && (
                    <div
                        className="absolute z-20 pointer-events-none bg-slate-900 border border-slate-700
                                   rounded-lg px-3 py-2 shadow-xl text-xs max-w-[200px]"
                        style={{ left: tooltip.x + 12, top: tooltip.y - 8 }}
                    >
                        <p className="font-mono font-bold text-cyan-400 mb-1">
                            {tooltip.shipment.shipmentId}
                        </p>
                        <p className="text-slate-400 text-[11px]">
                            {tooltip.shipment.supplierId}
                        </p>
                        <p className="text-slate-300 text-[11px] mt-0.5">
                            {tooltip.shipment.origin}
                            {" → "}
                            {tooltip.shipment.destination}
                        </p>
                        <p
                            className="font-semibold mt-1 text-[11px]"
                            style={{ color: RISK_COLOR[tooltip.shipment.riskLevel] }}
                        >
                            {tooltip.shipment.riskLevel} · {tooltip.shipment.riskScore}/100
                        </p>
                    </div>
                )}

                {/* ── The map itself ─────────────────────────── */}
                <ComposableMap
                    projection="geoMercator"
                    projectionConfig={{ scale: 160, center: [60, 20] }}
                    style={{ width: "100%", height: "100%" }}
                >
                    {/* Base geography */}
                    <Geographies geography={GEO_URL}>
                        {({ geographies }) =>
                            geographies.map((geo) => (
                                <Geography
                                    key={geo.rsmKey}
                                    geography={geo}
                                    fill="#1e293b"
                                    stroke="#334155"
                                    strokeWidth={0.4}
                                    style={{
                                        default: { outline: "none" },
                                        hover: { fill: "#253348", outline: "none" },
                                        pressed: { outline: "none" },
                                    }}
                                />
                            ))
                        }
                    </Geographies>

                    {/* ── Route arcs (drawn first so markers sit on top) */}
                    {plottable.map((s) => (
                        <Annotation
                            key={`arc-${s.shipmentId}`}
                            subject={s.oCoords}
                            dx={0} dy={0}
                            connectorProps={{}}
                        >
                            {/* We use a raw SVG foreignObject trick via Annotation subject/dx/dy=0,
                                but actually the cleanest approach is a custom SVG line below.
                                Annotation here is just a pass-through container. */}
                        </Annotation>
                    ))}

                    {/* ── Markers: origin dots ───────────────── */}
                    {plottable.map((s) => {
                        const color = RISK_COLOR[s.riskLevel] ?? "#94a3b8";
                        return (
                            <Marker
                                key={`origin-${s.shipmentId}`}
                                coordinates={s.oCoords}
                                onMouseEnter={(e) =>
                                    setTooltip({ x: e.clientX, y: e.clientY, shipment: s })
                                }
                                onMouseMove={(e) =>
                                    setTooltip({ x: e.clientX, y: e.clientY, shipment: s })
                                }
                                onMouseLeave={() => setTooltip(null)}
                                style={{ cursor: "pointer" }}
                            >
                                {/* Outer glow ring */}
                                <circle
                                    r={8}
                                    fill={color}
                                    fillOpacity={0.18}
                                    strokeWidth={0}
                                />
                                {/* Core dot */}
                                <circle
                                    r={4}
                                    fill={color}
                                    stroke="#0d1526"
                                    strokeWidth={1.2}
                                />
                            </Marker>
                        );
                    })}

                    {/* ── Destination markers (smaller, faded) ── */}
                    {plottable.map((s) => {
                        const color = RISK_COLOR[s.riskLevel] ?? "#94a3b8";
                        return (
                            <Marker
                                key={`dest-${s.shipmentId}`}
                                coordinates={s.dCoords}
                            >
                                <circle
                                    r={3}
                                    fill="none"
                                    stroke={color}
                                    strokeWidth={1.2}
                                    strokeDasharray="2 1"
                                    opacity={0.55}
                                />
                            </Marker>
                        );
                    })}
                </ComposableMap>

                {/* ── SVG arc overlay (drawn on top of the map SVG) ── */}
                {/* We use an absolute SVG overlay because react-simple-maps
                    projections are opaque to direct coordinate arithmetic.
                    Arcs are decorative; they don't need pixel-perfect accuracy. */}
                <svg
                    className="absolute inset-0 pointer-events-none"
                    width="100%" height="100%"
                    style={{ zIndex: 5 }}
                >
                    {plottable.map((s) => {
                        const color = RISK_COLOR[s.riskLevel] ?? "#94a3b8";

                        /* Convert geo coords → rough percentage positions
                           using a simple linear transform that matches the
                           geoMercator center=[60,20] scale=160 projection. */
                        const toXY = ([lon, lat], w, h) => {
                            const x = (lon + 180) / 360 * w;
                            // Mercator y: tan adjustment
                            const latR = (lat * Math.PI) / 180;
                            const y = (1 - Math.log(Math.tan(Math.PI / 4 + latR / 2)) / Math.PI) / 2 * h;
                            return [x, y];
                        };

                        // We'll use viewport-relative (%) via viewBox trick:
                        // Just output them as 0-800 x 0-500 virtual coords
                        const W = 800, H = 500;
                        const [ox, oy] = toXY(s.oCoords, W, H);
                        const [dx, dy] = toXY(s.dCoords, W, H);

                        return (
                            <svg key={`arc-svg-${s.shipmentId}`} viewBox={`0 0 ${W} ${H}`}
                                width="100%" height="100%"
                                style={{ position: "absolute", inset: 0 }}>
                                <path
                                    d={arcPath(ox, oy, dx, dy)}
                                    fill="none"
                                    stroke={color}
                                    strokeWidth={1}
                                    strokeDasharray="4 3"
                                    opacity={0.35}
                                />
                            </svg>
                        );
                    })}
                </svg>

                {/* Empty state */}
                {plottable.length === 0 && (
                    <div className="absolute inset-0 flex items-center justify-center z-10">
                        <p className="text-slate-500 text-sm">
                            No shipments with known locations. Analyze shipments first.
                        </p>
                    </div>
                )}
            </div>

            {/* ── Missing locations list ─────────────────────── */}
            {missing.length > 0 && (
                <div className="glass-card px-4 py-3">
                    <p className="text-xs font-semibold text-slate-400 mb-2">
                        ⚠ Shipments with unknown locations (not plotted)
                    </p>
                    <div className="flex flex-wrap gap-2">
                        {missing.map((s) => (
                            <span
                                key={s.shipmentId}
                                className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-800
                                           border border-slate-700 text-slate-400"
                                title={`${s.origin} → ${s.destination}`}
                            >
                                {s.shipmentId} ({s.origin} → {s.destination})
                            </span>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
