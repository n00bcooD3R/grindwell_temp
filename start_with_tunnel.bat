@echo off
title SCADA System & Cloudflare Tunnel Launcher
echo ========================================================
echo   STARTING INDUSTRIAL SCADA SYSTEM + CLOUDFLARE TUNNEL
echo ========================================================
echo.

set APP_DIR=%~dp0

echo [1/4] Starting SCADA Backend API Server (FastAPI / Python)...
start "SCADA Backend (Port 8000)" cmd /k "cd /d "%APP_DIR%backend" && python main.py"

echo [2/4] Starting SCADA Frontend HMI Server (Vite / React)...
start "SCADA Frontend (Port 5173)" cmd /k "cd /d "%APP_DIR%frontend" && npm run dev"

echo [3/4] Starting Cloudflare Public Tunnel for Localhost...
start "Cloudflare Public Tunnel" cmd /k "cloudflared tunnel --url http://localhost:5173"

echo [4/4] Waiting for services to initialize...
ping 127.0.0.1 -n 5 >nul

echo.
echo Launching Web Browser at http://localhost:5173 ...
start http://localhost:5173

echo.
echo ========================================================
echo SCADA System & Cloudflare Tunnel started successfully!
echo Check the "Cloudflare Public Tunnel" window for your trycloudflare.com URL.
echo Close the terminal windows when you want to stop the servers.
echo ========================================================
pause
