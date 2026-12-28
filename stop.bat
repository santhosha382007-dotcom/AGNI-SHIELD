@echo off
title FireSafe 360 - Stop Services
color 0C

echo ============================================================
echo           FIRESAFE 360 - STOP ALL SERVICES
echo ============================================================
echo.
echo Terminating any running FireSafe 360 processes on ports 3058 and 5173...

powershell -NoProfile -Command ^
  "Get-NetTCPConnection -LocalPort 3058, 5173 -State Listen -ErrorAction SilentlyContinue | ForEach-Object { try { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue; Write-Host ('Stopped process ' + $_.OwningProcess + ' on port ' + $_.LocalPort) } catch {} }"

echo.
echo [OK] All FireSafe 360 ports have been freed.
echo You may now close this window or start the services again.
timeout /t 3 >nul
