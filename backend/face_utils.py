"""
face_utils.py — OpenCV + face_recognition utilities.

face_recognition and cv2 are imported lazily so the Flask server starts
even when dlib / face_recognition is not yet installed. Those libraries
are only required when actually registering a student or marking attendance.
"""

import numpy as np
import pickle
import base64
import logging

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Lazy imports — resolved once on first use
# ---------------------------------------------------------------------------
_face_recognition = None
_cv2 = None


def _get_face_recognition():
    global _face_recognition
    if _face_recognition is None:
        try:
            import face_recognition as _fr
            _face_recognition = _fr
        except ImportError:
            raise RuntimeError(
                "face_recognition is not installed. "
                "Run: pip install cmake dlib face_recognition"
            )
    return _face_recognition


def _get_cv2():
    global _cv2
    if _cv2 is None:
        try:
            import cv2 as _c
            _cv2 = _c
        except ImportError:
            raise RuntimeError(
                "opencv-python is not installed. "
                "Run: pip install opencv-python"
            )
    return _cv2


# ---------------------------------------------------------------------------
# Public API
# ---------------------------------------------------------------------------

def generate_encoding(image_path: str) -> bytes | None:
    """
    Load an image from disk, detect a face, and return the serialized
    128-dimensional face encoding as a pickle blob.
    Returns None if no face is detected.
    """
    try:
        fr = _get_face_recognition()
        image = fr.load_image_file(image_path)
        encodings = fr.face_encodings(image)

        if not encodings:
            logger.warning("No face detected in image: %s", image_path)
            return None

        return pickle.dumps(encodings[0])
    except RuntimeError:
        raise  # Re-raise library-missing errors
    except Exception as e:
        logger.error("Error generating encoding: %s", e)
        return None


def decode_encoding(blob: bytes) -> np.ndarray:
    """Deserialize a stored pickle blob back to a numpy array."""
    return pickle.loads(blob)


def decode_base64_image(base64_string: str) -> np.ndarray | None:
    """
    Convert a base64-encoded image string (from webcam) to a numpy RGB array
    suitable for face_recognition.
    """
    try:
        cv2 = _get_cv2()

        # Strip data URI prefix if present
        if "," in base64_string:
            base64_string = base64_string.split(",", 1)[1]

        img_bytes = base64.b64decode(base64_string)
        np_arr = np.frombuffer(img_bytes, np.uint8)
        img_bgr = cv2.imdecode(np_arr, cv2.IMREAD_COLOR)

        if img_bgr is None:
            return None

        # Convert BGR → RGB
        return cv2.cvtColor(img_bgr, cv2.COLOR_BGR2RGB)
    except RuntimeError:
        raise
    except Exception as e:
        logger.error("Error decoding base64 image: %s", e)
        return None


def match_face(frame_encoding: np.ndarray, stored_records: list, tolerance: float = 0.5) -> dict | None:
    """
    Compare a frame encoding against a list of stored student records.
    Returns the best-matched student dict or None.
    """
    if not stored_records:
        return None

    fr = _get_face_recognition()

    known_encodings = []
    for record in stored_records:
        try:
            known_encodings.append(decode_encoding(record["encoding"]))
        except Exception:
            known_encodings.append(None)

    valid_records = [r for r, e in zip(stored_records, known_encodings) if e is not None]
    valid_encodings = [e for e in known_encodings if e is not None]

    if not valid_encodings:
        return None

    distances = fr.face_distance(valid_encodings, frame_encoding)
    best_idx = int(np.argmin(distances))

    if distances[best_idx] <= tolerance:
        matched = valid_records[best_idx]
        return {
            "id": matched["id"],
            "name": matched["name"],
            "distance": float(distances[best_idx]),
        }

    return None


def get_frame_encoding(frame_rgb: np.ndarray) -> np.ndarray | None:
    """
    Detect faces in an RGB frame and return the encoding of the first face.
    Returns None if no face is detected.
    """
    fr = _get_face_recognition()
    encodings = fr.face_encodings(frame_rgb)
    if not encodings:
        return None
    return encodings[0]
