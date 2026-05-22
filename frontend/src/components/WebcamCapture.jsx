import React, { useRef, useCallback, useState } from "react";
import Webcam from "react-webcam";

const videoConstraints = {
  width: 640,
  height: 480,
  facingMode: "user",
};

export default function WebcamCapture({ onCapture, disabled = false }) {
  const webcamRef = useRef(null);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState(null);

  const capture = useCallback(() => {
    if (!webcamRef.current) return;
    const imageSrc = webcamRef.current.getScreenshot();
    if (imageSrc && onCapture) {
      onCapture(imageSrc);
    }
  }, [onCapture]);

  return (
    <div className="webcam-container">
      {cameraError ? (
        <div className="webcam-error">
          <span className="error-icon">📷</span>
          <p>Camera not available</p>
          <small>{cameraError}</small>
        </div>
      ) : (
        <>
          <div className="webcam-frame">
            <Webcam
              ref={webcamRef}
              audio={false}
              screenshotFormat="image/jpeg"
              screenshotQuality={0.92}
              videoConstraints={videoConstraints}
              onUserMedia={() => setCameraReady(true)}
              onUserMediaError={(err) => setCameraError(err.message || "Camera access denied")}
              className="webcam-video"
            />
            <div className="webcam-overlay">
              <div className="face-guide"></div>
            </div>
          </div>
          <button
            id="btn-capture-face"
            className={`btn-capture ${disabled ? "btn-disabled" : ""}`}
            onClick={capture}
            disabled={disabled || !cameraReady}
          >
            {disabled ? (
              <><span className="spinner-sm"></span> Processing...</>
            ) : (
              <><span>📸</span> Scan Face</>
            )}
          </button>
          {!cameraReady && !cameraError && (
            <p className="webcam-hint">Initializing camera...</p>
          )}
        </>
      )}
    </div>
  );
}
