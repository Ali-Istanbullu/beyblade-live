@echo off
chcp 65001 >nul
cd /d "%~dp0"
title Beyblade Yayin

docker info >nul 2>&1
if not errorlevel 1 goto hazir
echo Docker Desktop aciliyor, hazir olana kadar bekleniyor...
start "" "%ProgramFiles%\Docker\Docker\Docker Desktop.exe"
:bekle
timeout /t 5 /nobreak >nul
docker info >nul 2>&1
if errorlevel 1 goto bekle

:hazir
start "" /min cmd /c "%~dp0OVERLAY.bat"
call npm run live
pause
