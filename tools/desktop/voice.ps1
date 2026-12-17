param([string]$Exhibition,[ValidatePattern('^[MF][1-5]$')][string]$Voice='F1')
$ErrorActionPreference='Stop'
$base=Join-Path $env:LOCALAPPDATA 'RiverGallery'
if (!$Exhibition) {
    $link=Join-Path $base 'RiverGallery.lnk'
    if (!(Test-Path $link)) { throw 'Build the Windows gallery first.' }
    $exe=(New-Object -ComObject WScript.Shell).CreateShortcut($link).TargetPath
    $Exhibition=Join-Path (Split-Path $exe) 'Exhibition'
}
if (!(Test-Path "$Exhibition\plan.json")) { throw 'No installed gallery catalogue' }
. (Join-Path $PSScriptRoot '../select-editor.ps1')
$selected=Find-GalleryEditor (Get-GalleryVersion) "$env:ProgramFiles\Unity\Hub\Editor" $env:UNITY_EDITOR
$env:PATH=(Join-Path $selected.BuildTools 'Emscripten\node')+';'+$env:PATH
$cache=Join-Path $base 'Supertonic3'
New-Item -ItemType Directory -Force -Path $cache | Out-Null
Copy-Item (Join-Path $PSScriptRoot 'speech.mjs') $cache -Force
Push-Location $cache
try {
    if (!(Test-Path 'node_modules/onnxruntime-node/package.json')) {
        & npm.cmd install --prefix "$cache" --ignore-scripts --no-audit --no-fund --no-save onnxruntime-node@1.22.0
        if ($LASTEXITCODE) { throw 'ONNX runtime setup failed' }
    }
    & node.exe speech.mjs "$Exhibition" $Voice | Tee-Object -FilePath "$cache\synthesis.log"
    if ($LASTEXITCODE) { throw "Voice generation failed. Re-run Update-Voice.cmd to resume." }
} finally { Pop-Location }
