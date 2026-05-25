import { useEffect, useState } from "react";
import axios from "axios";
import API_URL from "../config";
import UserModal from "../components/UserModal";
import "./Requester.css";
import "../components/AssetList.css";
import "./Dashboard.css";
import { useTheme } from "../context/ThemeContext";
import { FaPen } from "react-icons/fa";

export default function Admin() {

    const [users, setUsers] = useState([]);
    const [showModal, setShowModal] = useState(false);
    const [editData, setEditData] = useState(null);
    const [user, setUser] = useState(null);
    const { isDark, toggleTheme } = useTheme();

    const [currentPage, setCurrentPage] = useState(1);
    const recordsPerPage = 5;

    const [searchId, setSearchId] = useState("");
    const [searchUsername, setSearchUsername] = useState("");
    const [roleFilter, setRoleFilter] = useState("");

    useEffect(() => {
        const storedUser = JSON.parse(localStorage.getItem("user"));
        setUser(storedUser);
        fetchUsers();
    }, []);

    const fetchUsers = async () => {
        try {
            const res = await axios.get("${API_URL}/admin/users");
            setUsers(res.data);
        } catch (err) {
            console.error(err);
        }
    };

    const filteredUsers = users.filter((u) => {
        const matchesId = searchId === "" || String(u.user_id).includes(searchId);
        const matchesUsername = searchUsername === "" || u.username.toLowerCase().includes(searchUsername.toLowerCase());
        const matchesRole = roleFilter === "" || u.role.toLowerCase() === roleFilter.toLowerCase();
        return matchesId && matchesUsername && matchesRole;
    });

    const totalPages = Math.ceil(filteredUsers.length / recordsPerPage);
    const indexOfLast = currentPage * recordsPerPage;
    const indexOfFirst = indexOfLast - recordsPerPage;
    const currentRecords = filteredUsers.slice(indexOfFirst, indexOfLast);

    useEffect(() => {
        setCurrentPage(1);
    }, [searchId, searchUsername, roleFilter]);

    const handleLogout = () => {
        localStorage.removeItem("user");
        window.location.href = "/";
    };

    return (
        <div className={`dash-container ${isDark ? "theme-dark" : "theme-light"}`}>

            {/* ===== HEADER ===== */}
            <div className="dash-header">
                <div className="dash-title-row">
                    <div className="dash-icon">🛡️</div>
                    <div>
                        <h1 className="dash-title">User Management</h1>
                        <p className="dash-subtitle">Register and Manage System Users</p>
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
                            <span className="dash-username">{user?.username || "Admin"}</span>
                            <span className="dash-role">{user?.role || "Admin"}</span>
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
                <div className="asset-page-wrapper">
                    <div className="asset-card">

                        {/* HEADER ROW */}
                        <div className="card-header">
                            <h2>User Details</h2>
                            <button
                                className="create-btn"
                                onClick={() => {
                                    setEditData(null);
                                    setShowModal(true);
                                }}
                            >
                                + Create New User
                            </button>
                        </div>

                        {/* FILTER ROW */}
                        <div className="filter-row">
                            <input
                                type="text"
                                placeholder="Search by User ID..."
                                value={searchId}
                                onChange={(e) => setSearchId(e.target.value)}
                            />
                            <input
                                type="text"
                                placeholder="Search by Username..."
                                value={searchUsername}
                                onChange={(e) => setSearchUsername(e.target.value)}
                            />
                            <select
                                value={roleFilter}
                                onChange={(e) => setRoleFilter(e.target.value)}
                            >
                                <option value="">All Roles</option>
                                <option value="admin">Admin</option>
                                <option value="requester">Requester</option>
                                <option value="approver">Approver</option>
                                <option value="taxation">Taxation</option>
                                <option value="fa">FA</option>
                            </select>
                        </div>

                        {/* TABLE */}
                        <table className="asset-table">
                            <thead>
                                <tr>
                                    <th>User ID</th>
                                    <th>Username</th>
                                    <th>Role</th>
                                    <th>RM ID</th>
                                    <th>Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {users.length === 0 ? (
                                    <tr>
                                        <td colSpan="5" style={{ textAlign: "center", padding: "20px" }}>
                                            No users found
                                        </td>
                                    </tr>
                                ) : (
                                    currentRecords.map((userItem) => (
                                        <tr key={userItem.user_id}>
                                            <td>{userItem.user_id}</td>
                                            <td>{userItem.username}</td>
                                            <td>
                                                <span className={`status-badge status-${userItem.role.toLowerCase()}`}>
                                                    {userItem.role}
                                                </span>
                                            </td>
                                            <td>{userItem.rm_id || "-"}</td>
                                            <td className="action-buttons">
                                                <button
                                                    className="view-btn icon-btn"
                                                    title="Edit"
                                                    onClick={() => {
                                                        setEditData(userItem);
                                                        setShowModal(true);
                                                    }}>
                                                    <FaPen />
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
                                    disabled={currentPage === totalPages || totalPages === 0}
                                    onClick={() => setCurrentPage(currentPage + 1)}>
                                    {">"}
                                </button>

                                <button
                                    disabled={currentPage === totalPages || totalPages === 0}
                                    onClick={() => setCurrentPage(totalPages)}>
                                    {">>"}
                                </button>

                            </div>
                        </div>

                    </div>
                </div>
            </div>

            {showModal && (
                <UserModal
                    editData={editData}
                    onClose={() => setShowModal(false)}
                    onSuccess={() => {
                        fetchUsers();
                        setShowModal(false);
                    }}
                />
            )}

        </div>
    );
}