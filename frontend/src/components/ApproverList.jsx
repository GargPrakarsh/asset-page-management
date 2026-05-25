import { useEffect, useState } from "react";
import axios from "axios";
import "./AssetList.css";
import CreateAssetModal from "./CreateAssetModal";
import { FaEye } from "react-icons/fa";
import API_URL from "../config";

export default function AssetList() {

    const [assets, setAssets] = useState([]);
    const [showModal, setShowModal] = useState(false);
    const [selectedAsset, setSelectedAsset] = useState(null);
    const [searchTerm, setSearchTerm] = useState("");
    const [statusFilter, setStatusFilter] = useState("");
    const [requestIdSearch, setRequestIdSearch] = useState("");

    const [currentPage, setCurrentPage] = useState(1);
    const recordsPerPage = 5; // change to 10 if you want

    useEffect(() => {
        fetchAssets();
    }, []);

    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, statusFilter, requestIdSearch]);

    const fetchAssets = async () => {
        try {
            const res = await axios.get(`${API_URL}/asset/list/rm`);

            const filtered = res.data.filter(
                (a) => a.trans_status_id === 1
            );

            setAssets(filtered);
        } catch (err) {
            console.error(err);
        }
    };

    const handleView = async (id) => {
        try {
            const res = await axios.get(`${API_URL}/asset/${id}`);
            setSelectedAsset(res.data);
            setShowModal(true);
        } catch (err) {
            console.error(err);
        }
    };

    const handleCloseModal = () => {
        setShowModal(false);
        setSelectedAsset(null);
        fetchAssets(); // 🔥 Refresh table after update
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

        return matchesSearch && matchesStatus && matchesRequestId;
    });

    // Total pages
    const totalPages = Math.ceil(filteredAssets.length / recordsPerPage);

    // Get current page records
    const indexOfLast = currentPage * recordsPerPage;
    const indexOfFirst = indexOfLast - recordsPerPage;
    const currentRecords = filteredAssets.slice(indexOfFirst, indexOfLast);

    return (
        <div className="asset-page-wrapper">

            <div className="asset-card">

                {/* HEADER ROW */}
                <div className="card-header">
                    <h2>Pending Approvals (RM)</h2>
                </div>

                {/* FILTER ROW */}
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
                        <option value="InProgress RM">InProgress RM</option>
                        <option value="InProgress FATeam">InProgress FATeam</option>
                    </select>

                </div>

                {/* TABLE */}
                <table className="asset-table">
                    <thead>
                        <tr>
                            <th>Request ID</th>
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
                                <td colSpan="5" style={{ textAlign: "center", padding: "20px" }}>
                                    No records found
                                </td>
                            </tr>
                        ) : (
                            currentRecords.map((asset) => (
                                <tr key={asset.id}>
                                    <td>ASSID{asset.id}</td>
                                    <td>{asset.gross_value || "-"}</td>
                                    <td>{asset.wdv || "-"}</td>
                                    <td>{asset.sales_type_name || "-"}</td>
                                    <td>{asset.sales_value || "-"}</td>
                                    <td>{asset.entity_name || "-"}</td>
                                    <td>{asset.asset_location || "-"}</td>
                                    <td>
                                        <span
                                            className={`status-badge ${asset.pending_with?.includes("InProgress")
                                                ? "status-InProgress"
                                                : asset.pending_with?.includes("Saved")
                                                    ? "status-Saved"
                                                    : "status-Approved"
                                                }`}>
                                            {asset.pending_with}
                                        </span>
                                    </td>

                                    <td className="action-buttons">
                                        <button
                                            className="view-btn icon-btn"
                                            title="Review"
                                            onClick={() => handleView(asset.id)}
                                        >
                                            <FaEye />
                                        </button>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>

                {/* PAGINATION */}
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

            {showModal && (
                <CreateAssetModal
                    onClose={handleCloseModal}
                    editData={selectedAsset}
                    approverMode={true}   // 🔥 THIS IS THE FIX
                />
            )}
        </div>
    );

}
