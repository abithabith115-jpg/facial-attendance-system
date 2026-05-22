import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import { useAuth } from "../context/AuthContext";
import API from "../api/axios";

export default function Settings() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ current_password: "", new_password: "", confirm_password: "" });
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [showPasswords, setShowPasswords] = useState(false);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setResult(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.current_password || !form.new_password || !form.confirm_password) {
      setResult({ type: "error", message: "All fields are required." });
      return;
    }
    if (form.new_password !== form.confirm_password) {
      setResult({ type: "error", message: "New passwords do not match." });
      return;
    }
    if (form.new_password.length < 6) {
      setResult({ type: "error", message: "New password must be at least 6 characters." });
      return;
    }
    if (form.new_password === form.current_password) {
      setResult({ type: "error", message: "New password must be different from current password." });
      return;
    }

    setLoading(true);
    try {
      const res = await API.post("/change_password", {
        current_password: form.current_password,
        new_password: form.new_password,
      });
      setResult({ type: "success", message: res.data.message });
      setForm({ current_password: "", new_password: "", confirm_password: "" });
      // Auto-logout after password change
      setTimeout(() => {
        logout();
        navigate("/login");
      }, 2500);
    } catch (err) {
      setResult({ type: "error", message: err.response?.data?.error || "Failed to change password." });
    } finally {
      setLoading(false);
    }
  };

  const passwordStrength = (pw) => {
    if (!pw) return null;
    let score = 0;
    if (pw.length >= 8) score++;
    if (/[A-Z]/.test(pw)) score++;
    if (/[0-9]/.test(pw)) score++;
    if (/[^A-Za-z0-9]/.test(pw)) score++;
    if (score <= 1) return { level: "Weak", color: "var(--accent-orange)", width: "25%" };
    if (score === 2) return { level: "Fair", color: "var(--accent-yellow)", width: "50%" };
    if (score === 3) return { level: "Good", color: "var(--accent-blue)", width: "75%" };
    return { level: "Strong", color: "var(--accent-green)", width: "100%" };
  };

  const strength = passwordStrength(form.new_password);

  return (
    <div className="page">
      <Navbar />
      <main className="main-content">
        <div className="page-header">
          <div>
            <h1 className="page-title">Settings</h1>
            <p className="page-subtitle">Manage your admin account preferences</p>
          </div>
        </div>

        <div className="settings-layout">
          {/* Account Info Card */}
          <div className="card settings-info-card">
            <h2 className="section-title">👤 Account Info</h2>
            <div className="account-info">
              <div className="account-avatar">
                {user?.username?.charAt(0).toUpperCase()}
              </div>
              <div>
                <p className="account-username">{user?.username}</p>
                <p className="account-role">Administrator</p>
              </div>
            </div>
            <div className="info-items">
              <div className="info-item">
                <span className="info-icon">🔑</span>
                <span className="info-label">Role</span>
                <span className="info-value">Admin</span>
              </div>
              <div className="info-item">
                <span className="info-icon">🔐</span>
                <span className="info-label">Auth</span>
                <span className="info-value">JWT (8h session)</span>
              </div>
              <div className="info-item">
                <span className="info-icon">🗄️</span>
                <span className="info-label">Database</span>
                <span className="info-value">SQLite</span>
              </div>
              <div className="info-item">
                <span className="info-icon">🤖</span>
                <span className="info-label">AI Model</span>
                <span className="info-value">face_recognition 1.3.0</span>
              </div>
            </div>
          </div>

          {/* Change Password Card */}
          <div className="card">
            <h2 className="section-title">🔒 Change Password</h2>

            <form onSubmit={handleSubmit} id="form-change-password">
              <div className="form-group">
                <label htmlFor="current-password">Current Password</label>
                <div className="input-wrapper">
                  <span className="input-icon">🔒</span>
                  <input
                    id="current-password"
                    type={showPasswords ? "text" : "password"}
                    name="current_password"
                    value={form.current_password}
                    onChange={handleChange}
                    placeholder="Enter current password"
                    disabled={loading}
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="new-password">New Password</label>
                <div className="input-wrapper">
                  <span className="input-icon">🆕</span>
                  <input
                    id="new-password"
                    type={showPasswords ? "text" : "password"}
                    name="new_password"
                    value={form.new_password}
                    onChange={handleChange}
                    placeholder="Enter new password (min 6 chars)"
                    disabled={loading}
                  />
                </div>
                {/* Password strength indicator */}
                {strength && (
                  <div className="strength-bar-wrapper">
                    <div className="strength-bar" style={{ width: strength.width, background: strength.color }}></div>
                    <span className="strength-label" style={{ color: strength.color }}>{strength.level}</span>
                  </div>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="confirm-password">Confirm New Password</label>
                <div className="input-wrapper">
                  <span className="input-icon">✅</span>
                  <input
                    id="confirm-password"
                    type={showPasswords ? "text" : "password"}
                    name="confirm_password"
                    value={form.confirm_password}
                    onChange={handleChange}
                    placeholder="Re-enter new password"
                    disabled={loading}
                  />
                </div>
                {form.confirm_password && form.new_password !== form.confirm_password && (
                  <p className="field-error">⚠ Passwords do not match</p>
                )}
                {form.confirm_password && form.new_password === form.confirm_password && form.new_password && (
                  <p className="field-success">✓ Passwords match</p>
                )}
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label style={{ display: "flex", alignItems: "center", gap: "8px", cursor: "pointer", textTransform: "none", letterSpacing: 0 }}>
                  <input
                    type="checkbox"
                    checked={showPasswords}
                    onChange={(e) => setShowPasswords(e.target.checked)}
                    id="show-passwords"
                    style={{ width: "auto" }}
                  />
                  Show passwords
                </label>
              </div>

              {result && (
                <div className={`alert ${result.type === "success" ? "alert-success" : "alert-error"}`} style={{ marginTop: "16px" }}>
                  <span>{result.type === "success" ? "✅" : "⚠️"}</span>
                  <div>
                    <p>{result.message}</p>
                    {result.type === "success" && <small>Redirecting to login...</small>}
                  </div>
                </div>
              )}

              <button
                id="btn-change-password"
                type="submit"
                className={`btn-primary btn-full ${loading ? "btn-loading" : ""}`}
                style={{ marginTop: "20px" }}
                disabled={loading}
              >
                {loading ? (
                  <><span className="spinner-sm"></span> Updating Password...</>
                ) : (
                  "Update Password"
                )}
              </button>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}
