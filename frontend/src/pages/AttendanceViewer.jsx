import React, { useState, useEffect, useCallback } from "react";
import Navbar from "../components/Navbar";
import API from "../api/axios";

export default function AttendanceViewer() {
  const [attendance, setAttendance] = useState([]);
  const [students, setStudents] = useState([]);
  const [filters, setFilters] = useState({ date: "", student_id: "" });
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState(0);

  const today = new Date().toISOString().split("T")[0];

  const fetchStudents = async () => {
    try {
      const res = await API.get("/get_students");
      setStudents(res.data.students || []);
    } catch (err) {
      console.error("Error fetching students:", err);
    }
  };

  const fetchAttendance = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filters.date) params.append("date", filters.date);
      if (filters.student_id) params.append("student_id", filters.student_id);

      const res = await API.get(`/get_attendance?${params.toString()}`);
      setAttendance(res.data.attendance || []);
      setTotal(res.data.total || 0);
    } catch (err) {
      console.error("Error fetching attendance:", err);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchStudents();
  }, []);

  useEffect(() => {
    fetchAttendance();
  }, [fetchAttendance]);

  const handleFilterChange = (e) => {
    setFilters({ ...filters, [e.target.name]: e.target.value });
  };

  const handleClearFilters = () => {
    setFilters({ date: "", student_id: "" });
  };

  const handleTodayFilter = () => {
    setFilters({ ...filters, date: today });
  };

  const exportCSV = () => {
    if (attendance.length === 0) return;
    const headers = ["#", "Student Name", "Date", "Time"];
    const rows = attendance.map((rec, idx) => [
      idx + 1,
      rec.student_name,
      rec.date,
      rec.time,
    ]);
    const csvContent = [headers, ...rows].map((r) => r.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `attendance_${filters.date || "all"}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Group attendance by date for visual separation
  const groupedByDate = attendance.reduce((acc, rec) => {
    if (!acc[rec.date]) acc[rec.date] = [];
    acc[rec.date].push(rec);
    return acc;
  }, {});

  return (
    <div className="page">
      <Navbar />
      <main className="main-content">
        <div className="page-header">
          <div>
            <h1 className="page-title">Attendance Records</h1>
            <p className="page-subtitle">View and filter attendance logs by date or student</p>
          </div>
          <button
            id="btn-export-csv"
            className="btn-secondary"
            onClick={exportCSV}
            disabled={attendance.length === 0}
          >
            📥 Export CSV
          </button>
        </div>

        {/* Filters */}
        <div className="card filters-card">
          <div className="filters-row">
            <div className="form-group filter-group">
              <label htmlFor="filter-date">Filter by Date</label>
              <div className="input-wrapper">
                <span className="input-icon">📅</span>
                <input
                  id="filter-date"
                  type="date"
                  name="date"
                  value={filters.date}
                  onChange={handleFilterChange}
                />
              </div>
            </div>

            <div className="form-group filter-group">
              <label htmlFor="filter-student">Filter by Student</label>
              <div className="input-wrapper">
                <span className="input-icon">👤</span>
                <select
                  id="filter-student"
                  name="student_id"
                  value={filters.student_id}
                  onChange={handleFilterChange}
                >
                  <option value="">All Students</option>
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="filter-actions">
              <button className="btn-primary btn-sm" onClick={handleTodayFilter} id="btn-filter-today">
                Today
              </button>
              <button className="btn-ghost btn-sm" onClick={handleClearFilters} id="btn-clear-filters">
                Clear
              </button>
              <button className="btn-ghost btn-sm" onClick={fetchAttendance} id="btn-refresh-records">
                🔄 Refresh
              </button>
            </div>
          </div>

          <div className="filter-summary">
            Showing <strong>{total}</strong> record{total !== 1 ? "s" : ""}
            {filters.date && <> for <strong>{filters.date}</strong></>}
            {filters.student_id && students.find(s => s.id.toString() === filters.student_id) && (
              <> — <strong>{students.find(s => s.id.toString() === filters.student_id)?.name}</strong></>
            )}
          </div>
        </div>

        {/* Table */}
        <div className="card">
          {loading ? (
            <div className="loading-state">
              <div className="spinner"></div>
              <p>Loading records...</p>
            </div>
          ) : attendance.length === 0 ? (
            <div className="empty-state">
              <span className="empty-icon">📭</span>
              <p>No attendance records found.</p>
              <small>Try adjusting your filters or marking attendance from the Dashboard.</small>
            </div>
          ) : filters.date ? (
            // Single date — simple table
            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Student Name</th>
                    <th>Date</th>
                    <th>Time</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {attendance.map((rec, idx) => (
                    <tr key={rec.id}>
                      <td>{idx + 1}</td>
                      <td>
                        <div className="student-cell">
                          <span className="student-avatar-sm">{rec.student_name.charAt(0)}</span>
                          {rec.student_name}
                        </div>
                      </td>
                      <td>{rec.date}</td>
                      <td>{rec.time}</td>
                      <td><span className="badge badge-present">Present</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            // All dates — grouped view
            Object.entries(groupedByDate).map(([date, records]) => (
              <div key={date} className="date-group">
                <div className="date-group-header">
                  <span className="date-tag">📅 {date}</span>
                  <span className="date-count">{records.length} present</span>
                </div>
                <div className="table-wrapper">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>Student Name</th>
                        <th>Time</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {records.map((rec, idx) => (
                        <tr key={rec.id}>
                          <td>{idx + 1}</td>
                          <td>
                            <div className="student-cell">
                              <span className="student-avatar-sm">{rec.student_name.charAt(0)}</span>
                              {rec.student_name}
                            </div>
                          </td>
                          <td>{rec.time}</td>
                          <td><span className="badge badge-present">Present</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Students sidebar */}
        <div className="card students-summary-card">
          <h2 className="section-title">👥 Registered Students ({students.length})</h2>
          {students.length === 0 ? (
            <p className="muted-text">No students registered yet.</p>
          ) : (
            <div className="students-chips">
              {students.map((s) => (
                <span key={s.id} className="student-chip">
                  <span className="chip-avatar">{s.name.charAt(0)}</span>
                  {s.name}
                </span>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
