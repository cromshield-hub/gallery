# Exercise directory selection only. No Editor or installer is executed.
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'select-editor.ps1')
$base = Join-Path ([System.IO.Path]::GetTempPath()) ("Gallery Hub " + [guid]::NewGuid())
$source = '6000.3.8f1'
function Add-TestLayout([string]$Release, [bool]$Web) {
    $dir = Join-Path $base "$Release\Editor"
    New-Item -ItemType Directory -Path $dir -Force | Out-Null
    New-Item -ItemType File -Path "$dir\Unity.exe" -Force | Out-Null
    if ($Web) { New-Item -ItemType Directory -Path "$dir\Data\PlaybackEngines\WebGLSupport\BuildTools" -Force | Out-Null }
}
function Assert-Choice([string]$Expected) {
    $choice = Find-GalleryEditor $source $base ''
    if ($choice.Version -ne $Expected) { throw "Expected $Expected, selected $($choice.Version)" }
    Write-Host "Selected installed WebGL layout $Expected"
}
try {
    Add-TestLayout '6000.2.1f1' $true
    Add-TestLayout '6000.3.8f1' $false
    Add-TestLayout '6000.8.0b1' $true
    try {
        Find-GalleryEditor $source $base ''
        throw 'Unexpected selection without a supported Editor'
    } catch {
        if ($_.Exception.Message -notlike 'No installed Unity*') { throw }
    }
    Add-TestLayout '6000.7.0f1' $true
    Assert-Choice '6000.7.0f1'
    Add-TestLayout '6000.3.8f1' $true
    Assert-Choice '6000.3.8f1'
    $custom = Find-GalleryEditor $source $base "$base\6000.7.0f1\Editor\Unity.exe"
    if ($custom.Version -ne '6000.7.0f1') { throw 'Explicit editor ignored' }
} finally {
    if (Test-Path -LiteralPath $base) { Remove-Item -LiteralPath $base -Recurse -Force }
}
