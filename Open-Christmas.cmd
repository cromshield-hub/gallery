@echo off
setlocal
cd /d "%LOCALAPPDATA%" || exit /b 1
powershell.exe -NoProfile -STA -File "%~dp0tools\desktop\open-pack.ps1" -Christmas
if errorlevel 1 pause
