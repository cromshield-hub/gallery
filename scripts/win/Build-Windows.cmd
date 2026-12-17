@echo off
setlocal EnableExtensions DisableDelayedExpansion
title River Gallery - Windows x64
set "gallerySource=%~dp0..\..\"
set "useNeural="
if /I "%~1"=="--neural" set "useNeural=1"
cd /d "%LOCALAPPDATA%" || goto failed
set "nativeRun=%LOCALAPPDATA%\RiverGallery\native-%RANDOM%-%RANDOM%"
mkdir "%nativeRun%" || goto failed
cd /d "%nativeRun%" || goto failed
echo Windows build folder: %CD%
powershell.exe -NoProfile -Command "$ErrorActionPreference='Stop'; foreach($p in 'tools','public','unity/Exhibition.json','unity/ProjectSettings','src','package.json') {if($p -eq 'unity/Exhibition.json'){New-Item -ItemType Directory -Path unity | Out-Null}; Copy-Item -LiteralPath (Join-Path $env:gallerySource $p) -Destination $p -Recurse}"
if errorlevel 1 goto failed
powershell.exe -NoProfile -File tools\desktop\prepare.ps1
if errorlevel 1 goto failed
if /I "%~1"=="--prepare" (
  echo Artwork preflight finished. Press a key when the Windows project is ready.
  pause
)
:build
powershell.exe -NoProfile -Command "$ErrorActionPreference='Stop'; foreach($p in 'tools','src','unity/Assets','unity/Packages','unity/ProjectSettings') {Copy-Item -LiteralPath (Join-Path $env:gallerySource $p) -Destination (Split-Path -Parent (Join-Path $env:nativeRun $p)) -Recurse -Force}"
if errorlevel 1 goto failed
powershell.exe -NoProfile -File tools\desktop\build.ps1
if not errorlevel 1 exit /b 0
echo Windows build failed. See the log in %nativeRun%.
choice /C YN /M "Retry after a source fix"
if not errorlevel 2 goto build
exit /b 1
:failed
echo Could not prepare the local copy. See the error above.
pause
exit /b 1
