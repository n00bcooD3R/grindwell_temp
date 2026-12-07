@echo off
title SCADA Cloudflare Tunnel Launcher
echo ========================================================
echo       STARTING CLOUDFLARE PUBLIC TUNNEL FOR SCADA
echo ========================================================
echo.
echo Make sure your local SCADA app is running (via start.bat).
echo.
cloudflared tunnel --url http://localhost:5173
pause
