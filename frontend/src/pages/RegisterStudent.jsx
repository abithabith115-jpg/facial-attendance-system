import React, { useState, useRef } from "react";
import Navbar from "../components/Navbar";
import API from "../api/axios";

export default function RegisterStudent() {
  const [form, setForm] = useState({ name: "" });
  const [imageFile, setImageFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const fileInputRef = useRef(null);

  const handleNameChange = (e) => {
    setForm({ ...form, name: e.target.value });
    setResult(null);
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setImageFile(file);
    setResult(null);

    const reader = new FileReader();
    reader.onload = () => setPreview(reader.result);
    reader.readAsDataURL(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith("image/")) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onload = () => setPreview(reader.result);
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setResult({ type: "error", message: "Please enter the student's name." });
      return;
    }
    if (!imageFile) {
      setResult({ type: "error", message: "Please upload a student photo." });
      return;
    }

    setLoading(true);
    setResult(null);

    const formData = new FormData();
    formData.append("name", form.name.trim());
    formData.append("image", imageFile);

    try {
      const res = await API.post("/register_student", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setResult({ type: "success", message: res.data.message, studentId: res.data.student_id });
      // Reset form
      setForm({ name: "" });
      setImageFile(null);
      setPreview(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
    } catch (err) {
      const msg = err.response?.data?.error || "Registration failed. Please try again.";
      setResult({ type: "error", message: msg });
    } finally {
      setLoading(false);
    }
  };

  const handleClear = () => {
    setImageFile(null);
    setPreview(null);
    setResult(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <div className="page">
      <Navbar />
      <main className="main-content">
        <div className="page-header">
          <div>
            <h1 className="page-title">Register Student</h1>
            <p className="page-subtitle">Add a new student and generate their face encoding</p>
          </div>
        </div>

        <div className="register-layout">
          {/* Form */}
          <div className="card register-form-card">
            <form onSubmit={handleSubmit} id="form-register-student">
              <div className="form-group">
                <label htmlFor="student-name">Full Name</label>
                <div className="input-wrapper">
                  <span className="input-icon">👤</span>
                  <input
                    id="student-name"
                    type="text"
                    name="name"
                    placeholder="e.g. John Doe"
                    value={form.name}
                    onChange={handleNameChange}
                    disabled={loading}
                    maxLength={100}
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Student Photo</label>
                <div
                  className={`drop-zone ${preview ? "drop-zone-filled" : ""}`}
                  onDrop={handleDrop}
                  onDragOver={(e) => e.preventDefault()}
                  onClick={() => fileInputRef.current?.click()}
                  id="drop-zone-image"
                >
                  {preview ? (
                    <div className="image-preview-wrapper">
                      <img src={preview} alt="Preview" className="image-preview" />
                      <div className="image-preview-overlay">
                        <span>Click to change</span>
                      </div>
                    </div>
                  ) : (
                    <div className="drop-zone-placeholder">
                      <span className="drop-icon">📷</span>
                      <p>Drag & drop or click to upload</p>
                      <small>PNG, JPG or JPEG — max 10MB</small>
                    </div>
                  )}
                  <input
                    ref={fileInputRef}
                    id="input-student-image"
                    type="file"
                    accept="image/png,image/jpeg,image/jpg,image/webp"
                    onChange={handleImageChange}
                    style={{ display: "none" }}
                  />
                </div>
                {preview && (
                  <button type="button" className="btn-ghost btn-sm" onClick={handleClear} id="btn-clear-image">
                    ✖ Remove Image
                  </button>
                )}
              </div>

              {result && (
                <div className={`alert ${result.type === "success" ? "alert-success" : "alert-error"}`}>
                  <span>{result.type === "success" ? "✅" : "⚠️"}</span>
                  <div>
                    <p>{result.message}</p>
                    {result.studentId && <small>Student ID: {result.studentId}</small>}
                  </div>
                </div>
              )}

              <div className="form-actions">
                <button
                  id="btn-register-student"
                  type="submit"
                  className={`btn-primary ${loading ? "btn-loading" : ""}`}
                  disabled={loading}
                >
                  {loading ? (
                    <><span className="spinner-sm"></span> Registering...</>
                  ) : (
                    "Register Student"
                  )}
                </button>
              </div>
            </form>
          </div>

          {/* Instructions */}
          <div className="card instructions-card">
            <h2 className="section-title">📌 Guidelines</h2>
            <ul className="guidelines-list">
              <li>
                <span className="guide-icon">☀️</span>
                <div>
                  <strong>Good lighting</strong>
                  <p>Ensure the face is well-lit and clearly visible</p>
                </div>
              </li>
              <li>
                <span className="guide-icon">👁️</span>
                <div>
                  <strong>Face forward</strong>
                  <p>The student should be looking directly at the camera</p>
                </div>
              </li>
              <li>
                <span className="guide-icon">🚫</span>
                <div>
                  <strong>No obstructions</strong>
                  <p>Remove glasses, masks, or hats if possible</p>
                </div>
              </li>
              <li>
                <span className="guide-icon">📐</span>
                <div>
                  <strong>One face only</strong>
                  <p>Make sure only one person appears in the photo</p>
                </div>
              </li>
              <li>
                <span className="guide-icon">🖼️</span>
                <div>
                  <strong>High resolution</strong>
                  <p>Use a clear, high-quality image for best results</p>
                </div>
              </li>
            </ul>
          </div>
        </div>
      </main>
    </div>
  );
}
