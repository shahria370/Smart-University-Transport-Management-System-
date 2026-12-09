@echo off
title Smart University Transport - Frontend
cd /d "%~dp0frontend"
echo.
if not exist node_modules (
  echo Installing frontend dependencies...
  call npm install
)
echo Starting Smart University Transport web app...
call npm run dev
pause
