import { useState, useEffect } from "react";
import TaxationList from "../components/TaxationList";
import TaxationReport from "../components/TaxationReport";
import "./Dashboard.css";
import { useTheme } from "../context/ThemeContext";

export default function Taxation() {
    const [user, setUser] = useState(null);
    const { isDark, toggleTheme } = useTheme();
    const [activeTab, setActiveTab] = useState("list"); // "list" | "report"

    useEffect(() => {
        const storedUser = JSON.parse(localStorage.getItem("user"));
        setUser(storedUser);
    }, []);

    const handleLogout = () => {
        localStorage.removeItem("user");
        window.location.href = "/";
    };

    return (
        <div className={`dash-container ${isDark ? "theme-dark" : "theme-light"}`}>

            {/* ===== HEADER ===== */}
            <div className="dash-header">
                <div className="dash-title-row">
                    <div className="dash-icon">₹</div>
                    <div>
                        <h1 className="dash-title">Taxation Dashboard</h1>
                        <p className="dash-subtitle">Manage Tax Validation and Compliance</p>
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
                            {(user?.username || "T")[0].toUpperCase()}
                        </div>
                        <div className="dash-user-info">
                            <span className="dash-username">{user?.username || "Taxation"}</span>
                            <span className="dash-role">{user?.role || "Taxation"}</span>
                        </div>
                        <div className="dash-divider" />
                        <span className="dash-date">{new Date().toLocaleDateString("en-GB")}</span>
                        <button className="dash-logout-btn" onClick={handleLogout}>Logout</button>
                    </div>
                </div>
            </div>

            {/* ===== NAVBAR (NEW) ===== */}
            <div className="dash-navbar">
                <button
                    className={`dash-nav-btn ${activeTab === "list" ? "active" : ""}`}
                    onClick={() => setActiveTab("list")}>
                    Taxation List
                </button>

                <button
                    className={`dash-nav-btn ${activeTab === "report" ? "active" : ""}`}
                    onClick={() => setActiveTab("report")}>
                    Full Report
                </button>
            </div>

            {/* ===== BODY ===== */}
            <div className="dash-body">
                {activeTab === "list" && <TaxationList />}
                {activeTab === "report" && <TaxationReport />}
            </div>
        </div>
    );
}