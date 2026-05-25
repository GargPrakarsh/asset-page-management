import { useState, useEffect } from "react";
import CreateAssetModal from "../components/CreateAssetModal";
import AssetList from "../components/AssetList";
import "./Dashboard.css";
import { useTheme } from "../context/ThemeContext";

export default function Requester() {
    const [open, setOpen] = useState(false);
    const [user, setUser] = useState(null);
    const { isDark, toggleTheme } = useTheme();   // ← ADD THIS LINE

    useEffect(() => {
        const storedUser = JSON.parse(localStorage.getItem("user"));
        setUser(storedUser);
    }, []);

    const handleLogout = () => {
        localStorage.removeItem("user");
        window.location.href = "/";
    };

    return (
        <div className="dash-container">

            {/* ===== HEADER ===== */}
            <div className="dash-header">
                <div className="dash-title-row">
                    <div className="dash-icon">📋</div>
                    <div>
                        <h1 className="dash-title">Asset Management</h1>
                        <p className="dash-subtitle">Manage and Create Asset Transactions</p>
                    </div>
                </div>

                <div className="dash-header-right">

                    {/* ===== THEME TOGGLE BUTTON ===== */}
                    <div className="theme-toggle-wrapper" onClick={toggleTheme} title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}>
                        <span className={`toggle-label ${!isDark ? "active-label" : ""}`}>LIGHT</span>
                        <div className={`toggle-track ${isDark ? "toggle-dark" : "toggle-light"}`}>
                            <div className="toggle-thumb" />
                        </div>
                        <span className={`toggle-label ${isDark ? "active-label" : ""}`}>DARK</span>
                    </div>

                    <div className="dash-user-panel">
                        <div className="dash-avatar">
                            {(user?.username || "R")[0].toUpperCase()}
                        </div>
                        <div className="dash-user-info">
                            <span className="dash-username">{user?.username || "Requester"}</span>
                            <span className="dash-role">{user?.role || "Requester"}</span>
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
                <AssetList />
            </div>

        </div>
    );
}