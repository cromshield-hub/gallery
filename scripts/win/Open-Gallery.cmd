@echo off
setlocal
cd /d "%LOCALAPPDATA%" || exit /b 1
if not exist "%~dp0..\..\dist\Unity\Build\Unity.loader.js" (
  echo No packaged WebGL player. Run Start-Gallery.cmd for first setup.
  pause
  exit /b 1
)
set "runtime="
for %%N in (node.exe) do set "runtime=%%~$PATH:N"
if not defined runtime for /d %%D in ("%ProgramFiles%\Unity\Hub\Editor\*") do if exist "%%~D\Editor\Data\PlaybackEngines\WebGLSupport\BuildTools\Emscripten\node\node.exe" set "runtime=%%~D\Editor\Data\PlaybackEngines\WebGLSupport\BuildTools\Emscripten\node\node.exe"
if not defined runtime (
  echo Node.js not found.
  pause
  exit /b 1
)
"%runtime%" "%~dp0..\..\tools\serve-gallery.mjs"
if errorlevel 1 pause
