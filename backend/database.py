import sqlite3
import os
import hashlib

DB_PATH = os.path.join(os.path.dirname(__file__), "attendance.db")
UPLOAD_FOLDER = os.path.join(os.path.dirname(__file__), "uploads")


def get_connection():
    """Return a new SQLite connection with row_factory."""
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    """Create all tables and seed the default admin account."""
    os.makedirs(UPLOAD_FOLDER, exist_ok=True)

    conn = get_connection()
    cursor = conn.cursor()

    # Students table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS students (
            id          INTEGER PRIMARY KEY AUTOINCREMENT,
            name        TEXT    NOT NULL,
            image_path  TEXT    NOT NULL,
            encoding    BLOB    NOT NULL
        )
    """)

    # Attendance table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS attendance (
            id          INTEGER PRIMARY KEY AUTOINCREMENT,
            student_id  INTEGER NOT NULL,
            date        TEXT    NOT NULL,
            time        TEXT    NOT NULL,
            FOREIGN KEY (student_id) REFERENCES students(id)
        )
    """)

    # Admin table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS admin (
            id       INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            password TEXT        NOT NULL
        )
    """)

    # Seed default admin: admin / admin123
    default_pw = hashlib.sha256("admin123".encode()).hexdigest()
    cursor.execute("""
        INSERT OR IGNORE INTO admin (username, password)
        VALUES (?, ?)
    """, ("admin", default_pw))

    conn.commit()
    conn.close()
    print("[DB] Database initialized successfully.")
