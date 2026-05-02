@echo off
title K2 Server
cd /d "%~dp0"
echo ════════════════════════════════════
echo   K2 ລະບົບຄຸ້ມຄອງ — Starting Server
echo ════════════════════════════════════
where node >nul 2>&1 || (
  echo [ERROR] Node.js not found. Please install from https://nodejs.org
  pause & exit /b 1
)
if not exist node_modules (
  echo Installing dependencies...
  call npm install
)
echo.
echo Server is running. Open browser and go to:
echo   http://localhost:3000
echo.
echo Press Ctrl+C to stop the server.
echo.
node server.js
pause
