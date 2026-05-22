@echo off
title FRAS - Facial Recognition Attendance System
color 0A

echo ============================================
echo   FRAS - Facial Recognition Attendance
echo   System Launcher
echo ============================================
echo.

:: Check Python
python --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Python is not installed or not in PATH.
    pause
    exit /b 1
)

:: Check Node
node --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Node.js is not installed or not in PATH.
    pause
    exit /b 1
)

echo [1/2] Starting Flask Backend...
start "FRAS Backend" cmd /k "cd /d "%~dp0backend" && python app.py"

echo Waiting 3 seconds for backend to initialize...
timeout /t 3 /nobreak >nul

echo [2/2] Starting React Frontend...
start "FRAS Frontend" cmd /k "cd /d "%~dp0frontend" && npm start"

echo.
echo ============================================
echo   Both servers are starting!
echo   Backend:  http://localhost:5000
echo   Frontend: http://localhost:3000
echo.
echo   Login: admin / admin123
echo ============================================
echo.
pause
