# Exercise directory selection only. No Editor or installer is executed.
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'select-editor.ps1')
$base = Join-Path ([System.IO.Path]::GetTempPath()) ("Gallery Hub " + [guid]::NewGuid())
$source = Get-GalleryVersion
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
    Add-TestLayout $source $false
    Add-TestLayout '6000.99.0f1' $true
    try {
        Find-GalleryEditor $source $base ''
        throw 'Unexpected selection without the pinned Editor'
    } catch {
        if ($_.Exception.Message -notlike 'No installed Unity*') { throw }
    }
    Add-TestLayout $source $true
    Assert-Choice $source
    try {
        Find-GalleryEditor $source $base "$base\6000.99.0f1\Editor\Unity.exe"
        throw 'Unexpected override of pinned version'
    } catch {
        if ($_.Exception.Message -notlike 'Expected Unity *') { throw }
    }
    $custom = Find-GalleryEditor $source $base "$base\$source\Editor\Unity.exe"
    if ($custom.Version -ne $source) { throw 'Explicit editor ignored' }
} finally {
    if (Test-Path -LiteralPath $base) { Remove-Item -LiteralPath $base -Recurse -Force }
}
