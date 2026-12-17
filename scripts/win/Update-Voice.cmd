@echo off
setlocal EnableExtensions DisableDelayedExpansion
cd /d "%LOCALAPPDATA%" || exit /b 1
set "style=F1"
if /I "%~1"=="M1" set "style=M1"
powershell.exe -NoProfile -File "%~dp0..\..\tools\desktop\voice.ps1" -Voice %style%
if errorlevel 1 (
    echo Previous narration is available. Please check the error above.
    pause
    exit /b 1
)
echo Choose a narration track in River Gallery to hear the new voice.
pause
