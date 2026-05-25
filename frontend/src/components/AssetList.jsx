import { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import "./AssetList.css";
import CreateAssetModal from "./CreateAssetModal";
import { FaEye, FaTrash, FaPen } from "react-icons/fa";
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
            const res = await axios.get(`${API_URL}/asset/list`);
            setAssets(res.data);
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

    const handleDelete = async (id) => {
        const confirmDelete = window.confirm(
            "Are you sure you want to cancel this request?"
        );
        if (!confirmDelete) return;
        try {
            await axios.delete(`${API_URL}/asset/delete/${id}`);
            toast.success("Record deleted successfully");
            fetchAssets(); // refresh table
        } catch (err) {
            console.error(err);
            toast.error("Failed to delete record");
        }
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
                    <h2>Requester Details</h2>

                    <button
                        className="create-btn"
                        onClick={() => {
                            setSelectedAsset(null);
                            setShowModal(true);
                        }}
                    >
                        Create Asset
                    </button>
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
                        <option value="Saved">Requester Saved</option>
                        <option value="InProgress">InProgress RM</option>
                    </select>

                </div>

                {/* TABLE */}
                <table className="asset-table">
                    <thead>
                        <tr>
                            <th>Request ID</th>
                            <th>Entity Name</th>
                            <th>Asset Location</th>
                            <th>Pending With</th>
                            <th>View Details</th>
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
                                    <td>{asset.entity_name || "-"}</td>
                                    <td>{asset.asset_location || "-"}</td>
                                    <td>
                                        <span
                                            className={`status-badge ${asset.pending_with?.includes("InProgress")
                                                ? "status-InProgress"
                                                : asset.pending_with?.includes("Saved")
                                                    ? "status-Saved"
                                                    : asset.pending_with?.includes("Referred")
                                                        ? "status-Referred"
                                                        : asset.pending_with?.includes("Rejected")
                                                            ? "status-Rejected"
                                                            : ""
                                                }`}>
                                            {asset.pending_with}
                                        </span>
                                    </td>

                                    <td className="action-buttons">
                                        <button
                                            className="view-btn icon-btn"
                                            title={(asset.trans_status_id === 6 || asset.trans_status_id === 10 || asset.trans_status_id === 11) ? "Edit" : "View"}
                                            onClick={() => handleView(asset.id)}
                                        >
                                            {(asset.trans_status_id === 6 || asset.trans_status_id === 10 || asset.trans_status_id === 11)
                                                ? <FaPen />
                                                : <FaEye />
                                            }
                                        </button>

                                        <button
                                            className="cancel-btn icon-btn"
                                            title="Cancel"
                                            onClick={() => handleDelete(asset.id)}>
                                            <FaTrash />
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
                />
            )}
        </div>
    );

}
