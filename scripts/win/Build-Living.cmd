@echo off
setlocal EnableExtensions DisableDelayedExpansion
title River Gallery - Unity WebGL and Windows
set "gallerySource=%~dp0..\..\"
cd /d "%LOCALAPPDATA%" || goto failed
set "nativeRun=%LOCALAPPDATA%\RiverGallery\native-%RANDOM%-%RANDOM%"
mkdir "%nativeRun%" || goto failed
cd /d "%nativeRun%" || goto failed
echo Build folder: %CD%
:retry
powershell.exe -NoProfile -Command "$ErrorActionPreference='Stop'; foreach($p in 'tools','public','src','package.json') { Copy-Item -LiteralPath (Join-Path $env:gallerySource $p) -Destination . -Recurse -Force }; New-Item -Path unity -ItemType Directory -Force | Out-Null; foreach($p in 'Assets','Packages','ProjectSettings'){ Copy-Item -LiteralPath (Join-Path $env:gallerySource ('unity/'+$p)) -Destination unity -Recurse -Force }"
if errorlevel 1 goto failed
powershell.exe -NoProfile -File tools\desktop\living.ps1
if not errorlevel 1 exit /b 0
choice /C YN /M "Retry after a source fix"
if not errorlevel 2 goto retry
exit /b 1
:failed
echo Could not copy the project.
pause
exit /b 1
