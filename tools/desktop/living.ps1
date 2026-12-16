$ErrorActionPreference='Stop'
if ($PWD.Path -ne $env:nativeRun -or $PWD.Path -notlike "$env:LOCALAPPDATA\RiverGallery\native-*") { throw 'Run Build-Living.cmd from the source directory' }
. ./tools/select-editor.ps1
$selected=Find-GalleryEditor '6000.3.8f1' "$env:ProgramFiles\Unity\Hub\Editor" $env:UNITY_EDITOR
$env:UNITY_EDITOR=$selected.Path
$env:PATH=(Join-Path $selected.BuildTools 'Emscripten\node')+';'+$env:PATH
Set-Content -Encoding Ascii unity/ProjectSettings/ProjectVersion.txt "m_EditorVersion: $($selected.Version)"
& node.exe tools/prepare-unity.js
if ($LASTEXITCODE) { throw 'Invalid scene' }
Write-Host "Installed Unity $($selected.Version). Play Mode and WebGL build."
& node.exe tools/unity-local.js
if ($LASTEXITCODE) { throw 'Play Mode or WebGL failed. See build/Play.log and build/Build.log.' }
& node.exe tools/package-unity.js --stage
if ($LASTEXITCODE) { throw 'Invalid Unity player' }
Write-Host "WebGL ready. Building Windows edition."
& ./tools/desktop/build.ps1
