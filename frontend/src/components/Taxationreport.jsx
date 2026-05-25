import { useState, useEffect } from "react";
import axios from "axios";
import API_URL from "../config";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import {
    BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell,
    PieChart, Pie, Legend
} from "recharts";
import { useTheme } from "../context/ThemeContext";

// ─── STATUS COLORS (same for both themes — vivid works on both) ───
const STATUS_COLORS = {
    "Taxation Approved": "#4ade80",
    "Taxation Referred Back": "#f87171",
    "Taxation Validated Request": "#818cf8",
    "InProgress Taxation": "#fbbf24",
    "InProgress FATeam": "#60a5fa",
    "InProgress RM": "#34d399",
    "Requestor Saved": "#94a3b8",
    "RM Referred Back": "#fb923c",
    "RM Rejected": "#f43f5e",
    "Approved": "#22c55e",
    "Validated Request": "#a78bfa",
    "Referred Back": "#f97316",
};

const SALES_COLORS = ["#818cf8", "#60a5fa", "#34d399", "#fbbf24", "#f87171", "#a78bfa"];

// ─── STATUS BADGE ─────────────────────────────────────────────────
function StatusBadge({ status }) {
    const fallbackColors = ["#38bdf8", "#e879f9", "#fb7185", "#a3e635", "#fdba74"];
    const fallback = fallbackColors[
        (status || "").split("").reduce((a, c) => a + c.charCodeAt(0), 0) % fallbackColors.length
    ];
    const color = STATUS_COLORS[status] || fallback;
    return (
        <span style={{
            background: color + "1a",
            color,
            padding: "3px 10px",
            borderRadius: 20,
            fontSize: 11,
            fontWeight: 600,
            whiteSpace: "nowrap",
            fontFamily: '"Segoe UI", sans-serif',
        }}>
            {status || "-"}
        </span>
    );
}

// ─── MAIN COMPONENT ───────────────────────────────────────────────
export default function TaxationReport() {

    const { isDark } = useTheme();

    // ── Theme tokens — recalculated on every render when theme changes
    const C = isDark ? {
        bg:          "rgba(255,255,255,0.03)",
        border:      "rgba(255,255,255,0.07)",
        input:       "rgba(255,255,255,0.05)",
        inputBorder: "rgba(255,255,255,0.1)",
        text:        "#f1f5f9",
        muted:       "rgba(255,255,255,0.4)",
        accent:      "#818cf8",
        green:       "#4ade80",
        red:         "#f87171",
        amber:       "#fbbf24",
        blue:        "#60a5fa",
        tooltipBg:   "#1e1e2e",
        dropdownBg:  "#1e1e2e",
        dropdownBorder: "rgba(255,255,255,0.1)",
        dropdownShadow: "0 8px 24px rgba(0,0,0,0.4)",
        rowAlt:      "rgba(255,255,255,0.01)",
        rowBorder:   "rgba(255,255,255,0.03)",
        tableHeadBg: "rgba(255,255,255,0.02)",
        wrapperBg:   "transparent",
        resetBtnBg:  "rgba(255,255,255,0.05)",
        resetBtnBorder: "rgba(255,255,255,0.1)",
        viewBtnBg:   "linear-gradient(135deg,rgba(37,99,235,0.35),rgba(79,70,229,0.35))",
        viewBtnBorder: "rgba(79,70,229,0.4)",
        viewBtnColor: "#a5b4fc",
        optionBg:    "#1e1e1e",
        colorScheme: "dark",
    } : {
        bg:          "rgba(255,255,255,0.9)",
        border:      "rgba(0,0,0,0.08)",
        input:       "#ffffff",
        inputBorder: "#c8d0e4",
        text:        "#1a1d2e",
        muted:       "rgba(30,30,60,0.45)",
        accent:      "#4f46e5",
        green:       "#16a34a",
        red:         "#dc2626",
        amber:       "#d97706",
        blue:        "#2563eb",
        tooltipBg:   "#ffffff",
        dropdownBg:  "#ffffff",
        dropdownBorder: "rgba(0,0,0,0.1)",
        dropdownShadow: "0 8px 24px rgba(0,0,0,0.12)",
        rowAlt:      "rgba(0,0,0,0.015)",
        rowBorder:   "rgba(0,0,0,0.05)",
        tableHeadBg: "#f0f2f7",
        wrapperBg:   "transparent",
        resetBtnBg:  "rgba(0,0,0,0.04)",
        resetBtnBorder: "rgba(0,0,0,0.1)",
        viewBtnBg:   "linear-gradient(135deg,#2563eb,#4f46e5)",
        viewBtnBorder: "rgba(79,70,229,0.4)",
        viewBtnColor: "#ffffff",
        optionBg:    "#ffffff",
        colorScheme: "light",
    };

    // ── Derived styles (depend on C, so inside component) ─────────
    const card = {
        background: C.bg,
        border: `1px solid ${C.border}`,
        borderRadius: 16,
        padding: "20px 24px",
        transition: "background 0.3s ease, border-color 0.3s ease",
    };

    const inputStyle = {
        background: C.input,
        border: `1px solid ${C.inputBorder}`,
        color: C.text,
        padding: "8px 12px",
        borderRadius: 8,
        fontSize: 13,
        fontFamily: '"Segoe UI", sans-serif',
        outline: "none",
        width: "100%",
        colorScheme: C.colorScheme,
        transition: "background 0.3s ease, border-color 0.3s ease, color 0.3s ease",
    };

    const labelStyle = {
        fontSize: 11,
        color: C.muted,
        marginBottom: 6,
        display: "block",
        textTransform: "uppercase",
        letterSpacing: "0.6px",
        fontFamily: '"Segoe UI", sans-serif',
    };

    // ── KPI Card (inline, uses C from closure) ────────────────────
    function KpiCard({ label, value, sub, color }) {
        return (
            <div style={{
                ...card,
                padding: "20px",
                display: "flex",
                flexDirection: "column",
                gap: 6,
            }}>
                <span style={{ fontSize: 11, color: C.muted, textTransform: "uppercase", letterSpacing: "0.6px", fontFamily: '"Segoe UI", sans-serif' }}>
                    {label}
                </span>
                <span style={{ fontSize: 28, fontWeight: 700, color: color || C.text, fontFamily: '"Segoe UI", sans-serif', lineHeight: 1 }}>
                    {value}
                </span>
                {sub && <span style={{ fontSize: 12, color: C.muted }}>{sub}</span>}
            </div>
        );
    }

    // ── Custom Tooltip (inline, uses C from closure) ──────────────
    function CustomTooltip({ active, payload, label }) {
        if (!active || !payload?.length) return null;
        return (
            <div style={{
                background: C.tooltipBg,
                border: `1px solid ${C.border}`,
                borderRadius: 8,
                padding: "8px 14px",
                fontSize: 13,
                color: C.text,
                fontFamily: '"Segoe UI", sans-serif',
                boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
            }}>
                <div style={{ color: C.muted, marginBottom: 4 }}>{label}</div>
                <div style={{ fontWeight: 600, color: C.accent }}>{payload[0].value} records</div>
            </div>
        );
    }

    // ── State ──────────────────────────────────────────────────────
    const [filters, setFilters] = useState({
        from_date: "", to_date: "", status: "", invoice_no: "", request_no: ""
    });
    const [records, setRecords] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const recordsPerPage = 8;

    useEffect(() => { fetchReport({}); }, []);

    const fetchReport = async (params) => {
        setLoading(true);
        setError("");
        try {
            const res = await axios.get(`${API_URL}/asset/disposal-report`, { params });
            setRecords(res.data);
            setCurrentPage(1);
        } catch {
            setError("Failed to load. Check if the backend is running.");
        } finally {
            setLoading(false);
        }
    };

    const handleChange = (e) => setFilters({ ...filters, [e.target.name]: e.target.value });
    const handleView = () => fetchReport(filters);
    const handleReset = () => {
        const c = { from_date: "", to_date: "", status: "", invoice_no: "", request_no: "" };
        setFilters(c);
        fetchReport({});
    };

    // ── Derived stats ──────────────────────────────────────────────
    const totalRecords = records.length;
    const totalGross = records.reduce((s, r) => s + (parseFloat(r.gross_value) || 0), 0);
    const approved = records.filter(r => r.pending_with === "Taxation Approved").length;
    const referredBack = records.filter(r => r.pending_with === "Taxation Referred Back").length;

    // ── Chart data ─────────────────────────────────────────────────
    const salesMap = {};
    records.forEach(r => {
        const k = r.sales_type_name || "Unknown";
        salesMap[k] = (salesMap[k] || 0) + 1;
    });
    const salesData = Object.entries(salesMap)
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count);

    const statusMap = {};
    records.forEach(r => {
        const k = r.pending_with || "Unknown";
        statusMap[k] = (statusMap[k] || 0) + 1;
    });
    const statusData = Object.entries(statusMap)
        .map(([name, value]) => ({ name, value }));

    // ── Pagination ─────────────────────────────────────────────────
    const totalPages = Math.ceil(records.length / recordsPerPage);
    const pageRecords = records.slice((currentPage - 1) * recordsPerPage, currentPage * recordsPerPage);

    const fmt = (n) => new Intl.NumberFormat("en-IN").format(Math.round(n));

    const downloadCSV = () => {
        const headers = [
            "Request No", "WDV", "Sales Type", "Sales Value", "Gross Value",
            "Entity Name", "Business Area", "Invoice Date", "Invoice No",
            "Type", "Status", "Document Type"
        ];
        const rows = records.map(r => [
            `ASSID${r.id}`,
            r.wdv ?? "-",
            r.sales_type_name || "-",
            r.sales_value || 0,
            r.gross_value || 0,
            r.entity_name || "-",
            r.asset_location || "-",
            r.tax_invoice_date ? new Date(r.tax_invoice_date).toLocaleDateString("en-GB") : "-",
            r.tax_invoice_no || "-",
            r.transaction_type_name || "-",
            r.pending_with || "-",
            r.document_type_name || "-",
        ]);
        const csvContent = [headers, ...rows]
            .map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(","))
            .join("\n");
        const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `disposal-report-${new Date().toISOString().slice(0, 10)}.csv`;
        link.click();
        URL.revokeObjectURL(url);
    };

    const downloadPDF = () => {
        const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });
        doc.setFontSize(16);
        doc.setTextColor(30, 30, 50);
        doc.text("Asset Disposal Report", 40, 40);
        doc.setFontSize(9);
        doc.setTextColor(120, 120, 140);
        doc.text(
            `Generated on ${new Date().toLocaleDateString("en-GB")}   |   ${records.length} record${records.length !== 1 ? "s" : ""}`,
            40, 58
        );
        const activeFilters = Object.entries(filters)
            .filter(([, v]) => v)
            .map(([k, v]) => `${k.replace("_", " ")}: ${v}`)
            .join("   |   ");
        if (activeFilters) {
            doc.setFontSize(8);
            doc.setTextColor(100, 100, 120);
            doc.text(`Filters — ${activeFilters}`, 40, 72);
        }
        autoTable(doc, {
            startY: activeFilters ? 84 : 72,
            head: [[
                "Request No", "WDV", "Sales Type", "Sales Value (Rs.)", "Gross Value (Rs.)",
                "Entity Name", "Business Area", "Invoice Date", "Invoice No",
                "Type", "Status", "Document Type"
            ]],
            body: records.map(r => [
                `ASSID${r.id}`,
                r.wdv ?? "-",
                r.sales_type_name || "-",
                fmt(r.sales_value || 0),
                fmt(r.gross_value || 0),
                r.entity_name || "-",
                r.asset_location || "-",
                r.tax_invoice_date ? new Date(r.tax_invoice_date).toLocaleDateString("en-GB") : "-",
                r.tax_invoice_no || "-",
                r.transaction_type_name || "-",
                r.pending_with || "-",
                r.document_type_name || "-",
            ]),
            styles: {
                fontSize: 8,
                cellPadding: 5,
                textColor: [30, 30, 50],
                lineColor: [220, 220, 235],
                lineWidth: 0.5,
            },
            headStyles: {
                fillColor: [49, 46, 129],
                textColor: [255, 255, 255],
                fontStyle: "bold",
                fontSize: 8,
            },
            alternateRowStyles: {
                fillColor: [245, 245, 252],
            },
            columnStyles: {
                0:  { cellWidth: 58 },
                1:  { cellWidth: 50, halign: "right" },
                2:  { cellWidth: 52 },
                3:  { cellWidth: 62, halign: "right" },
                4:  { cellWidth: 62, halign: "right" },
                5:  { cellWidth: 70 },
                6:  { cellWidth: 70 },
                7:  { cellWidth: 58 },
                8:  { cellWidth: 58 },
                9:  { cellWidth: 55 },
                10: { cellWidth: 85 },
                11: { cellWidth: 48 },
            },
            margin: { left: 40, right: 40 },
        });
        const pageCount = doc.getNumberOfPages();
        for (let i = 1; i <= pageCount; i++) {
            doc.setPage(i);
            doc.setFontSize(7);
            doc.setTextColor(160, 160, 180);
            doc.text(
                `Page ${i} of ${pageCount}`,
                doc.internal.pageSize.getWidth() - 40,
                doc.internal.pageSize.getHeight() - 20,
                { align: "right" }
            );
        }
        doc.save(`disposal-report-${new Date().toISOString().slice(0, 10)}.pdf`);
    };

    const [showDownloadMenu, setShowDownloadMenu] = useState(false);

    return (
        <div style={{
            display: "flex", flexDirection: "column", gap: 20,
            fontFamily: '"Segoe UI", sans-serif', minWidth: 0, width: "100%",
            transition: "color 0.3s ease",
        }}>

            {/* ── FILTER CARD ─────────────────────────────────── */}
            <div style={card}>
                <h2 style={{ margin: "0 0 18px", fontSize: 15, fontWeight: 600, color: C.text, letterSpacing: "0.3px" }}>
                    Asset Disposal Report
                </h2>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 14, alignItems: "flex-end" }}>
                    <div>
                        <label style={labelStyle}>From Date</label>
                        <input type="date" name="from_date" value={filters.from_date} onChange={handleChange} style={inputStyle} />
                    </div>
                    <div>
                        <label style={labelStyle}>To Date</label>
                        <input type="date" name="to_date" value={filters.to_date} onChange={handleChange} style={inputStyle} />
                    </div>
                    <div>
                        <label style={labelStyle}>Report Status</label>
                        <select name="status" value={filters.status} onChange={handleChange} style={inputStyle}>
                            <option value="" style={{ background: C.optionBg }}>( All )</option>
                            <option value="Taxation Approved" style={{ background: C.optionBg }}>Taxation Approved</option>
                            <option value="Taxation Referred Back" style={{ background: C.optionBg }}>Taxation Referred Back</option>
                            <option value="Taxation Validated Request" style={{ background: C.optionBg }}>Taxation Validated</option>
                            <option value="InProgress Taxation" style={{ background: C.optionBg }}>InProgress Taxation</option>
                        </select>
                    </div>
                    <div>
                        <label style={labelStyle}>Invoice Number</label>
                        <input type="text" name="invoice_no" placeholder="e.g. INV123" value={filters.invoice_no} onChange={handleChange} style={inputStyle} />
                    </div>
                    <div>
                        <label style={labelStyle}>Request Number</label>
                        <input type="text" name="request_no" placeholder="e.g. ASSID49" value={filters.request_no} onChange={handleChange} style={inputStyle} />
                    </div>
                    <div style={{ display: "flex", gap: 8 }}>
                        <button onClick={handleView} style={{
                            flex: 1, padding: "9px 0",
                            background: C.viewBtnBg,
                            border: `1px solid ${C.viewBtnBorder}`,
                            color: C.viewBtnColor,
                            borderRadius: 8,
                            fontSize: 13, fontWeight: 600, cursor: "pointer",
                            fontFamily: '"Segoe UI", sans-serif',
                            transition: "all 0.2s ease",
                        }}>
                            View Report
                        </button>
                        <button onClick={handleReset} style={{
                            padding: "9px 14px",
                            background: C.resetBtnBg,
                            border: `1px solid ${C.resetBtnBorder}`,
                            color: C.muted,
                            borderRadius: 8,
                            fontSize: 13, cursor: "pointer",
                            fontFamily: '"Segoe UI", sans-serif',
                            transition: "all 0.2s ease",
                        }}>
                            Reset
                        </button>
                    </div>
                </div>
            </div>

            {/* ── KPI ROW ─────────────────────────────────────── */}
            {!loading && !error && (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 16 }}>
                    <KpiCard label="Total Records"     value={totalRecords}          sub="across all statuses"                                                             color={C.text}  />
                    <KpiCard label="Total Gross Value" value={`₹${fmt(totalGross)}`} sub="combined asset value"                                                            color={C.blue}  />
                    <KpiCard label="Approved"          value={approved}              sub={`${totalRecords ? Math.round(approved / totalRecords * 100) : 0}% approval rate`} color={C.green} />
                    <KpiCard label="Referred Back"     value={referredBack}          sub="needs re-review"                                                                 color={C.red}   />
                </div>
            )}

            {/* ── CHARTS ROW ──────────────────────────────────── */}
            {!loading && !error && records.length > 0 && (
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>

                    {/* Bar chart — Sales Type */}
                    <div style={card}>
                        <h3 style={{ margin: "0 0 16px", fontSize: 13, fontWeight: 600, color: C.text }}>
                            Records by Sales Type
                        </h3>
                        <ResponsiveContainer width="100%" height={220}>
                            <BarChart data={salesData} margin={{ top: 0, right: 10, left: -20, bottom: 0 }}>
                                <XAxis dataKey="name" tick={{ fill: C.muted, fontSize: 12 }} axisLine={false} tickLine={false} />
                                <YAxis tick={{ fill: C.muted, fontSize: 12 }} axisLine={false} tickLine={false} />
                                <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(129,140,248,0.08)" }} />
                                <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                                    {salesData.map((_, i) => (
                                        <Cell key={i} fill={SALES_COLORS[i % SALES_COLORS.length]} />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </div>

                    {/* Pie chart — Status Breakdown */}
                    <div style={card}>
                        <h3 style={{ margin: "0 0 16px", fontSize: 13, fontWeight: 600, color: C.text }}>
                            Status Breakdown
                        </h3>
                        <ResponsiveContainer width="100%" height={220}>
                            <PieChart>
                                <Pie
                                    data={statusData}
                                    dataKey="value"
                                    nameKey="name"
                                    cx="40%"
                                    cy="50%"
                                    outerRadius={80}
                                    innerRadius={45}
                                    paddingAngle={3}
                                >
                                    {statusData.map((entry, i) => (
                                        <Cell key={i} fill={STATUS_COLORS[entry.name] || SALES_COLORS[i % SALES_COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip
                                    contentStyle={{
                                        background: C.tooltipBg,
                                        border: `1px solid ${C.border}`,
                                        borderRadius: 8,
                                        fontSize: 12,
                                        color: C.text,
                                        boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
                                    }}
                                    formatter={(value, name) => [value + " records", name]}
                                />
                                <Legend
                                    layout="vertical"
                                    align="right"
                                    verticalAlign="middle"
                                    iconType="circle"
                                    iconSize={8}
                                    formatter={(value) => (
                                        <span style={{ color: C.muted, fontSize: 11, fontFamily: '"Segoe UI", sans-serif' }}>
                                            {value.replace("Taxation ", "").replace("InProgress ", "IP ")}
                                        </span>
                                    )}
                                />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            )}

            {/* ── TABLE CARD ──────────────────────────────────── */}
            <div style={{ ...card, padding: 0, overflow: "hidden", minWidth: 0 }}>
                <div style={{
                    padding: "14px 24px",
                    borderBottom: `1px solid ${C.border}`,
                    display: "flex", justifyContent: "space-between", alignItems: "center"
                }}>
                    <span style={{ fontSize: 13, fontWeight: 600, color: C.text }}>
                        Disposal Records
                    </span>
                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                        <span style={{ fontSize: 12, color: C.muted }}>
                            {loading ? "Loading…" : `${records.length} record${records.length !== 1 ? "s" : ""}`}
                        </span>
                        <div style={{ position: "relative" }}>
                            <button
                                onClick={() => setShowDownloadMenu(prev => !prev)}
                                disabled={loading || records.length === 0}
                                title="Download Report"
                                style={{
                                    display: "flex", alignItems: "center", gap: 6,
                                    padding: "6px 12px",
                                    background: "rgba(99,102,241,0.15)",
                                    border: "1px solid rgba(99,102,241,0.35)",
                                    borderRadius: 8,
                                    color: isDark ? "#a5b4fc" : "#4f46e5",
                                    fontSize: 12, fontWeight: 600,
                                    cursor: loading || records.length === 0 ? "not-allowed" : "pointer",
                                    opacity: loading || records.length === 0 ? 0.4 : 1,
                                    transition: "all 0.15s",
                                    fontFamily: '"Segoe UI", sans-serif',
                                }}
                                onMouseEnter={e => e.currentTarget.style.background = "rgba(99,102,241,0.28)"}
                                onMouseLeave={e => e.currentTarget.style.background = "rgba(99,102,241,0.15)"}
                            >
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
                                    stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                                    <polyline points="7 10 12 15 17 10" />
                                    <line x1="12" y1="15" x2="12" y2="3" />
                                </svg>
                                Download
                                <svg width="10" height="10" viewBox="0 0 24 24" fill="none"
                                    stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                    <polyline points="6 9 12 15 18 9" />
                                </svg>
                            </button>

                            {showDownloadMenu && (
                                <>
                                    {/* Invisible overlay to close menu on outside click */}
                                    <div
                                        onClick={() => setShowDownloadMenu(false)}
                                        style={{ position: "fixed", inset: 0, zIndex: 10 }}
                                    />
                                    <div style={{
                                        position: "absolute", right: 0, top: "calc(100% + 6px)",
                                        background: C.dropdownBg,
                                        border: `1px solid ${C.dropdownBorder}`,
                                        borderRadius: 10,
                                        overflow: "hidden",
                                        zIndex: 20,
                                        minWidth: 160,
                                        boxShadow: C.dropdownShadow,
                                    }}>
                                        <button
                                            onClick={() => { downloadCSV(); setShowDownloadMenu(false); }}
                                            style={{
                                                width: "100%", display: "flex", alignItems: "center", gap: 10,
                                                padding: "10px 16px",
                                                background: "transparent",
                                                border: "none",
                                                color: isDark ? "#a5b4fc" : "#4f46e5",
                                                fontSize: 13, fontWeight: 500,
                                                cursor: "pointer",
                                                fontFamily: '"Segoe UI", sans-serif',
                                                textAlign: "left",
                                                borderBottom: `1px solid ${C.dropdownBorder}`,
                                            }}
                                            onMouseEnter={e => e.currentTarget.style.background = "rgba(99,102,241,0.15)"}
                                            onMouseLeave={e => e.currentTarget.style.background = "transparent"}
                                        >
                                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
                                                stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                                                <polyline points="14 2 14 8 20 8" />
                                                <line x1="16" y1="13" x2="8" y2="13" />
                                                <line x1="16" y1="17" x2="8" y2="17" />
                                                <polyline points="10 9 9 9 8 9" />
                                            </svg>
                                            Download CSV
                                        </button>
                                        <button
                                            onClick={() => { downloadPDF(); setShowDownloadMenu(false); }}
                                            style={{
                                                width: "100%", display: "flex", alignItems: "center", gap: 10,
                                                padding: "10px 16px",
                                                background: "transparent",
                                                border: "none",
                                                color: isDark ? "#fca5a5" : "#dc2626",
                                                fontSize: 13, fontWeight: 500,
                                                cursor: "pointer",
                                                fontFamily: '"Segoe UI", sans-serif',
                                                textAlign: "left",
                                            }}
                                            onMouseEnter={e => e.currentTarget.style.background = "rgba(239,68,68,0.12)"}
                                            onMouseLeave={e => e.currentTarget.style.background = "transparent"}
                                        >
                                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
                                                stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                                                <polyline points="14 2 14 8 20 8" />
                                                <line x1="12" y1="18" x2="12" y2="12" />
                                                <line x1="9" y1="15" x2="15" y2="15" />
                                            </svg>
                                            Download PDF
                                        </button>
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                </div>

                {loading && (
                    <p style={{ textAlign: "center", padding: 40, color: C.muted, fontSize: 14 }}>Loading…</p>
                )}
                {error && (
                    <p style={{ textAlign: "center", padding: 40, color: C.red, fontSize: 14 }}>{error}</p>
                )}
                {!loading && !error && records.length === 0 && (
                    <p style={{ textAlign: "center", padding: 40, color: C.muted, fontSize: 14 }}>No records found.</p>
                )}

                {!loading && !error && records.length > 0 && (
                    <>
                        <div style={{ overflowX: "auto" }}>
                            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                                <thead>
                                    <tr style={{ borderBottom: `1px solid ${C.border}` }}>
                                        {["Request No", "WDV", "Sales Type", "Sales Value", "Gross Value", "Entity Name", "Business Area", "Invoice Date", "Invoice No", "Type", "Status", "Document Type"].map(h => (
                                            <th key={h} style={{
                                                padding: "11px 16px", textAlign: "left",
                                                color: C.muted, fontWeight: 600,
                                                fontSize: 11, textTransform: "uppercase", letterSpacing: "0.6px",
                                                whiteSpace: "nowrap",
                                                background: C.tableHeadBg,
                                                fontFamily: '"Segoe UI", sans-serif',
                                            }}>{h}</th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {pageRecords.map((r, i) => (
                                        <tr key={r.id}
                                            style={{
                                                borderBottom: `1px solid ${C.rowBorder}`,
                                                background: i % 2 === 0 ? "transparent" : C.rowAlt,
                                                transition: "background 0.15s"
                                            }}
                                            onMouseEnter={e => e.currentTarget.style.background = "rgba(79,70,229,0.07)"}
                                            onMouseLeave={e => e.currentTarget.style.background = i % 2 === 0 ? "transparent" : C.rowAlt}
                                        >
                                            {/* 1. Request No */}
                                            <td style={{ padding: "11px 16px", color: C.accent, fontWeight: 700, whiteSpace: "nowrap" }}>ASSID{r.id}</td>
                                            {/* 2. WDV */}
                                            <td style={{ padding: "11px 16px", color: C.text, whiteSpace: "nowrap", opacity: 0.8 }}>{r.wdv ?? "-"}</td>
                                            {/* 3. Sales Type */}
                                            <td style={{ padding: "11px 16px", color: C.text, whiteSpace: "nowrap", opacity: 0.75 }}>{r.sales_type_name || "-"}</td>
                                            {/* 4. Sales Value */}
                                            <td style={{ padding: "11px 16px", color: C.text, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>{fmt(r.sales_value || 0)}</td>
                                            {/* 5. Gross Value */}
                                            <td style={{ padding: "11px 16px", color: C.text, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>{fmt(r.gross_value || 0)}</td>
                                            {/* 6. Entity Name */}
                                            <td style={{ padding: "11px 16px", color: C.text, minWidth: 120 }}>{r.entity_name || "-"}</td>
                                            {/* 7. Business Area */}
                                            <td style={{ padding: "11px 16px", color: C.text, whiteSpace: "nowrap", opacity: 0.75 }}>{r.asset_location || "-"}</td>
                                            {/* 8. Invoice Date */}
                                            <td style={{ padding: "11px 16px", color: C.text, whiteSpace: "nowrap", opacity: 0.7 }}>
                                                {r.tax_invoice_date ? new Date(r.tax_invoice_date).toLocaleDateString("en-GB") : "-"}
                                            </td>
                                            {/* 9. Invoice No */}
                                            <td style={{ padding: "11px 16px", color: C.text, whiteSpace: "nowrap", opacity: 0.75 }}>{r.tax_invoice_no || "-"}</td>
                                            {/* 10. Type */}
                                            <td style={{ padding: "11px 16px", color: C.text, whiteSpace: "nowrap", opacity: 0.75 }}>{r.transaction_type_name || "-"}</td>
                                            {/* 11. Status */}
                                            <td style={{ padding: "11px 16px", whiteSpace: "nowrap" }}>
                                                <StatusBadge status={r.pending_with} />
                                            </td>
                                            {/* 12. Document Type */}
                                            <td style={{ padding: "11px 16px", color: C.text, whiteSpace: "nowrap", opacity: 0.7 }}>{r.document_type_name || "-"}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {/* Pagination */}
                        {totalPages > 1 && (
                            <div style={{
                                padding: "12px 24px",
                                borderTop: `1px solid ${C.border}`,
                                display: "flex", justifyContent: "center", gap: 6, alignItems: "center"
                            }}>
                                {["«", "‹"].map((s, i) => (
                                    <button key={s} onClick={() => setCurrentPage(i === 0 ? 1 : Math.max(1, currentPage - 1))}
                                        disabled={currentPage === 1}
                                        style={{
                                            padding: "4px 10px", background: "transparent",
                                            border: `1px solid ${C.border}`,
                                            color: currentPage === 1 ? C.muted : C.text,
                                            borderRadius: 6,
                                            cursor: currentPage === 1 ? "not-allowed" : "pointer",
                                            fontSize: 13, opacity: currentPage === 1 ? 0.35 : 1,
                                        }}>
                                        {s}
                                    </button>
                                ))}
                                {[...Array(totalPages)].map((_, idx) => (
                                    <button key={idx} onClick={() => setCurrentPage(idx + 1)}
                                        style={{
                                            padding: "4px 10px",
                                            background: currentPage === idx + 1 ? "rgba(79,70,229,0.3)" : "transparent",
                                            border: `1px solid ${currentPage === idx + 1 ? "rgba(79,70,229,0.5)" : C.border}`,
                                            color: currentPage === idx + 1 ? (isDark ? "#a5b4fc" : "#4f46e5") : C.muted,
                                            borderRadius: 6, cursor: "pointer", fontSize: 13,
                                            fontWeight: currentPage === idx + 1 ? 700 : 400,
                                        }}>
                                        {idx + 1}
                                    </button>
                                ))}
                                {["›", "»"].map((s, i) => (
                                    <button key={s} onClick={() => setCurrentPage(i === 0 ? Math.min(totalPages, currentPage + 1) : totalPages)}
                                        disabled={currentPage === totalPages}
                                        style={{
                                            padding: "4px 10px", background: "transparent",
                                            border: `1px solid ${C.border}`,
                                            color: currentPage === totalPages ? C.muted : C.text,
                                            borderRadius: 6,
                                            cursor: currentPage === totalPages ? "not-allowed" : "pointer",
                                            fontSize: 13, opacity: currentPage === totalPages ? 0.35 : 1,
                                        }}>
                                        {s}
                                    </button>
                                ))}
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    );
}