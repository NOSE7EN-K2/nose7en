@echo off
title K2 Install
cd /d "%~dp0"
echo Installing K2 Backend Dependencies...
npm install
echo.
echo Done! Run start.bat to launch the server.
pause
