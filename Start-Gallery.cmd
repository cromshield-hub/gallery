@echo off
setlocal
title River Gallery - Unity WebGL
if /I "%~1"=="--check" goto check
echo Preparing the Unity gallery. Keep this window open.
echo If Unity Hub asks for sign-in or license terms, complete them in Hub.
powershell.exe -NoProfile -File "%~dp0tools\verify-windows.ps1" -OpenGallery
if errorlevel 1 (
  echo.
  echo The gallery did not start. Check the failed step above.
  echo No changes were published.
  pause
  exit /b 1
)
exit /b 0
:check
powershell.exe -NoProfile -File "%~dp0tools\verify-windows.ps1" -CheckOnly
exit /b %errorlevel%
