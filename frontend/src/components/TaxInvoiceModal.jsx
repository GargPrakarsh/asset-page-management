import React, { useEffect, useState } from "react";
import axios from "axios";
import API_URL from "../config";
import {
    Document, Page, Text, View, StyleSheet, PDFViewer, Font
} from "@react-pdf/renderer";

// ---- Styles ----
const styles = StyleSheet.create({
    page: {
        padding: 36,
        fontSize: 9,
        fontFamily: "Helvetica",
        color: "#1a1a1a",
    },
    invoiceTitle: {
        fontSize: 16,
        fontFamily: "Helvetica-Bold",
        textAlign: "center",
        marginBottom: 16,
        color: "#1a3a5c",
        letterSpacing: 1,
    },
    sectionRow: {
        flexDirection: "row",
        marginBottom: 8,
    },
    sectionBox: {
        flex: 1,
        border: "1pt solid #b0b8c1",
        borderRadius: 3,
        padding: 8,
        marginRight: 4,
    },
    sectionBoxLast: {
        flex: 1,
        border: "1pt solid #b0b8c1",
        borderRadius: 3,
        padding: 8,
    },
    sectionTitle: {
        fontSize: 8,
        fontFamily: "Helvetica-Bold",
        color: "#1a3a5c",
        marginBottom: 5,
        textTransform: "uppercase",
        borderBottom: "1pt solid #e0e6ed",
        paddingBottom: 3,
    },
    fieldRow: {
        flexDirection: "row",
        marginBottom: 2,
    },
    fieldLabel: {
        fontFamily: "Helvetica-Bold",
        width: 75,
        color: "#555",
    },
    fieldValue: {
        flex: 1,
        color: "#1a1a1a",
    },
    table: {
        border: "1pt solid #b0b8c1",
        borderRadius: 3,
        marginBottom: 8,
    },
    tableHeader: {
        flexDirection: "row",
        backgroundColor: "#1a3a5c",
        padding: "5 4",
    },
    tableHeaderCell: {
        color: "#fff",
        fontFamily: "Helvetica-Bold",
        fontSize: 8,
        textAlign: "center",
    },
    tableRow: {
        flexDirection: "row",
        borderTop: "1pt solid #e0e6ed",
        padding: "4 4",
    },
    tableRowAlt: {
        flexDirection: "row",
        borderTop: "1pt solid #e0e6ed",
        padding: "4 4",
        backgroundColor: "#f4f7fb",
    },
    tableCell: {
        fontSize: 8,
        textAlign: "center",
        color: "#1a1a1a",
    },
    tableTotalRow: {
        flexDirection: "row",
        borderTop: "1.5pt solid #1a3a5c",
        padding: "5 4",
        backgroundColor: "#eaf0f8",
    },
    tableTotalCell: {
        fontSize: 8,
        fontFamily: "Helvetica-Bold",
        textAlign: "center",
        color: "#1a3a5c",
    },
    gstBox: {
        alignSelf: "flex-end",
        width: "40%",
        border: "1pt solid #b0b8c1",
        borderRadius: 3,
        marginTop: 4,
        marginBottom: 8,
    },
    gstRow: {
        flexDirection: "row",
        padding: "4 8",
        borderBottom: "1pt solid #e0e6ed",
    },
    gstTotalRow: {
        flexDirection: "row",
        padding: "5 8",
        backgroundColor: "#eaf0f8",
    },
    commentBox: {
        border: "1pt solid #b0b8c1",
        borderRadius: 3,
        padding: 8,
        marginBottom: 8,
        backgroundColor: "#fffbe6",
    },
    amountWordsBox: {
        border: "1pt solid #b0b8c1",
        borderRadius: 3,
        padding: 8,
        marginBottom: 8,
        backgroundColor: "#f4f7fb",
    },
    signatureBox: {
        border: "1pt solid #b0b8c1",
        borderRadius: 3,
        padding: 16,
        marginBottom: 8,
        alignItems: "flex-end",
    },
    declarationBox: {
        border: "1pt solid #b0b8c1",
        borderRadius: 3,
        padding: 8,
        backgroundColor: "#f9f9f9",
    },
    badge: {
        backgroundColor: "#1a3a5c",
        color: "#fff",
        padding: "2 6",
        borderRadius: 3,
        fontSize: 8,
        alignSelf: "flex-start",
        marginBottom: 6,
    },
});

// ---- Number to Words ----
function numberToWords(num) {
    const ones = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven",
        "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen",
        "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
    const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty",
        "Sixty", "Seventy", "Eighty", "Ninety"];
    if (!num || num === 0) return "Zero Rupees";
    const convert = (n) => {
        if (n < 20) return ones[n];
        if (n < 100) return tens[Math.floor(n / 10)] + (n % 10 ? " " + ones[n % 10] : "");
        if (n < 1000) return ones[Math.floor(n / 100)] + " Hundred" + (n % 100 ? " " + convert(n % 100) : "");
        if (n < 100000) return convert(Math.floor(n / 1000)) + " Thousand" + (n % 1000 ? " " + convert(n % 1000) : "");
        if (n < 10000000) return convert(Math.floor(n / 100000)) + " Lakh" + (n % 100000 ? " " + convert(n % 100000) : "");
        return convert(Math.floor(n / 10000000)) + " Crore" + (n % 10000000 ? " " + convert(n % 10000000) : "");
    };
    return convert(Math.floor(num)) + " Rupees Only";
}

const fmt = (v) => parseFloat(v || 0).toFixed(2);
const fmtDate = (v) => v ? new Date(v).toLocaleDateString("en-GB") : "-";

// ---- PDF Document Component ----
function InvoicePDF({ data }) {
    const isWithTax = data.tax_type !== "Without Tax";
    const items = data.items || [];

    const totalTaxable = items.reduce((s, i) => s + parseFloat(i.taxable_value || 0), 0);
    const totalGst = items.reduce((s, i) => s + parseFloat(i.gst_amount || 0), 0);
    const totalAmt = items.reduce((s, i) => s + parseFloat(i.total_amount || 0), 0);
    const roundedTotal = Math.round(totalAmt);
    const roundOff = (roundedTotal - totalAmt).toFixed(2);

    // Group by gst_rate from items — same logic as getGSTSummary() in CreateAssetModal
    const gstGrouped = (() => {
        const summary = {};
        items.forEach(item => {
            const rate = parseFloat(item.gst_rate);
            const amount = parseFloat(item.gst_amount);
            if (!rate || !amount) return;
            if (!summary[rate]) summary[rate] = 0;
            summary[rate] += amount;
        });
        return Object.entries(summary).map(([rate, amount]) => ({
            rate: parseFloat(rate),
            amount
        }));
    })();

    const totalGstFromSummary = gstGrouped.reduce((s, g) => s + g.amount, 0);

    // Column widths
    const colW = isWithTax
        ? [4, 22, 9, 7, 6, 7, 9, 11, 10, 11]   // with GST col
        : [4, 26, 10, 7, 7, 8, 10, 13, 0, 15];  // without GST col

    const headers = isWithTax
        ? ["#", "Description", "HSN Code", "GST%", "UQC", "Qty", "Rate", "Taxable Val", "GST Amt", "Total Amt"]
        : ["#", "Description", "HSN Code", "GST%", "UQC", "Qty", "Rate", "Taxable Val", "", "Total Amt"];

    return (
        <Document>
            <Page size="A4" style={styles.page} orientation="landscape">

                {/* Title */}
                <Text style={styles.invoiceTitle}>TAX INVOICE</Text>

                {/* Invoice Meta Badge */}
                <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 8 }}>
                    <Text style={styles.badge}>ASSID{data.id}</Text>
                    <Text style={[styles.badge, { backgroundColor: isWithTax ? "#1a5c2e" : "#5c1a1a" }]}>
                        {data.tax_type || "N/A"}
                        {isWithTax && data.gst_type ? `  |  ${data.gst_type}` : ""}
                    </Text>
                </View>

                {/* Row 1: Consignor + Invoice Details */}
                <View style={styles.sectionRow}>
                    <View style={styles.sectionBox}>
                        <Text style={styles.sectionTitle}>Consignor</Text>
                        <Field label="Name" value={data.consigner_name} />
                        <Field label="Address" value={data.consigner_address} />
                        <Field label="Location" value={data.consigner_location} />
                        <Field label="GSTIN" value={data.consigner_gstin} />
                    </View>
                    <View style={styles.sectionBoxLast}>
                        <Text style={styles.sectionTitle}>Invoice Details</Text>
                        <Field label="Invoice No" value={data.tax_invoice_no} />
                        <Field label="Invoice Date" value={fmtDate(data.tax_invoice_date)} />
                        <Field label="Creation Date" value={fmtDate(data.created_at)} />
                        <Field label="Doc Type" value={data.document_type_name} />
                        <Field label="Txn Type" value={data.transaction_type_name} />
                    </View>
                </View>

                {/* Row 2: Consignee + Ship To */}
                <View style={styles.sectionRow}>
                    <View style={styles.sectionBox}>
                        <Text style={styles.sectionTitle}>Consignee</Text>
                        <Field label="Name" value={data.consignee_name} />
                        <Field label="Address" value={data.consignee_address} />
                        <Field label="Location" value={data.consignee_location} />
                        <Field label="GSTIN" value={data.consignee_gstin} />
                        <Field label="Type" value={data.sales_type_name} />
                    </View>
                    <View style={styles.sectionBoxLast}>
                        <Text style={styles.sectionTitle}>Ship To</Text>
                        <Field label="Name" value={data.ship_to_name} />
                        <Field label="Address" value={data.ship_to_address} />
                        <Field label="GSTIN" value={data.ship_to_gstin} />
                    </View>
                </View>

                {/* Items Table */}
                <View style={styles.table}>
                    <View style={styles.tableHeader}>
                        {headers.map((h, i) => h ? (
                            <Text key={i} style={[styles.tableHeaderCell, { width: `${colW[i]}%` }]}>{h}</Text>
                        ) : null)}
                    </View>
                    {items.map((item, idx) => (
                        <View key={idx} style={idx % 2 === 0 ? styles.tableRow : styles.tableRowAlt}>
                            <Text style={[styles.tableCell, { width: `${colW[0]}%` }]}>{idx + 1}</Text>
                            <Text style={[styles.tableCell, { width: `${colW[1]}%`, textAlign: "left" }]}>{item.description}</Text>
                            <Text style={[styles.tableCell, { width: `${colW[2]}%` }]}>{item.hsn_code}</Text>
                            <Text style={[styles.tableCell, { width: `${colW[3]}%` }]}>{item.gst_rate}%</Text>
                            <Text style={[styles.tableCell, { width: `${colW[4]}%` }]}>{item.uqc_code || "-"}</Text>
                            <Text style={[styles.tableCell, { width: `${colW[5]}%` }]}>{fmt(item.quantity)}</Text>
                            <Text style={[styles.tableCell, { width: `${colW[6]}%` }]}>{fmt(item.rate || item.item_rate)}</Text>
                            <Text style={[styles.tableCell, { width: `${colW[7]}%` }]}>{fmt(item.taxable_value)}</Text>
                            {isWithTax && <Text style={[styles.tableCell, { width: `${colW[8]}%` }]}>{fmt(item.gst_amount)}</Text>}
                            <Text style={[styles.tableCell, { width: `${colW[9]}%` }]}>{fmt(item.total_amount)}</Text>
                        </View>
                    ))}
                    <View style={styles.tableTotalRow}>
                        <Text style={[styles.tableTotalCell, {
                            width: `${colW[0] + colW[1] + colW[2] + colW[3] + colW[4] + colW[5] + colW[6]}%`,
                            textAlign: "right"
                        }]}>
                            TOTAL
                        </Text>

                        <Text style={[styles.tableTotalCell, { width: `${colW[7]}%` }]}>
                            {fmt(totalTaxable)}
                        </Text>

                        {isWithTax && (
                            <Text style={[styles.tableTotalCell, { width: `${colW[8]}%` }]}>
                                {fmt(totalGst)}
                            </Text>
                        )}

                        <Text style={[styles.tableTotalCell, { width: `${colW[9]}%` }]}>
                            {fmt(totalAmt)}
                        </Text>
                    </View>

                    {/* Round Off Row */}
                    <View style={styles.tableRow}>
                        <Text style={[styles.tableCell, {
                            width: `${colW[0] + colW[1] + colW[2] + colW[3] + colW[4] + colW[5] + colW[6]}%`,
                            textAlign: "right",
                            color: "#555"
                        }]}>
                            Round Off
                        </Text>
                        <Text style={[styles.tableCell, { width: `${colW[7]}%` }]}></Text>
                        {isWithTax && (
                            <Text style={[styles.tableCell, { width: `${colW[8]}%` }]}></Text>
                        )}
                        <Text style={[styles.tableCell, { width: `${colW[9]}%`, color: "#555" }]}>
                            {roundOff >= 0 ? `+${roundOff}` : roundOff}
                        </Text>
                    </View>

                    {/* Rounded Total Row */}
                    <View style={styles.tableTotalRow}>
                        <Text style={[styles.tableTotalCell, {
                            width: `${colW[0] + colW[1] + colW[2] + colW[3] + colW[4] + colW[5] + colW[6]}%`,
                            textAlign: "right"
                        }]}>
                            Rounded Total
                        </Text>
                        <Text style={[styles.tableTotalCell, { width: `${colW[7]}%` }]}></Text>
                        {isWithTax && (
                            <Text style={[styles.tableTotalCell, { width: `${colW[8]}%` }]}></Text>
                        )}
                        <Text style={[styles.tableTotalCell, { width: `${colW[9]}%` }]}>
                            {fmt(roundedTotal)}
                        </Text>
                    </View>

                </View> {/* ← this now closes <View style={styles.table}> */}


                {/* GST Summary — only with tax */}
                {isWithTax && gstGrouped.length > 0 && (
                    <View style={styles.gstBox}>
                        <View style={[styles.gstRow, { backgroundColor: "#1a3a5c" }]}>
                            <Text style={{ flex: 1, color: "#fff", fontFamily: "Helvetica-Bold", fontSize: 8 }}>Tax Type</Text>
                            <Text style={{ width: 40, color: "#fff", fontFamily: "Helvetica-Bold", fontSize: 8, textAlign: "center" }}>Rate</Text>
                            <Text style={{ width: 55, color: "#fff", fontFamily: "Helvetica-Bold", fontSize: 8, textAlign: "right" }}>Amount</Text>
                        </View>

                        {data.gst_type === "IGST"
                            ? gstGrouped.map((g, idx) => (
                                <View key={idx} style={styles.gstRow}>
                                    <Text style={{ flex: 1, fontSize: 8 }}>IGST</Text>
                                    <Text style={{ width: 40, fontSize: 8, textAlign: "center" }}>{g.rate}%</Text>
                                    <Text style={{ width: 55, fontSize: 8, textAlign: "right" }}>{fmt(g.amount)}</Text>
                                </View>
                            ))
                            : gstGrouped.map((g, idx) => (
                                <React.Fragment key={idx}>
                                    <View style={styles.gstRow}>
                                        <Text style={{ flex: 1, fontSize: 8 }}>CGST</Text>
                                        <Text style={{ width: 40, fontSize: 8, textAlign: "center" }}>{g.rate / 2}%</Text>
                                        <Text style={{ width: 55, fontSize: 8, textAlign: "right" }}>{fmt(g.amount / 2)}</Text>
                                    </View>
                                    <View style={styles.gstRow}>
                                        <Text style={{ flex: 1, fontSize: 8 }}>SGST</Text>
                                        <Text style={{ width: 40, fontSize: 8, textAlign: "center" }}>{g.rate / 2}%</Text>
                                        <Text style={{ width: 55, fontSize: 8, textAlign: "right" }}>{fmt(g.amount / 2)}</Text>
                                    </View>
                                </React.Fragment>
                            ))
                        }

                        <View style={styles.gstTotalRow}>
                            <Text style={{ flex: 1, fontFamily: "Helvetica-Bold", fontSize: 8 }}>Total Tax</Text>
                            <Text style={{ width: 95, fontFamily: "Helvetica-Bold", fontSize: 8, textAlign: "right" }}>{fmt(totalGstFromSummary)}</Text>
                        </View>
                    </View>
                )}

                {/* Comment */}
                {data.comments && (
                    <View style={styles.commentBox}>
                        <Text style={{ fontFamily: "Helvetica-Bold", fontSize: 8, marginBottom: 2 }}>Comment</Text>
                        <Text style={{ fontSize: 8 }}>{data.comments}</Text>
                    </View>
                )}

                {/* Amount in Words */}
                <View style={styles.amountWordsBox}>
                    <Text style={{ fontFamily: "Helvetica-Bold", fontSize: 8, marginBottom: 2 }}>Amount in Words</Text>
                    <Text style={{ fontSize: 8 }}>Rs. {numberToWords(roundedTotal)}</Text>
                </View>

                {/* Signature */}
                <View style={styles.signatureBox}>
                    <Text style={{ fontSize: 8, color: "#555" }}>Authorized Signatory</Text>
                    <Text style={{ fontSize: 18, color: "#ccc", marginTop: 20 }}>_______________________</Text>
                    <Text style={{ fontSize: 8, color: "#555", marginTop: 4 }}>Signature</Text>
                </View>

                {/* Declaration */}
                <View style={styles.declarationBox}>
                    <Text style={{ fontSize: 7.5, color: "#666" }}>
                        Declaration: We declare that this invoice shows the actual price of the goods described and that all particulars are true & correct.
                    </Text>
                </View>

            </Page>
        </Document>
    );
}

// ---- Field helper ----
function Field({ label, value }) {
    return (
        <View style={styles.fieldRow}>
            <Text style={styles.fieldLabel}>{label}:</Text>
            <Text style={styles.fieldValue}>{value || "-"}</Text>
        </View>
    );
}

// ---- Main Modal ----
export default function TaxInvoiceModal({ assetId, onClose }) {
    const [data, setData] = useState(null);
    const [error, setError] = useState(null);

    useEffect(() => {
        axios.get(`${API_URL}/asset/invoice/${assetId}`)
            .then(res => setData(res.data))
            .catch(err => {
                console.error(err);
                setError("Failed to load invoice data.");
            });
    }, [assetId]);

    return (
        <div className="modal-overlay">
            <div className="modal-container" style={{
                maxWidth: 900,
                width: "92vw",
                height: "92vh",
                display: "flex",
                flexDirection: "column",
                overflow: "hidden"
            }}>
                <div className="modal-header">
                    <h2>Tax Invoice — ASSID{assetId}</h2>
                    <button className="close-btn" onClick={onClose}>✕</button>
                </div>

                <div style={{ flex: 1, minHeight: 0, overflow: "hidden", margin: "0 -1px" }}>
                    {error ? (
                        <div style={{ padding: 30, color: "red", textAlign: "center" }}>{error}</div>
                    ) : !data ? (
                        <div style={{ padding: 30, textAlign: "center" }}>Loading invoice...</div>
                    ) : (
                        <PDFViewer width="100%" height="100%" style={{ border: "none", display: "block" }}>
                            <InvoicePDF data={data} />
                        </PDFViewer>
                    )}
                </div>

                <div className="modal-actions" style={{ flexShrink: 0, padding: "10px 16px" }}>
                    <button className="cancel-btn" onClick={onClose}>Close</button>
                </div>
            </div>
        </div>
    );
}