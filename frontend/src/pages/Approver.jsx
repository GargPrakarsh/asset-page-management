import { useState, useEffect } from "react";
import axios from "axios";
import API_URL from "../config";
import CreateAssetModal from "../components/CreateAssetModal";
import ApproverList from "../components/ApproverList";
import "./Dashboard.css";
import { useTheme } from "../context/ThemeContext";

export default function Approver() {
    const [user, setUser] = useState(null);
    const { isDark, toggleTheme } = useTheme();   // ← ADD THIS
    const [assets, setAssets] = useState([]);
    const [selectedAsset, setSelectedAsset] = useState(null);
    const [showModal, setShowModal] = useState(false);

    // 🔍 Search & Filter states
    const [searchId, setSearchId] = useState("");
    const [searchText, setSearchText] = useState("");
    const [statusFilter, setStatusFilter] = useState("All");

    // ✅ Pagination states
    const [currentPage, setCurrentPage] = useState(1);
    const recordsPerPage = 5;

    useEffect(() => {
        const storedUser = JSON.parse(localStorage.getItem("user"));
        setUser(storedUser);
        fetchAssets();
    }, []);

    const fetchAssets = async () => {
        try {
            const res = await axios.get(`${API_URL}/asset/list`);
            const filtered = res.data.filter(
                (a) => a.trans_status_id === 1 || a.trans_status_id === 2
            );
            setAssets(filtered);
            setCurrentPage(1);
        } catch (err) {
            console.error(err);
        }
    };

    const filteredAssets = assets.filter((asset) => {
        if (searchId && !(`ASSID${asset.id}`.toLowerCase().includes(searchId.toLowerCase()))) return false;
        if (searchText &&
            !(
                asset.entity_name?.toLowerCase().includes(searchText.toLowerCase()) ||
                asset.asset_location?.toLowerCase().includes(searchText.toLowerCase())
            )
        ) return false;
        if (statusFilter !== "All" && asset.pending_with !== statusFilter) return false;
        return true;
    });

    const totalPages = Math.ceil(filteredAssets.length / recordsPerPage);
    const indexOfLast = currentPage * recordsPerPage;
    const indexOfFirst = indexOfLast - recordsPerPage;
    const currentRecords = filteredAssets.slice(indexOfFirst, indexOfLast);

    const handleView = async (id) => {
        try {
            const res = await axios.get(`${API_URL}/asset/${id}`);
            setSelectedAsset(res.data);
            setShowModal(true);
        } catch (err) {
            console.error(err);
        }
    };

    const handleClose = () => {
        setShowModal(false);
        setSelectedAsset(null);
        fetchAssets();
    };

    const handleLogout = () => {
        localStorage.removeItem("user");
        window.location.href = "/";
    };

    return (
        <div className={`dash-container ${isDark ? "theme-dark" : "theme-light"}`}>

            {/* ===== HEADER ===== */}
            <div className="dash-header">
                <div className="dash-title-row">
                    <div className="dash-icon">✅</div>
                    <div>
                        <h1 className="dash-title">Approval Dashboard</h1>
                        <p className="dash-subtitle">Review and Approve Asset Transactions</p>
                    </div>
                </div>

                <div className="dash-header-right">

                    {/* ===== THEME TOGGLE ===== */}
                    <div className="theme-toggle-wrapper" onClick={toggleTheme} title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}>
                        <span className={`toggle-label ${!isDark ? "active-label" : ""}`}>LIGHT</span>
                        <div className={`toggle-track ${isDark ? "toggle-dark" : "toggle-light"}`}>
                            <div className="toggle-thumb" />
                        </div>
                        <span className={`toggle-label ${isDark ? "active-label" : ""}`}>DARK</span>
                    </div>

                    <div className="dash-user-panel">
                        <div className="dash-avatar">
                            {(user?.username || "A")[0].toUpperCase()}
                        </div>
                        <div className="dash-user-info">
                            <span className="dash-username">{user?.username || "Approver"}</span>
                            <span className="dash-role">{user?.role || "Approver"}</span>
                        </div>
                        <div className="dash-divider" />
                        <span className="dash-date">{new Date().toLocaleDateString("en-GB")}</span>
                        <button className="dash-logout-btn" onClick={handleLogout}>
                            Logout
                        </button>
                    </div>
                </div>
            </div>

            {/* ===== BODY ===== */}
            <div className="dash-body">
                <ApproverList />
            </div>

            {showModal && (
                <CreateAssetModal
                    editData={selectedAsset}
                    onClose={handleClose}
                    approverMode={true}
                />
            )}
        </div>
    );
}