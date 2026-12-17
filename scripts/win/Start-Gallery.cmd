@echo off
setlocal EnableExtensions DisableDelayedExpansion
title River Gallery - Unity WebGL
set "gallerySource=%~dp0..\..\"
set "galleryMode=-OpenGallery"
if /I "%~1"=="--check" set "galleryMode=-CheckOnly"
if /I "%~1"=="--verify" set "galleryMode="

rem Read UNC paths only as data. Every child process starts on a local drive.
cd /d "%LOCALAPPDATA%" || goto failed
set "galleryRun=%LOCALAPPDATA%\RiverGallery\run-%RANDOM%-%RANDOM%"
echo Copying gallery to "%galleryRun%"
powershell.exe -NoProfile -Command "$ErrorActionPreference='Stop'; $src=$env:gallerySource; $dst=$env:galleryRun; New-Item -ItemType Directory -Path $dst | Out-Null; foreach($name in 'src','public','rooftop-radio','test','tools','scripts','index.html','package.json','package-lock.json'){Copy-Item -LiteralPath (Join-Path $src $name) -Destination $dst -Recurse}; $project=Join-Path $dst 'unity'; New-Item -ItemType Directory -Path $project | Out-Null; foreach($name in 'Assets','Packages','ProjectSettings'){Copy-Item -LiteralPath (Join-Path (Join-Path $src 'unity') $name) -Destination $project -Recurse}"
if errorlevel 1 goto failed
if /I "%galleryMode%"=="-OpenGallery" if exist "%gallerySource%release\Unity\sha256.json" (
  echo Using the existing Unity WebGL build. No Editor installation or rebuild.
  powershell.exe -NoProfile -Command "$ErrorActionPreference='Stop'; $dst=Join-Path $env:galleryRun 'release'; New-Item -ItemType Directory -Path $dst | Out-Null; Copy-Item -LiteralPath (Join-Path $env:gallerySource 'release\Unity') -Destination $dst -Recurse"
  if errorlevel 1 goto failed
)
cd /d "%galleryRun%" || goto failed
echo Local working directory: "%CD%"
powershell.exe -NoProfile -File ".\tools\verify-windows.ps1" -PreparedCopy %galleryMode%
if errorlevel 1 goto failed
exit /b 0

:failed
echo.
echo The gallery did not start. Check the failed step above.
echo No changes were published.
if "%~1"=="" pause
exit /b 1
