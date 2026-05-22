import React, { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const isActive = (path) => location.pathname === path;

  const navLinks = [
    { to: "/dashboard",  icon: "📊", label: "Dashboard" },
    { to: "/students",   icon: "👥", label: "Students" },
    { to: "/register",   icon: "➕", label: "Register" },
    { to: "/attendance", icon: "📋", label: "Attendance" },
  ];

  return (
    <nav className="navbar">
      <div className="navbar-brand">
        <span className="navbar-logo">🎓</span>
        <span className="navbar-title">FRAS</span>
        <span className="navbar-subtitle">Attendance System</span>
      </div>

      <button
        className="navbar-hamburger"
        onClick={() => setMenuOpen(!menuOpen)}
        aria-label="Toggle menu"
        id="btn-hamburger"
      >
        <span></span><span></span><span></span>
      </button>

      <ul className={`navbar-links ${menuOpen ? "open" : ""}`}>
        {navLinks.map(({ to, icon, label }) => (
          <li key={to}>
            <Link
              to={to}
              className={isActive(to) ? "active" : ""}
              onClick={() => setMenuOpen(false)}
            >
              <span className="nav-icon">{icon}</span> {label}
            </Link>
          </li>
        ))}
      </ul>

      <div className="navbar-user">
        <Link
          to="/settings"
          className={`user-avatar ${isActive("/settings") ? "user-avatar-active" : ""}`}
          title="Settings"
          id="btn-goto-settings"
        >
          {user?.username?.charAt(0).toUpperCase()}
        </Link>
        <span className="user-name">{user?.username}</span>
        <button className="btn-logout" onClick={handleLogout} id="btn-logout">
          Logout
        </button>
      </div>
    </nav>
  );
}
