import { useEffect, useState } from "react";
import axios from "axios";
import "./AssetList.css";
import CreateAssetModal from "./CreateAssetModal";
import TaxInvoiceModal from "./TaxInvoiceModal";
import { FaEye, FaHistory, FaCheckCircle, FaPen, FaFileAlt } from "react-icons/fa";
// FaFileAlt is already imported — ✅ no change needed here

// ✅ Status History Panel component — shown when a referred-back record is clicked
function StatusHistoryPanel({ assetId }) {
    const [history, setHistory] = useState([]);

    useEffect(() => {
        axios.get(`http://localhost:5001/asset/full-history/${assetId}`)
            .then(res => setHistory(res.data))
            .catch(err => console.error(err));
    }, [assetId]);

    if (history.length === 0) return <p>No history found.</p>;

    return (
        <div className="timeline">
            {history.map((h, index) => (
                <div key={index} className="timeline-item">
                    <div className="timeline-content">

                        <div className="history-header">
                            <span className="history-user">{h.changed_by_username}</span>
                            <span className="history-time">
                                {new Date(h.changed_at).toLocaleString()}
                            </span>
                        </div>

                        <div className="history-status">
                            {h.old_status_name || "New"} → {h.new_status_name}
                        </div>

                        {h.comment && (
                            <div className="history-text">{h.comment}</div>
                        )}

                    </div>
                </div>
            ))}
        </div>
    );
}

export default function TaxationAssetList() {

    const [assets, setAssets] = useState([]);
    const [showModal, setShowModal] = useState(false);
    const [selectedAsset, setSelectedAsset] = useState(null);

    const [historyAsset, setHistoryAsset] = useState(null);
    const [showHistory, setShowHistory] = useState(false);

    const [searchTerm, setSearchTerm] = useState("");
    const [requestIdSearch, setRequestIdSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("");

    const [currentPage, setCurrentPage] = useState(1);
    const recordsPerPage = 5;

    const [showInvoice, setShowInvoice] = useState(false);
    const [invoiceAssetId, setInvoiceAssetId] = useState(null);

    useEffect(() => {
        fetchAssets();
    }, []);

    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, requestIdSearch, statusFilter]);

    const fetchAssets = async () => {
        try {
            const res = await axios.get("http://localhost:5001/asset/list/taxation");
            setAssets(res.data);  // ✅ correct
        } catch (err) {
            console.error(err);
        }
    };

    const handleView = async (id) => {
        try {
            const res = await axios.get(`http://localhost:5001/asset/${id}`);
            setSelectedAsset(res.data);
            setShowModal(true);
        } catch (err) {
            console.error(err);
        }
    };

    const handleCloseModal = () => {
        setShowModal(false);
        setSelectedAsset(null);
        fetchAssets();
    };

    const handleViewHistory = (asset) => {
        setHistoryAsset(asset);
        setShowHistory(true);
    };

    const handleCloseHistory = () => {
        setShowHistory(false);
        setHistoryAsset(null);
    };

    const filteredAssets = assets.filter((asset) => {

        const entity = asset.entity_name || "";
        const location = asset.asset_location || "";
        const requestId = `ASSID${asset.id}`;

        const matchesSearch =
            searchTerm === "" ||
            entity.toLowerCase().includes(searchTerm.toLowerCase()) ||
            location.toLowerCase().includes(searchTerm.toLowerCase());

        const matchesRequestId =
            requestIdSearch === "" ||
            requestId.toLowerCase().includes(requestIdSearch.toLowerCase());

        const matchesStatus =
            statusFilter === "" ||
            (asset.pending_with || "").includes(statusFilter);

        return matchesSearch && matchesRequestId && matchesStatus;
    });

    const totalPages = Math.ceil(filteredAssets.length / recordsPerPage);
    const indexOfLast = currentPage * recordsPerPage;
    const indexOfFirst = indexOfLast - recordsPerPage;
    const currentRecords = filteredAssets.slice(indexOfFirst, indexOfLast);

    return (
        <div className="asset-page-wrapper">

            <div className="asset-card">

                <div className="card-header">
                    <h2>Pending Taxation Approvals</h2>
                </div>

                <div className="filter-row">

                    <input
                        type="text"
                        placeholder="Search by Request ID..."
                        value={requestIdSearch}
                        onChange={(e) => setRequestIdSearch(e.target.value)} />

                    <input
                        type="text"
                        placeholder="Search by Entity or Location..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)} />

                    <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}>
                        <option value="">All Status</option>
                        <option value="InProgress">InProgress Taxation</option>
                        <option value="Taxation Validated Request">Taxation Validated Request</option>
                        <option value="Taxation Approved">Taxation Approved</option>
                        <option value="Taxation Referred Back">Taxation Referred Back</option>
                    </select>

                </div>

                <div style={{ overflowX: "auto", width: "100%" }}>
                    <table className="asset-table">
                        <thead>
                            <tr>
                                <th>Request ID</th>
                                <th>Creation Date</th>
                                <th>Invoice No</th>
                                <th>Invoice Date</th>
                                <th>Gross Value</th>
                                <th>WDV</th>
                                <th>Sales Type</th>
                                <th>Sales Value</th>
                                <th>Entity Name</th>
                                <th>Business Area</th>
                                <th>Pending With</th>
                                <th>Action</th>
                            </tr>
                        </thead>

                        <tbody>
                            {filteredAssets.length === 0 ? (
                                <tr>
                                    <td colSpan="12" style={{ textAlign: "center", padding: "20px" }}>
                                        No records found
                                    </td>
                                </tr>
                            ) : (
                                currentRecords.map((asset) => (
                                    <tr key={asset.id}>
                                        <td>ASSID{asset.id}</td>
                                        <td>{asset.created_at ? new Date(asset.created_at).toLocaleDateString() : "-"}</td>
                                        <td>{asset.tax_invoice_no || "-"}</td>
                                        <td>{asset.tax_invoice_date ? new Date(asset.tax_invoice_date).toLocaleDateString() : "-"}</td>
                                        <td>{asset.gross_value || "-"}</td>
                                        <td>{asset.wdv || "-"}</td>
                                        <td>{asset.sales_type_name || "-"}</td>
                                        <td>{asset.sales_value || "-"}</td>
                                        <td>{asset.entity_name || "-"}</td>
                                        <td>{asset.asset_location || "-"}</td>
                                        <td>
                                            <span className={`status-badge ${asset.trans_status_id === 12
                                                ? "status-referred"
                                                : asset.trans_status_id === 13
                                                    ? "status-validated"
                                                    : asset.trans_status_id === 5
                                                        ? "status-approved"
                                                        : "status-InProgress"
                                                }`}>
                                                {asset.pending_with}
                                            </span>
                                        </td>
                                        <td className="action-buttons">
                                            {asset.trans_status_id === 12 ? (
                                                // Taxation Referred Back → History icon
                                                <button
                                                    className="history-btn icon-btn"
                                                    title="Status History"
                                                    onClick={() => handleViewHistory(asset)}>
                                                    <FaHistory />
                                                </button>
                                            ) : asset.trans_status_id === 5 ? (

                                                <>
                                                    <button
                                                        className="view-btn icon-btn"
                                                        title="Review"
                                                        onClick={() => handleView(asset.id)}>
                                                        <FaEye />
                                                    </button>
                                                    <button
                                                        className="validated-btn icon-btn"
                                                        title="Validated">
                                                        <FaCheckCircle />
                                                    </button>
                                                    <button
                                                        className="cancel-btn icon-btn"
                                                        title="Generate Invoice"
                                                        style={{ color: "#e53935" }}
                                                        onClick={() => { setInvoiceAssetId(asset.id); setShowInvoice(true); }}>
                                                        <FaFileAlt />
                                                    </button>
                                                </>
                                            ) : (
                                                // InProgress Taxation (4) + Taxation Validated Request (13) → Pen icon (editable)
                                                <>
                                                    <button
                                                        className="view-btn icon-btn"
                                                        title="Edit"
                                                        onClick={() => handleView(asset.id)}>
                                                        <FaPen />
                                                    </button>

                                                    {asset.trans_status_id === 13 && (
                                                        <button
                                                            className="validated-btn icon-btn"
                                                            title="Validated">
                                                            <FaCheckCircle />
                                                        </button>
                                                    )}
                                                </>
                                            )}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                <div className="pagination-wrapper">
                    <div className="pagination">

                        <button
                            disabled={currentPage === 1}
                            onClick={() => setCurrentPage(1)}>
                            {"<<"}
                        </button>

                        <button
                            disabled={currentPage === 1}
                            onClick={() => setCurrentPage(currentPage - 1)}>
                            {"<"}
                        </button>

                        {[...Array(totalPages)].map((_, index) => {
                            const pageNumber = index + 1;
                            return (
                                <button
                                    key={pageNumber}
                                    className={currentPage === pageNumber ? "active-page" : ""}
                                    onClick={() => setCurrentPage(pageNumber)}>
                                    {pageNumber}
                                </button>
                            );
                        })}

                        <button
                            disabled={currentPage === totalPages}
                            onClick={() => setCurrentPage(currentPage + 1)}>
                            {">"}
                        </button>

                        <button
                            disabled={currentPage === totalPages}
                            onClick={() => setCurrentPage(totalPages)}>
                            {">>"}
                        </button>

                    </div>
                </div>

            </div>

            {/* ✅ Review modal */}
            {showModal && (
                <CreateAssetModal
                    editData={selectedAsset}
                    onClose={handleCloseModal}
                    taxationMode={true}
                />
            )}

            {/* ✅ Status History popup — for referred-back (status 12) records */}
            {showHistory && historyAsset && (
                <div className="modal-overlay">
                    <div className="modal-container history-popup" style={{ maxWidth: "600px" }}>

                        <div className="modal-header">
                            <h2>Status History — ASSID{historyAsset.id}</h2>
                            <button className="close-btn" onClick={handleCloseHistory}>✕</button>
                        </div>

                        <div className="modal-body">
                            <StatusHistoryPanel assetId={historyAsset.id} />
                        </div>

                        <div className="modal-actions">
                            <button className="cancel-btn" onClick={handleCloseHistory}>Close</button>
                        </div>

                    </div>
                </div>
            )}

            {showInvoice && invoiceAssetId && (
                <TaxInvoiceModal
                    assetId={invoiceAssetId}
                    onClose={() => { setShowInvoice(false); setInvoiceAssetId(null); }}
                />
            )}

        </div>
    );
}