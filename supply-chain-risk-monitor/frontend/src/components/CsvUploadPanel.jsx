/**
 * CsvUploadPanel.jsx
 * ─────────────────────────────────────────────────────────────
 * Place this file in: src/components/CsvUploadPanel.jsx
 *
 * Handles:
 *   1. CSV file selection (file input)
 *   2. In-browser parsing (no external library — plain FileReader)
 *   3. Column validation & friendly error messages
 *   4. Row preview (count + first 3 shipment IDs)
 *   5. POST to /analyzeShipments and calling onAnalyze(results) on success
 *
 * Props:
 *   onAnalyze(results: Array) — callback called with the enriched
 *                               shipments returned by the backend
 * ─────────────────────────────────────────────────────────────
 */

import { useState, useRef } from "react";
import axios from "axios";
import { UploadCloud, FileText, XCircle, CheckCircle2, Loader2 } from "lucide-react";

// ── Column definitions ────────────────────────────────────────
const REQUIRED_COLUMNS = [
    "shipmentId",
    "supplierId",
    "origin",
    "destination",
    "etaDays",
    "actualDays",
    "status",
    "value",
    "pastIncidents",
];

const NUMERIC_COLS = new Set(["etaDays", "actualDays", "value"]);

/** "true" / "yes" / "1" → true; anything else → false */
function parseBool(val) {
    return ["true", "yes", "1"].includes(String(val).trim().toLowerCase());
}

/** Parse raw CSV text into an array of shipment objects. Throws on error. */
function parseCsv(text) {
    // Normalise line endings
    const lines = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n").filter(Boolean);

    if (lines.length < 2) throw new Error("CSV must have a header row and at least one data row.");

    // Header row — lowercase for case-insensitive matching
    const rawHeaders = lines[0].split(",").map((h) => h.trim());
    const headers = rawHeaders.map((h) => h.toLowerCase());

    // Build a map: canonical column name → index in the CSV
    const colIndex = {};
    for (const col of REQUIRED_COLUMNS) {
        const idx = headers.indexOf(col.toLowerCase());
        if (idx === -1) colIndex[col] = -1; // will be caught below
        else colIndex[col] = idx;
    }

    // Validate required columns
    const missing = REQUIRED_COLUMNS.filter((c) => colIndex[c] === -1);
    if (missing.length > 0) {
        throw new Error(`Missing required column(s): ${missing.join(", ")}`);
    }

    // Parse data rows
    const rows = [];
    for (let i = 1; i < lines.length; i++) {
        const cells = lines[i].split(",").map((c) => c.trim());
        if (cells.length < rawHeaders.length) continue; // skip short / blank rows

        const obj = {};
        for (const col of REQUIRED_COLUMNS) {
            const raw = cells[colIndex[col]] ?? "";
            if (NUMERIC_COLS.has(col)) {
                obj[col] = Number(raw);
            } else if (col === "pastIncidents") {
                obj[col] = parseBool(raw);
            } else {
                obj[col] = raw;
            }
        }
        rows.push(obj);
    }

    if (rows.length === 0) throw new Error("CSV has no data rows after the header.");
    return rows;
}

// ── Component ─────────────────────────────────────────────────
export default function CsvUploadPanel({ onAnalyze }) {
    const [parsed, setParsed] = useState(null);       // { rows, fileName }
    const [parseError, setParseError] = useState(null);
    const [analyzing, setAnalyzing] = useState(false);
    const [analyzeError, setAnalyzeError] = useState(null);
    const [dragOver, setDragOver] = useState(false);
    const fileRef = useRef(null);

    // ── Reset state when a new file is selected ───────────────
    function reset() {
        setParsed(null);
        setParseError(null);
        setAnalyzeError(null);
    }

    // ── Handle file (from input or drop) ──────────────────────
    function handleFile(file) {
        if (!file) return;
        if (!file.name.toLowerCase().endsWith(".csv")) {
            setParseError("Please upload a .csv file.");
            return;
        }
        reset();

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const rows = parseCsv(e.target.result);
                setParsed({ rows, fileName: file.name });
            } catch (err) {
                setParseError(err.message);
            }
        };
        reader.onerror = () => setParseError("Could not read file.");
        reader.readAsText(file);
    }

    function onInputChange(e) {
        handleFile(e.target.files[0]);
        // Reset input so the same file can be re-selected
        e.target.value = "";
    }

    function onDrop(e) {
        e.preventDefault();
        setDragOver(false);
        handleFile(e.dataTransfer.files[0]);
    }

    // ── Send parsed shipments to backend ──────────────────────
    async function handleAnalyze() {
        if (!parsed) return;
        setAnalyzing(true);
        setAnalyzeError(null);
        try {
            const res = await axios.post("/analyzeShipments", parsed.rows);
            const results = res.data.results || [];
            onAnalyze(results);
        } catch {
            setAnalyzeError("Analysis failed. Please check backend logs or ensure the server is running on port 3001.");
        } finally {
            setAnalyzing(false);
        }
    }

    // ── Render ────────────────────────────────────────────────
    return (
        <div className="glass-card p-5 flex flex-col gap-4 border border-slate-700/50">
            {/* Panel header */}
            <div className="flex items-center gap-2">
                <UploadCloud className="w-4 h-4 text-cyan-400" />
                <span className="text-sm font-semibold text-slate-200">Upload CSV</span>
                <span className="text-xs text-slate-500 ml-1">— analyze your own shipments</span>
            </div>

            {/* Drop zone / file trigger */}
            <div
                onClick={() => fileRef.current?.click()}
                onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={onDrop}
                className={`
                    relative flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed
                    cursor-pointer transition-all py-6 px-4 text-center
                    ${dragOver
                        ? "border-cyan-500/60 bg-cyan-500/10"
                        : "border-slate-700/60 bg-slate-800/30 hover:border-slate-600/60 hover:bg-slate-800/50"
                    }
                `}
            >
                <FileText className="w-8 h-8 text-slate-600" />
                <p className="text-slate-400 text-sm">
                    <span className="text-cyan-400 font-medium">Click to browse</span> or drag &amp; drop a CSV
                </p>
                <p className="text-xs text-slate-600">
                    Required columns: shipmentId, supplierId, origin, destination, etaDays, actualDays, status, value, pastIncidents
                </p>
                <input
                    ref={fileRef}
                    type="file"
                    accept=".csv"
                    onChange={onInputChange}
                    className="hidden"
                    id="csv-file-input"
                />
            </div>

            {/* Parse error */}
            {parseError && (
                <div className="flex items-start gap-2 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
                    <XCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                    <span>
                        {parseError.startsWith("Missing")
                            ? <>Could not parse CSV — <strong>{parseError}</strong>. Please fix the header row and try again.</>
                            : parseError
                        }
                    </span>
                </div>
            )}

            {/* Preview */}
            {parsed && !parseError && (
                <div className="flex flex-col gap-3">
                    <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                        <div className="flex flex-col gap-0.5">
                            <span className="text-emerald-300 text-sm font-medium">
                                {parsed.fileName} — <strong>{parsed.rows.length}</strong> row{parsed.rows.length !== 1 ? "s" : ""} parsed
                            </span>
                            <span className="text-emerald-500/70 text-xs">
                                First IDs: {parsed.rows.slice(0, 3).map((r) => r.shipmentId).join(", ")}
                                {parsed.rows.length > 3 ? ", …" : ""}
                            </span>
                        </div>
                    </div>

                    {/* Analyze error */}
                    {analyzeError && (
                        <div className="flex items-start gap-2 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
                            <XCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                            <span>{analyzeError}</span>
                        </div>
                    )}

                    {/* Analyze button */}
                    <button
                        id="csv-analyze-btn"
                        onClick={handleAnalyze}
                        disabled={analyzing}
                        className="btn-primary w-full justify-center"
                    >
                        {analyzing ? (
                            <><Loader2 className="w-4 h-4 animate-spin" /> Analyzing shipments…</>
                        ) : (
                            <><UploadCloud className="w-4 h-4" /> Analyze Uploaded Shipments</>
                        )}
                    </button>

                    {/* Clear */}
                    <button
                        onClick={reset}
                        className="text-xs text-slate-500 hover:text-slate-300 transition-colors self-center"
                    >
                        ✕ Clear selection
                    </button>
                </div>
            )}
        </div>
    );
}
