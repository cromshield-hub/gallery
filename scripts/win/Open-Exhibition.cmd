@echo off
setlocal
cd /d "%LOCALAPPDATA%" || exit /b 1
set "mode="
if /I "%~1"=="--exhibition=christmas" set "mode=-Christmas"
if /I "%~1"=="--exhibition" if /I "%~2"=="christmas" set "mode=-Christmas"
if not "%~1"=="" if not defined mode (
  echo Usage: Open-Exhibition.cmd [--exhibition=christmas]
  exit /b 1
)
powershell.exe -NoProfile -STA -File "%~dp0..\..\tools\desktop\open-pack.ps1" %mode%
if errorlevel 1 pause
