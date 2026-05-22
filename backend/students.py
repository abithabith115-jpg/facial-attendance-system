import os
import uuid
from flask import Blueprint, request, jsonify, send_file
from database import get_connection, UPLOAD_FOLDER
from face_utils import generate_encoding

students_bp = Blueprint("students", __name__)

ALLOWED_EXTENSIONS = {"png", "jpg", "jpeg", "webp"}


def _allowed_file(filename: str) -> bool:
    return "." in filename and filename.rsplit(".", 1)[1].lower() in ALLOWED_EXTENSIONS


@students_bp.route("/register_student", methods=["POST"])
def register_student():
    """
    POST /register_student
    Form-data: name (text), image (file)
    Returns: { "message": "...", "student_id": <id> }
    """
    if "name" not in request.form:
        return jsonify({"error": "Student name is required"}), 400
    if "image" not in request.files:
        return jsonify({"error": "Student image is required"}), 400

    name = request.form["name"].strip()
    image_file = request.files["image"]

    if not name:
        return jsonify({"error": "Student name cannot be empty"}), 400
    if not _allowed_file(image_file.filename):
        return jsonify({"error": "Invalid image format. Use PNG, JPG, or JPEG."}), 400

    # Save image with a unique filename
    ext = image_file.filename.rsplit(".", 1)[1].lower()
    unique_filename = f"{uuid.uuid4().hex}.{ext}"
    save_path = os.path.join(UPLOAD_FOLDER, unique_filename)
    image_file.save(save_path)

    # Generate face encoding
    try:
        encoding_blob = generate_encoding(save_path)
    except RuntimeError as e:
        os.remove(save_path)
        return jsonify({"error": f"AI module not ready: {e}"}), 503

    if encoding_blob is None:
        os.remove(save_path)  # Clean up saved image
        return jsonify({"error": "No face detected in the uploaded image. Please upload a clear face photo."}), 422

    # Save to database
    conn = get_connection()
    try:
        cursor = conn.execute(
            "INSERT INTO students (name, image_path, encoding) VALUES (?, ?, ?)",
            (name, save_path, encoding_blob),
        )
        student_id = cursor.lastrowid
        conn.commit()
    finally:
        conn.close()

    return jsonify({
        "message": f"Student '{name}' registered successfully.",
        "student_id": student_id,
    }), 201


@students_bp.route("/get_students", methods=["GET"])
def get_students():
    """
    GET /get_students
    Returns a list of all registered students (without encoding blob).
    """
    conn = get_connection()
    rows = conn.execute(
        "SELECT id, name, image_path FROM students ORDER BY name"
    ).fetchall()
    conn.close()

    students = [{"id": r["id"], "name": r["name"], "image_path": r["image_path"]} for r in rows]
    return jsonify({"students": students, "total": len(students)}), 200


@students_bp.route("/delete_student/<int:student_id>", methods=["DELETE"])
def delete_student(student_id):
    """
    DELETE /delete_student/<id>
    Removes a student, their attendance records, and uploaded image.
    """
    conn = get_connection()
    student = conn.execute(
        "SELECT id, name, image_path FROM students WHERE id = ?", (student_id,)
    ).fetchone()

    if not student:
        conn.close()
        return jsonify({"error": "Student not found"}), 404

    name = student["name"]
    image_path = student["image_path"]

    # Delete attendance records first (FK constraint)
    conn.execute("DELETE FROM attendance WHERE student_id = ?", (student_id,))
    # Delete student record
    conn.execute("DELETE FROM students WHERE id = ?", (student_id,))
    conn.commit()
    conn.close()

    # Remove image file from disk
    if image_path and os.path.exists(image_path):
        try:
            os.remove(image_path)
        except OSError:
            pass  # Non-critical if file removal fails

    return jsonify({"message": f"Student '{name}' deleted successfully."}), 200


@students_bp.route("/student_image/<int:student_id>", methods=["GET"])
def student_image(student_id):
    """
    GET /student_image/<id>
    Serves the student's uploaded photo.
    """
    conn = get_connection()
    student = conn.execute(
        "SELECT image_path FROM students WHERE id = ?", (student_id,)
    ).fetchone()
    conn.close()

    if not student or not os.path.exists(student["image_path"]):
        return jsonify({"error": "Image not found"}), 404

    return send_file(student["image_path"])
