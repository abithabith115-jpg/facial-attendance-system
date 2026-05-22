import React, { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Navbar from "../components/Navbar";
import WebcamCapture from "../components/WebcamCapture";
import API from "../api/axios";

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [stats, setStats] = useState(null);
  const [scanResult, setScanResult] = useState(null);
  const [scanning, setScanning] = useState(false);
  const [showWebcam, setShowWebcam] = useState(false);
  const [statsLoading, setStatsLoading] = useState(true);

  const today = new Date().toISOString().split("T")[0];

  const fetchStats = useCallback(async () => {
    setStatsLoading(true);
    try {
      const res = await API.get("/dashboard_stats");
      setStats(res.data);
    } catch (err) {
      // Fallback if new endpoint not yet restarted
      try {
        const [studentsRes, attendanceRes] = await Promise.all([
          API.get("/get_students"),
          API.get(`/get_attendance?date=${today}`),
        ]);
        const totalStudents = studentsRes.data.total || 0;
        const todayCount = attendanceRes.data.total || 0;
        setStats({
          total_students: totalStudents,
          today_attendance: todayCount,
          attendance_percentage: totalStudents > 0 ? Math.round((todayCount / totalStudents) * 100) : 0,
          total_attendance_records: 0,
          weekly_summary: [],
          recent_activity: attendanceRes.data.attendance?.slice(0, 10) || [],
        });
      } catch (e) {
        console.error("Error fetching stats:", e);
      }
    } finally {
      setStatsLoading(false);
    }
  }, [today]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  const handleCapture = async (base64Image) => {
    setScanning(true);
    setScanResult(null);
    try {
      const res = await API.post("/mark_attendance", { image: base64Image });
      setScanResult(res.data);
      if (res.data.status === "marked") {
        fetchStats();
      }
    } catch (err) {
      setScanResult({ status: "error", message: err.response?.data?.error || "Scan failed." });
    } finally {
      setScanning(false);
    }
  };

  const getResultClass = (status) => {
    switch (status) {
      case "marked": return "result-success";
      case "already_marked": return "result-warning";
      case "no_face": return "result-info";
      default: return "result-error";
    }
  };

  const getResultIcon = (status) => {
    switch (status) {
      case "marked": return "✅";
      case "already_marked": return "ℹ️";
      case "no_face": return "📷";
      default: return "❌";
    }
  };

  // Find max weekly count for bar chart scaling
  const weeklyMax = stats?.weekly_summary
    ? Math.max(...stats.weekly_summary.map((d) => d.count), 1)
    : 1;

  const formatDay = (dateStr) => {
    const d = new Date(dateStr + "T00:00:00");
    return d.toLocaleDateString("en-US", { weekday: "short" });
  };

  return (
    <div className="page">
      <Navbar />
      <main className="main-content">
        <div className="page-header">
          <div>
            <h1 className="page-title">Dashboard</h1>
            <p className="page-subtitle">
              Welcome back, <strong>{user?.username}</strong> —{" "}
              {new Date().toLocaleDateString("en-US", {
                weekday: "long", year: "numeric", month: "long", day: "numeric",
              })}
            </p>
          </div>
          <button
            id="btn-start-scan"
            className="btn-primary"
            onClick={() => { setShowWebcam(!showWebcam); setScanResult(null); }}
          >
            {showWebcam ? "✖ Close Scanner" : "📸 Mark Attendance"}
          </button>
        </div>

        {/* Stats Cards */}
        <div className="stats-grid">
          <div className="stat-card stat-card-blue">
            <div className="stat-icon">👥</div>
            <div className="stat-info">
              <div className="stat-value">{statsLoading ? "—" : stats?.total_students ?? 0}</div>
              <div className="stat-label">Registered Students</div>
            </div>
          </div>
          <div className="stat-card stat-card-green">
            <div className="stat-icon">✅</div>
            <div className="stat-info">
              <div className="stat-value">{statsLoading ? "—" : stats?.today_attendance ?? 0}</div>
              <div className="stat-label">Present Today</div>
            </div>
          </div>
          <div className="stat-card stat-card-purple">
            <div className="stat-icon">📈</div>
            <div className="stat-info">
              <div className="stat-value">
                {statsLoading ? "—" : `${stats?.attendance_percentage ?? 0}%`}
              </div>
              <div className="stat-label">Today's Rate</div>
            </div>
            <div className="progress-bar-wrapper">
              <div className="progress-bar" style={{ width: `${stats?.attendance_percentage ?? 0}%` }}></div>
            </div>
          </div>
          <div className="stat-card stat-card-orange">
            <div className="stat-icon">📊</div>
            <div className="stat-info">
              <div className="stat-value">{statsLoading ? "—" : stats?.total_attendance_records ?? 0}</div>
              <div className="stat-label">Total Records</div>
            </div>
          </div>
        </div>

        {/* Webcam Scanner */}
        {showWebcam && (
          <div className="webcam-section card">
            <h2 className="section-title">🎥 Face Scanner</h2>
            <p className="section-subtitle">Position your face within the frame and click Scan Face</p>
            <WebcamCapture onCapture={handleCapture} disabled={scanning} />
            {scanResult && (
              <div className={`scan-result ${getResultClass(scanResult.status)}`}>
                <span className="result-icon">{getResultIcon(scanResult.status)}</span>
                <div>
                  <p className="result-message">{scanResult.message}</p>
                  {scanResult.student && (
                    <p className="result-student">Student: <strong>{scanResult.student.name}</strong></p>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Weekly Chart + Recent Activity */}
        <div className="dashboard-grid">
          {/* Weekly Attendance Bar Chart */}
          <div className="card">
            <div className="card-header">
              <h2 className="section-title" style={{ marginBottom: 0 }}>📅 Weekly Attendance</h2>
              <button className="btn-ghost" onClick={fetchStats} id="btn-refresh-stats">🔄</button>
            </div>
            {statsLoading ? (
              <div className="loading-state" style={{ padding: "32px" }}>
                <div className="spinner"></div>
              </div>
            ) : (
              <div className="weekly-chart">
                {(stats?.weekly_summary || []).map((day) => (
                  <div key={day.date} className="bar-group">
                    <div className="bar-wrapper">
                      <div
                        className={`bar ${day.date === today ? "bar-today" : ""}`}
                        style={{ height: `${Math.max((day.count / weeklyMax) * 100, day.count > 0 ? 8 : 3)}%` }}
                      >
                        {day.count > 0 && <span className="bar-label">{day.count}</span>}
                      </div>
                    </div>
                    <span className={`bar-day ${day.date === today ? "bar-day-today" : ""}`}>
                      {formatDay(day.date)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Recent Activity */}
          <div className="card">
            <div className="card-header">
              <h2 className="section-title" style={{ marginBottom: 0 }}>⚡ Recent Activity</h2>
            </div>
            {statsLoading ? (
              <div className="loading-state" style={{ padding: "32px" }}>
                <div className="spinner"></div>
              </div>
            ) : !stats?.recent_activity?.length ? (
              <div className="empty-state" style={{ padding: "32px 16px" }}>
                <span className="empty-icon">📭</span>
                <p>No activity yet</p>
              </div>
            ) : (
              <div className="activity-list">
                {stats.recent_activity.map((item, idx) => (
                  <div key={idx} className="activity-item">
                    <div className="activity-avatar">{item.student_name.charAt(0)}</div>
                    <div className="activity-info">
                      <span className="activity-name">{item.student_name}</span>
                      <span className="activity-time">{item.date} · {item.time}</span>
                    </div>
                    <span className="badge badge-present">✓</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="quick-actions">
          <button className="action-card" onClick={() => navigate("/register")} id="btn-goto-register">
            <span className="action-icon">➕</span>
            <span className="action-label">Register Student</span>
            <span className="action-arrow">→</span>
          </button>
          <button className="action-card" onClick={() => navigate("/students")} id="btn-goto-students">
            <span className="action-icon">👥</span>
            <span className="action-label">Manage Students</span>
            <span className="action-arrow">→</span>
          </button>
          <button className="action-card" onClick={() => navigate("/attendance")} id="btn-goto-attendance">
            <span className="action-icon">📋</span>
            <span className="action-label">View Attendance</span>
            <span className="action-arrow">→</span>
          </button>
        </div>
      </main>
    </div>
  );
}
