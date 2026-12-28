@echo off
title FireSafe 360 - Windows Firewall Configurator
color 0A

echo ============================================================
echo       FIRESAFE 360 - CONFIGURE WINDOWS FIREWALL
echo ============================================================
echo.

net session >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Administrator privileges are required to configure firewall rules.
    echo Please right-click this file and select "Run as administrator".
    echo.
    pause
    exit /b 1
)

echo Adding inbound firewall rule for FireSafe 360 (Ports 3058, 5173)...
netsh advfirewall firewall delete rule name="FireSafe 360 Web Console" >nul 2>&1
netsh advfirewall firewall add rule name="FireSafe 360 Web Console" dir=in action=allow protocol=TCP localport=3058,5173 profile=any

if %errorlevel% equ 0 (
    echo.
    echo [SUCCESS] Firewall rule created successfully!
    echo Devices on your Wi-Fi/LAN can now access FireSafe 360 on ports 3058 and 5173.
) else (
    echo.
    echo [ERROR] Failed to add firewall rule. Error code: %errorlevel%
)

echo.
pause
