@echo off
rem Double-click this file to keep the local course library running.
rem The window stays open while the server runs; close it to stop.
cd /d "%~dp0.."
powershell -NoProfile -ExecutionPolicy Bypass -File "tools\start-local-server.ps1" -Foreground
echo.
echo Server stopped. Press any key to close this window.
pause >nul
