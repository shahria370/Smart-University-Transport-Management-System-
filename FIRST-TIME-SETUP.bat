@echo off
title Smart University Transport - First Time Setup
cd /d "%~dp0"
echo ================================================
echo Smart University Transport Management System
echo First-time setup
 echo ================================================
echo.
echo IMPORTANT: Start MySQL in XAMPP before continuing.
pause

echo [1/3] Installing backend dependencies...
cd /d "%~dp0backend"
call npm install
if errorlevel 1 goto fail

echo.
echo [2/3] Creating/resetting database and demo data...
call npm run db:setup
if errorlevel 1 goto fail

echo.
echo [3/3] Installing frontend dependencies...
cd /d "%~dp0frontend"
call npm install
if errorlevel 1 goto fail

echo.
echo SETUP COMPLETE!
echo Database: smart_university_transport
echo Demo password: Password@123
echo You can now run START-ALL.bat or the commands in README.md.
pause
exit /b 0

:fail
echo.
echo SETUP FAILED. Check the error above.
pause
exit /b 1
