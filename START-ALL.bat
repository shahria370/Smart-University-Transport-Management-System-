@echo off
title Smart University Transport Management System
cd /d "%~dp0"
echo Starting Smart University Transport Management System...
echo.
start "SUTMS Backend" /D "%~dp0backend" cmd /k "if not exist node_modules (npm install) && npm start"
timeout /t 2 /nobreak >nul
start "SUTMS Frontend" /D "%~dp0frontend" cmd /k "if not exist node_modules (npm install) && npm run dev"
echo.
echo Backend and frontend terminals have been opened.
echo Frontend: http://localhost:5173
echo Backend:  http://localhost:5000/api/health
echo.
pause
