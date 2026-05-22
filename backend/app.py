import os
from flask import Flask
from flask_cors import CORS
from database import init_db
from auth import auth_bp
from students import students_bp
from attendance import attendance_bp

app = Flask(__name__)
CORS(app, origins="*", supports_credentials=True)

# Register blueprints
app.register_blueprint(auth_bp)
app.register_blueprint(students_bp)
app.register_blueprint(attendance_bp)


@app.route("/health", methods=["GET"])
def health():
    return {"status": "ok", "message": "Facial Recognition Attendance System API is running."}, 200


if __name__ == "__main__":
    # Initialize database on startup
    init_db()
    print("[APP] Starting Flask server on http://localhost:5000")
    app.run(debug=True, host="0.0.0.0", port=5000)
