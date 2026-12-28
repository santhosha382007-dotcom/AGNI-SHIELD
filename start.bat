@echo off
setlocal enabledelayedexpansion
title FireSafe 360 - System Launcher (Network Enabled)
color 0F

echo ============================================================
echo           FIRESAFE 360 - SYSTEM LAUNCHER
echo      Aarvam '26 IoT Detection and Monitoring System
echo ============================================================
echo.

:: 1. Check for Node.js
where node >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Node.js is not installed or not in your PATH.
    echo Please install Node.js from https://nodejs.org/ and restart.
    echo.
    pause
    exit /b 1
)

:: 2. Check dependencies
if not exist "backend\node_modules\" (
    echo [INFO] Installing backend dependencies...
    call npm --prefix backend install
)
if not exist "frontend\node_modules\" (
    echo [INFO] Installing frontend dependencies...
    call npm --prefix frontend install
)

:: 3. Find and Display Local Network IPs
echo [INFO] Detecting network IP addresses...
for /f "tokens=*" %%a in ('powershell -NoProfile -Command "(Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.InterfaceAlias -notlike '*Loopback*' -and $_.IPAddress -notlike '169.254*' }).IPAddress"') do (
    set "LAN_IP=%%a"
    echo   - Network UI:     http://%%a:5173/
    echo   - Network Backend: http://%%a:3058/
)

echo.
echo ============================================================
echo   Local Dashboard:   http://localhost:5173/
echo   Local Backend API: http://localhost:3058/
echo   ThingSpeak Poller: Active (5s Sync Rate)
echo ============================================================
echo   Press Ctrl+C at any time in this window to stop.
echo ============================================================
echo.

:: 4. Start services
call npm start

if %errorlevel% neq 0 (
    echo.
    echo [WARNING] Services exited with code %errorlevel%.
    pause
)
