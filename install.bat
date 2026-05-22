@echo off
title FRAS - Install Dependencies
color 0B

echo ============================================
echo   FRAS - Installing Dependencies
echo ============================================
echo.

cd /d "%~dp0backend"

echo [Backend] Installing Python packages...
echo Note: face_recognition requires cmake + dlib (may take a few minutes)
echo.

pip install cmake
if errorlevel 1 goto :pip_error

pip install dlib
if errorlevel 1 (
    echo.
    echo [WARNING] dlib failed. Trying pre-built wheel approach...
    echo Please download the dlib .whl from:
    echo https://github.com/z-mahmud22/Dlib_Windows_Python3.x
    echo Then run: pip install dlib-xx.whl
    echo.
)

pip install -r requirements.txt
if errorlevel 1 goto :pip_error

echo.
echo [Frontend] Installing Node packages...
cd /d "%~dp0frontend"
call npm install
if errorlevel 1 goto :npm_error

echo.
echo ============================================
echo   All dependencies installed successfully!
echo   Run start.bat to launch the application.
echo ============================================
pause
exit /b 0

:pip_error
echo [ERROR] pip install failed. Make sure Python is installed.
pause
exit /b 1

:npm_error
echo [ERROR] npm install failed. Make sure Node.js is installed.
pause
exit /b 1
