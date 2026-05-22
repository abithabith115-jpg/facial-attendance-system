import hashlib
import jwt
import datetime
from flask import Blueprint, request, jsonify
from database import get_connection

auth_bp = Blueprint("auth", __name__)

SECRET_KEY = "fras_secret_key_change_in_production"


def _hash_password(password: str) -> str:
    return hashlib.sha256(password.encode()).hexdigest()


def generate_token(username: str) -> str:
    payload = {
        "sub": username,
        "iat": datetime.datetime.utcnow(),
        "exp": datetime.datetime.utcnow() + datetime.timedelta(hours=8),
    }
    return jwt.encode(payload, SECRET_KEY, algorithm="HS256")


def verify_token(token: str) -> dict | None:
    try:
        return jwt.decode(token, SECRET_KEY, algorithms=["HS256"])
    except jwt.ExpiredSignatureError:
        return None
    except jwt.InvalidTokenError:
        return None


@auth_bp.route("/login", methods=["POST"])
def login():
    """
    POST /login
    Body: { "username": "admin", "password": "admin123" }
    Returns: { "token": "<jwt>", "message": "Login successful" }
    """
    data = request.get_json(silent=True)
    if not data:
        return jsonify({"error": "Request body must be JSON"}), 400

    username = data.get("username", "").strip()
    password = data.get("password", "")

    if not username or not password:
        return jsonify({"error": "Username and password are required"}), 400

    conn = get_connection()
    admin = conn.execute(
        "SELECT * FROM admin WHERE username = ?", (username,)
    ).fetchone()
    conn.close()

    if admin is None:
        return jsonify({"error": "Invalid credentials"}), 401

    hashed = _hash_password(password)
    if hashed != admin["password"]:
        return jsonify({"error": "Invalid credentials"}), 401

    token = generate_token(username)
    return jsonify({"token": token, "message": "Login successful", "username": username}), 200


@auth_bp.route("/change_password", methods=["POST"])
def change_password():
    """
    POST /change_password
    Body: { "current_password": "...", "new_password": "...", "username": "admin" }
    Requires valid JWT in Authorization header.
    """
    # Verify JWT
    auth_header = request.headers.get("Authorization", "")
    token = auth_header.replace("Bearer ", "").strip()
    payload = verify_token(token)
    if not payload:
        return jsonify({"error": "Unauthorized. Please log in again."}), 401

    data = request.get_json(silent=True)
    if not data:
        return jsonify({"error": "Request body must be JSON"}), 400

    current_password = data.get("current_password", "")
    new_password = data.get("new_password", "")
    username = payload.get("sub", "")

    if not current_password or not new_password:
        return jsonify({"error": "Both current and new passwords are required"}), 400

    if len(new_password) < 6:
        return jsonify({"error": "New password must be at least 6 characters"}), 400

    conn = get_connection()
    admin = conn.execute("SELECT * FROM admin WHERE username = ?", (username,)).fetchone()

    if not admin or _hash_password(current_password) != admin["password"]:
        conn.close()
        return jsonify({"error": "Current password is incorrect"}), 401

    new_hashed = _hash_password(new_password)
    conn.execute("UPDATE admin SET password = ? WHERE username = ?", (new_hashed, username))
    conn.commit()
    conn.close()

    return jsonify({"message": "Password changed successfully. Please log in again."}), 200


@auth_bp.route("/dashboard_stats", methods=["GET"])
def dashboard_stats():
    """
    GET /dashboard_stats
    Returns aggregated stats for the dashboard:
    - total_students
    - today_attendance
    - total_attendance_records
    - attendance_percentage (today)
    - recent_activity (last 10 attendance records)
    - weekly_summary (last 7 days count)
    """
    today = datetime.date.today().isoformat()

    conn = get_connection()

    total_students = conn.execute("SELECT COUNT(*) FROM students").fetchone()[0]
    today_count = conn.execute(
        "SELECT COUNT(*) FROM attendance WHERE date = ?", (today,)
    ).fetchone()[0]
    total_records = conn.execute("SELECT COUNT(*) FROM attendance").fetchone()[0]

    # Weekly summary — last 7 days
    weekly = []
    for i in range(6, -1, -1):
        day = (datetime.date.today() - datetime.timedelta(days=i)).isoformat()
        cnt = conn.execute(
            "SELECT COUNT(*) FROM attendance WHERE date = ?", (day,)
        ).fetchone()[0]
        weekly.append({"date": day, "count": cnt})

    # Recent activity (last 10)
    recent = conn.execute("""
        SELECT a.date, a.time, s.name AS student_name
        FROM attendance a
        JOIN students s ON a.student_id = s.id
        ORDER BY a.date DESC, a.time DESC
        LIMIT 10
    """).fetchall()

    conn.close()

    percentage = round((today_count / total_students * 100), 1) if total_students > 0 else 0

    return jsonify({
        "total_students": total_students,
        "today_attendance": today_count,
        "total_attendance_records": total_records,
        "attendance_percentage": percentage,
        "weekly_summary": weekly,
        "recent_activity": [
            {"date": r["date"], "time": r["time"], "student_name": r["student_name"]}
            for r in recent
        ],
    }), 200
