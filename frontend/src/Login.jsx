import { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import "./Login.css";
import API_URL from "./config";

const ROLE_ROUTES = {
  requester: "/requester",
  approver: "/approver",
  fa: "/fa",
  taxation: "/taxation",
  admin: "/admin",
};

export default function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const navigate = useNavigate();

  const handleLogin = async () => {
    if (!username.trim() || !password.trim()) {
      setError("Please enter both username and password.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const res = await axios.post(`${API_URL}/login`, {
        username,
        password,
      });

      const userData = {
        username,
        role: res.data.role,
        user_id: res.data.user_id,
      };

      localStorage.setItem("user", JSON.stringify(userData));
      localStorage.setItem("role", res.data.role);
      localStorage.setItem("user_id", res.data.user_id);

      const route = ROLE_ROUTES[res.data.role];
      if (route) {
        navigate(route);
      } else {
        setError("Unknown role. Please contact your administrator.");
      }
    } catch (err) {
      const msg =
        err.response?.data?.message || "Invalid credentials. Please try again.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") handleLogin();
  };

  return (
    <div className="login-page">

      {/* ===== HEADER — matches dash-header ===== */}
      <div className="login-header">
        <div className="login-header-left">
          {/* matches dash-icon */}
          <div className="login-brand-icon">
            <svg viewBox="0 0 24 24">
              <rect x="2" y="3" width="20" height="14" rx="2" />
              <path d="M8 21h8M12 17v4" />
            </svg>
          </div>
          <div>
            <h1 className="login-brand-title">Asset Management Portal</h1>
            <p className="login-brand-subtitle">Manage and Create Asset Transactions</p>
          </div>
        </div>
        <span className="login-header-badge">SECURE LOGIN</span>
      </div>

      {/* ===== MAIN ===== */}
      <div className="login-main">
        <div className="login-card">

          <div className="login-card-header">
            <h2>Welcome back</h2>
            <p>Enter your credentials to access your dashboard</p>
          </div>

          {/* Inline error — matches dash danger colors */}
          {error && (
            <div className="login-error">
              <svg viewBox="0 0 24 24">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
              {error}
            </div>
          )}

          {/* Username */}
          <div className="login-field">
            <label htmlFor="username">Username</label>
            <div className="login-input-wrap">
              <input
                id="username"
                type="text"
                placeholder="Enter your username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                onKeyDown={handleKeyDown}
                autoComplete="username"
                disabled={loading}
              />
              <svg viewBox="0 0 24 24">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </svg>
            </div>
          </div>

          {/* Password */}
          <div className="login-field">
            <label htmlFor="password">Password</label>
            <div className="login-input-wrap">
              <input
                id="password"
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={handleKeyDown}
                autoComplete="current-password"
                disabled={loading}
              />
              <svg viewBox="0 0 24 24">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </svg>
            </div>
          </div>

          {/* Submit */}
          <button
            className="login-btn"
            onClick={handleLogin}
            disabled={loading}
          >
            {loading ? (
              <>
                <span className="login-spinner" />
                Signing in…
              </>
            ) : (
              "Login to Portal"
            )}
          </button>

        </div>
      </div>
    </div>
  );
}