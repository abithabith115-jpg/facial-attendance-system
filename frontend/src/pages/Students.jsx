import React, { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import API from "../api/axios";

const API_BASE = process.env.REACT_APP_API_URL || "http://localhost:5000";

export default function Students() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState(null); // student to confirm delete
  const [deleting, setDeleting] = useState(false);
  const [toast, setToast] = useState(null);
  const [search, setSearch] = useState("");
  const navigate = useNavigate();

  const fetchStudents = useCallback(async () => {
    setLoading(true);
    try {
      const res = await API.get("/get_students");
      setStudents(res.data.students || []);
    } catch (err) {
      showToast("error", "Failed to load students.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStudents();
  }, [fetchStudents]);

  const showToast = (type, message) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3500);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await API.delete(`/delete_student/${deleteTarget.id}`);
      showToast("success", `${deleteTarget.name} removed successfully.`);
      setStudents((prev) => prev.filter((s) => s.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch (err) {
      showToast("error", err.response?.data?.error || "Failed to delete student.");
    } finally {
      setDeleting(false);
    }
  };

  const filtered = students.filter((s) =>
    s.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="page">
      <Navbar />
      <main className="main-content">
        {/* Toast notification */}
        {toast && (
          <div className={`toast toast-${toast.type}`}>
            <span>{toast.type === "success" ? "✅" : "⚠️"}</span>
            {toast.message}
          </div>
        )}

        <div className="page-header">
          <div>
            <h1 className="page-title">Manage Students</h1>
            <p className="page-subtitle">
              {students.length} student{students.length !== 1 ? "s" : ""} registered
            </p>
          </div>
          <button
            id="btn-add-student"
            className="btn-primary"
            onClick={() => navigate("/register")}
          >
            ➕ Register New Student
          </button>
        </div>

        {/* Search */}
        <div className="card" style={{ marginBottom: "24px", padding: "16px 20px" }}>
          <div className="input-wrapper">
            <span className="input-icon">🔍</span>
            <input
              id="search-students"
              type="text"
              placeholder="Search students by name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {/* Student Grid */}
        {loading ? (
          <div className="loading-state">
            <div className="spinner"></div>
            <p>Loading students...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="card">
            <div className="empty-state">
              <span className="empty-icon">👥</span>
              <p>{search ? "No students match your search." : "No students registered yet."}</p>
              {!search && (
                <button
                  className="btn-primary"
                  style={{ marginTop: "16px" }}
                  onClick={() => navigate("/register")}
                >
                  Register First Student
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="students-grid">
            {filtered.map((student) => (
              <div key={student.id} className="student-card">
                <div className="student-card-img-wrapper">
                  <img
                    src={`${API_BASE}/student_image/${student.id}`}
                    alt={student.name}
                    className="student-card-img"
                    onError={(e) => {
                      e.target.style.display = "none";
                      e.target.nextSibling.style.display = "flex";
                    }}
                  />
                  <div className="student-card-fallback" style={{ display: "none" }}>
                    <span>{student.name.charAt(0).toUpperCase()}</span>
                  </div>
                  <div className="student-card-overlay">
                    <button
                      className="btn-delete-student"
                      id={`btn-delete-${student.id}`}
                      onClick={() => setDeleteTarget(student)}
                      title="Remove student"
                    >
                      🗑️
                    </button>
                  </div>
                </div>
                <div className="student-card-info">
                  <p className="student-card-name">{student.name}</p>
                  <p className="student-card-id">ID #{student.id}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Delete Confirmation Modal */}
        {deleteTarget && (
          <div className="modal-overlay" onClick={() => setDeleteTarget(null)}>
            <div className="modal-card" onClick={(e) => e.stopPropagation()}>
              <div className="modal-icon">⚠️</div>
              <h2 className="modal-title">Remove Student</h2>
              <p className="modal-body">
                Are you sure you want to remove <strong>{deleteTarget.name}</strong>?
                This will also delete all their attendance records. This action cannot be undone.
              </p>
              <div className="modal-actions">
                <button
                  className="btn-ghost"
                  onClick={() => setDeleteTarget(null)}
                  disabled={deleting}
                  id="btn-cancel-delete"
                >
                  Cancel
                </button>
                <button
                  className="btn-danger"
                  onClick={handleDelete}
                  disabled={deleting}
                  id="btn-confirm-delete"
                >
                  {deleting ? (
                    <><span className="spinner-sm"></span> Removing...</>
                  ) : (
                    "Yes, Remove"
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
