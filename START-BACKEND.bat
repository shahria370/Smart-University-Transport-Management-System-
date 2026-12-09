@echo off
title Smart University Transport - Backend
cd /d "%~dp0backend"
echo.
echo [1/2] Checking Node dependencies...
if not exist node_modules (
  echo Installing backend dependencies...
  call npm install
)
echo.
echo [2/2] Starting Smart University Transport API...
echo Make sure MySQL is running in XAMPP.
call npm start
pause
