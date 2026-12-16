$ErrorActionPreference = 'Stop'
if ($PWD.Path -ne $env:nativeRun -or $PWD.Path -notlike "$env:LOCALAPPDATA\RiverGallery\native-*") { throw 'Run Build-Windows.cmd from the gallery source' }
. ./tools/select-editor.ps1
$selected = Find-GalleryEditor '6000.3.8f1' "$env:ProgramFiles\Unity\Hub\Editor" $env:UNITY_EDITOR
$env:PATH = (Join-Path $selected.BuildTools 'Emscripten\node') + ';' + $env:PATH
Set-Content -Encoding Ascii unity/ProjectSettings/ProjectVersion.txt "m_EditorVersion: $($selected.Version)"
& node.exe tools/prepare-unity.js
if ($LASTEXITCODE) { throw 'Invalid scene' }
$log=Join-Path $PWD 'Windows.log'
$project=Join-Path $PWD 'unity'
Write-Host "Building with Unity $($selected.Version). Log: $log"
$player=Start-Process -FilePath $selected.Path -Wait -PassThru -ArgumentList "-batchmode -quit -projectPath `"$project`" -buildTarget Win64 -executeMethod Gallery.Editor.GalleryBuild.Windows -logFile `"$log`""
$exe=Join-Path $PWD 'Windows\RiverGallery.exe'
if ($player.ExitCode -ne 0 -or !(Test-Path $exe)) {
    Select-String -Path $log -Pattern 'error CS|Shader error|Exception|Aborting|Build failed' | Select-Object -Last 14
    throw "Windows build failed ($($player.ExitCode)). See $log"
}
& node.exe tools/desktop/catalogue.mjs
if ($LASTEXITCODE) { throw 'Invalid catalogue' }
& ./tools/desktop/signs.ps1
$living=Join-Path $env:gallerySource "build/living/unity"
if (Test-Path (Join-Path $living "motion.json")) {
    Copy-Item -LiteralPath $living -Destination "Windows/Exhibition/Living" -Recurse -Force
}
$shortcut=(New-Object -ComObject WScript.Shell).CreateShortcut("$env:LOCALAPPDATA\RiverGallery\RiverGallery.lnk")
Set-Content -Encoding Ascii -LiteralPath "Windows\gallery-format.txt" -Value "river-gallery/1"
$shortcut.TargetPath=$exe
$shortcut.WorkingDirectory=Split-Path $exe
$shortcut.Save()
Write-Host "Starting $exe"
Start-Process -FilePath $exe -WorkingDirectory (Split-Path $exe) -ArgumentList "-logFile `"$PWD\Player.log`""

if ($env:useNeural -eq '1' -or (Test-Path "$env:LOCALAPPDATA\RiverGallery\Supertonic3\onnx\vector_estimator.onnx")) {
    try { & ./tools/desktop/voice.ps1 -Exhibition (Join-Path $PWD 'Windows\Exhibition') }
    catch { Write-Warning $_.Exception.Message }
}
