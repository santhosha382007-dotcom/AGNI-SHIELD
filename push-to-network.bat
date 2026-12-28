@echo off
setlocal enabledelayedexpansion
title FireSafe 360 - Push to Network (Production Server)
color 0B

echo ============================================================
echo           FIRESAFE 360 - PUSH TO NETWORK
echo   Build Production Frontend & Host on Local Network (LAN)
echo ============================================================
echo.

:: 1. Check Node.js
where node >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Node.js is not installed or not found in PATH.
    pause
    exit /b 1
)

:: 2. Ensure dependencies are installed
if not exist "frontend\node_modules\" (
    echo [INFO] Installing frontend dependencies...
    call npm --prefix frontend install
)
if not exist "backend\node_modules\" (
    echo [INFO] Installing backend dependencies...
    call npm --prefix backend install
)

:: 3. Build optimized frontend for network serving
echo.
echo [1/3] Building optimized production web assets...
call npm run build
if %errorlevel% neq 0 (
    echo [ERROR] Production build failed. Please inspect the errors above.
    pause
    exit /b 1
)
echo [OK] Frontend successfully compiled to frontend/dist/

:: 4. Optional: Check firewall permissions
echo.
echo [2/3] Checking network firewall configuration...
net session >nul 2>&1
if %errorlevel% equ 0 (
    echo [INFO] Administrator rights detected. Ensuring Windows Firewall rules exist...
    netsh advfirewall firewall show rule name="FireSafe 360 Web Console" >nul 2>&1
    if %errorlevel% neq 0 (
        netsh advfirewall firewall add rule name="FireSafe 360 Web Console" dir=in action=allow protocol=TCP localport=3058,5173 profile=any >nul 2>&1
        echo [OK] Windows Firewall rule added for TCP ports 3058, 5173.
    ) else (
        echo [OK] Windows Firewall rule already present.
    )
) else (
    echo [NOTE] Running without Admin rights. If other devices cannot connect,
    echo        right-click this file or open-firewall.bat and choose "Run as administrator".
)

:: 5. Discover Network IP
echo.
echo [3/3] Network Access Points:
echo ============================================================
for /f "tokens=*" %%a in ('powershell -NoProfile -Command "(Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.InterfaceAlias -notlike '*Loopback*' -and $_.IPAddress -notlike '169.254*' }).IPAddress"') do (
    echo   * Phone / Laptop Browser URL:  http://%%a:3058/
    echo   * Direct Health Endpoint:      http://%%a:3058/api/health
)
echo   * Localhost URL:               http://localhost:3058/
echo ============================================================
echo   Single unified production server running on port 3058.
echo   Serving both React Frontend and Node.js Ingestion Engine.
echo   ThingSpeak Poller: Active (5s Sync Rate)
echo   Press Ctrl+C at any time in this window to stop.
echo ============================================================
echo.

:: 6. Launch Production Backend Server
set NODE_ENV=production
node backend/src/server.js

if %errorlevel% neq 0 (
    echo.
    echo [WARNING] Server stopped with exit code %errorlevel%.
    pause
)
