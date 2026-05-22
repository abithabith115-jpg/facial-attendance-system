import datetime
from flask import Blueprint, request, jsonify
from database import get_connection
from face_utils import decode_base64_image, get_frame_encoding, match_face

attendance_bp = Blueprint("attendance", __name__)


@attendance_bp.route("/mark_attendance", methods=["POST"])
def mark_attendance():
    """
    POST /mark_attendance
    Body JSON: { "image": "<base64 encoded webcam frame>" }
    Returns: { "message": "...", "student": { "id", "name" }, "status": "marked"|"already_marked"|"no_face"|"no_match" }
    """
    data = request.get_json(silent=True)
    if not data or "image" not in data:
        return jsonify({"error": "Base64 image is required in 'image' field"}), 400

    base64_image = data["image"]

    # Decode base64 to numpy RGB array
    try:
        frame_rgb = decode_base64_image(base64_image)
    except RuntimeError as e:
        return jsonify({"status": "error", "message": f"AI module not ready: {e}"}), 503

    if frame_rgb is None:
        return jsonify({"status": "no_face", "message": "Could not decode image."}), 422

    # Extract face encoding from frame
    try:
        frame_encoding = get_frame_encoding(frame_rgb)
    except RuntimeError as e:
        return jsonify({"status": "error", "message": f"AI module not ready: {e}"}), 503
    if frame_encoding is None:
        return jsonify({"status": "no_face", "message": "No face detected in the frame. Please look directly at the camera."}), 200

    # Load all student encodings from DB
    conn = get_connection()
    students = conn.execute("SELECT id, name, encoding FROM students").fetchall()

    if not students:
        conn.close()
        return jsonify({"status": "no_match", "message": "No students registered yet."}), 200

    # Match against stored encodings
    matched = match_face(frame_encoding, students)
    conn.close()

    if matched is None:
        return jsonify({"status": "no_match", "message": "Face not recognized. Student not registered."}), 200

    student_id = matched["id"]
    student_name = matched["name"]
    today = datetime.date.today().isoformat()
    now = datetime.datetime.now().strftime("%H:%M:%S")

    # Check for duplicate attendance today
    conn = get_connection()
    existing = conn.execute(
        "SELECT id FROM attendance WHERE student_id = ? AND date = ?",
        (student_id, today),
    ).fetchone()

    if existing:
        conn.close()
        return jsonify({
            "status": "already_marked",
            "message": f"Attendance already marked for {student_name} today.",
            "student": {"id": student_id, "name": student_name},
        }), 200

    # Insert attendance record
    conn.execute(
        "INSERT INTO attendance (student_id, date, time) VALUES (?, ?, ?)",
        (student_id, today, now),
    )
    conn.commit()
    conn.close()

    return jsonify({
        "status": "marked",
        "message": f"Attendance marked for {student_name} at {now}.",
        "student": {"id": student_id, "name": student_name},
        "date": today,
        "time": now,
    }), 200


@attendance_bp.route("/get_attendance", methods=["GET"])
def get_attendance():
    """
    GET /get_attendance?date=YYYY-MM-DD&student_id=<id>
    Returns attendance records with optional filters.
    """
    date_filter = request.args.get("date")
    student_id_filter = request.args.get("student_id")

    query = """
        SELECT
            a.id,
            s.name   AS student_name,
            a.student_id,
            a.date,
            a.time
        FROM attendance a
        JOIN students s ON a.student_id = s.id
        WHERE 1=1
    """
    params = []

    if date_filter:
        query += " AND a.date = ?"
        params.append(date_filter)
    if student_id_filter:
        query += " AND a.student_id = ?"
        params.append(student_id_filter)

    query += " ORDER BY a.date DESC, a.time DESC"

    conn = get_connection()
    rows = conn.execute(query, params).fetchall()
    conn.close()

    records = [
        {
            "id": r["id"],
            "student_id": r["student_id"],
            "student_name": r["student_name"],
            "date": r["date"],
            "time": r["time"],
        }
        for r in rows
    ]

    return jsonify({"attendance": records, "total": len(records)}), 200
