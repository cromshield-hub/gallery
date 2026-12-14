$ErrorActionPreference = 'Stop'
. ./tools/select-editor.ps1
$selected = Find-GalleryEditor '6000.3.8f1' "$env:ProgramFiles\Unity\Hub\Editor" $env:UNITY_EDITOR
$env:PATH = (Join-Path $selected.BuildTools 'Emscripten\node') + ';' + $env:PATH
Write-Host "Installed Editor: $($selected.Path)"
Write-Host "Preparing reproductions for private viewing only. No gallery images will be uploaded."
$deps = Join-Path $env:LOCALAPPDATA 'RiverGallery\image-decoder'
if (!(Test-Path "$deps\node_modules\sharp\package.json")) {
    & npm.cmd install --prefix "$deps" --no-save --no-audit --no-fund --ignore-scripts sharp@0.34.5
}
if (Test-Path "$deps\node_modules\sharp\package.json") {
    Copy-Item -LiteralPath ./tools/desktop/import.mjs,./tools/desktop/sources.json -Destination $deps -Force
    & node.exe "$deps\import.mjs" | Tee-Object -FilePath import.log
} else {
    Write-Warning 'Image decoder unavailable. Existing local art files can still be used.'
}
exit 0
