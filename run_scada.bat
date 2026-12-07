@echo off
title SCADA Industrial HMI Launcher
echo ========================================================
echo        STARTING INDUSTRIAL SCADA SYSTEM (LOCALHOST)
echo ========================================================
echo.

:: Get directory where bat file is located
set APP_DIR=%~dp0

echo [1/3] Starting SCADA Backend API Server (FastAPI / Python)...
start "SCADA Backend (Port 8000)" cmd /k "cd /d "%APP_DIR%backend" && python main.py"

echo [2/3] Starting SCADA Frontend HMI Server (Vite / React)...
start "SCADA Frontend (Port 5173)" cmd /k "cd /d "%APP_DIR%frontend" && npm run dev"

echo [3/3] Waiting for services to initialize...
ping 127.0.0.1 -n 4 >nul

echo.
echo Launching Web Browser at http://localhost:5173 ...
start http://localhost:5173

echo.
echo ========================================================
echo SCADA System started successfully!
echo Close the terminal windows when you want to stop the servers.
echo ========================================================
pause
