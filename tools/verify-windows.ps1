# Run from Windows PowerShell. No credentials, auto-accept flags or deployment.
[CmdletBinding()]
param([switch]$CheckOnly, [switch]$OpenGallery, [switch]$PreparedCopy)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$project = Join-Path $root 'unity'
$manifest = Get-Content -Raw (Join-Path $project 'ProjectSettings/ProjectVersion.txt')
if ($manifest -notmatch '(?m)^m_EditorVersion:\s*(\S+)') { throw 'Missing Editor version' }
$version = $Matches[1]
if ($version -notmatch '^\d+\.\d+\.\d+f\d+$') { throw "Unexpected Editor version: $version" }
if ($PreparedCopy) {
    if ($root -notmatch '^[A-Za-z]:\\' -or $root -ne $env:galleryRun -or (Get-Location).Path -ne $root) {
        throw 'Expected an isolated working directory on a Windows drive.'
    }
    foreach ($file in @('package-lock.json','src/main.js','public/data/galleries/chagall.json','unity/Assets/Hall.unity','unity/Packages/manifest.json')) {
        if (!(Test-Path -LiteralPath (Join-Path $root $file))) { throw "Incomplete local copy: $file" }
    }
}
if ($CheckOnly) {
    Write-Host "Gallery source version: $version"
    return
}
if ($env:OS -ne 'Windows_NT') { throw 'Use Windows PowerShell on the build PC.' }

if (!$PreparedCopy) {
    $mode = if ($OpenGallery) { '--open' } else { '--verify' }
    & (Join-Path $root 'Start-Gallery.cmd') $mode
    if ($LASTEXITCODE -ne 0) { throw 'Windows launcher failed' }
    return
}

function Invoke-GalleryCommand {
    param([string]$File, [string[]]$Arguments)
    & $File @Arguments
    if ($LASTEXITCODE -ne 0) { throw "$File $Arguments failed ($LASTEXITCODE)" }
}

. (Join-Path $PSScriptRoot 'select-editor.ps1')
$prebuilt = $OpenGallery -and (Test-Path -LiteralPath 'release/Unity/sha256.json')
$selected = $null
try {
    $selected = Find-GalleryEditor $version "$env:ProgramFiles\Unity\Hub\Editor" $env:UNITY_EDITOR
} catch {
    if (!$prebuilt) { throw }
    Write-Host "Using the packaged player without an installed Editor."
}
if (!$prebuilt) {
    $env:UNITY_EDITOR = $selected.Path
    Write-Host "Installed Unity with Web Build Support: $env:UNITY_EDITOR"
    if ($selected.Version -ne $version) {
        # This minimal project only has a version stamp. Never edit the checkout.
        $stamp = Join-Path $project 'ProjectSettings/ProjectVersion.txt'
        Write-Host "Using Unity $($selected.Version) for this local copy only (source $version)."
        Set-Content -LiteralPath $stamp -Encoding Ascii -Value "m_EditorVersion: $($selected.Version)"
    }
}

function Test-GalleryNode([string]$Executable) {
    if (!$Executable -or !(Test-Path -LiteralPath $Executable -PathType Leaf)) { return $false }
    $reported = & $Executable --version
    if ($LASTEXITCODE -ne 0 -or $reported -notmatch '^v(\d+\.\d+\.\d+)$') { return $false }
    $actual = [version]$Matches[1]
    return ($actual -ge [version]'22.12.0' -or ($actual.Major -eq 20 -and $actual -ge [version]'20.19.0'))
}

$run = $root
Write-Host "Windows build and diagnostics: $run"
$originalPath = $env:PATH
Push-Location $run
try {
    $node = Get-Command node.exe -ErrorAction SilentlyContinue
    $bundled = if ($selected) { Join-Path $selected.BuildTools 'Emscripten\node' }
    if ($bundled -and (Test-GalleryNode (Join-Path $bundled 'node.exe')) -and (Test-Path -LiteralPath "$bundled\npm.cmd")) {
        $env:PATH = "$bundled;$originalPath"
        Write-Host "Using Node.js bundled with Unity Web Build Support."
    } elseif (!$node -or !(Test-GalleryNode $node.Source) -or !(Get-Command npm.cmd -ErrorAction SilentlyContinue)) {
        # Use a checksum-verified portable Node build for this process only.
        $release = 'v24.20.0'
        $archive = "node-$release-win-x64.zip"
        $url = "https://nodejs.org/dist/$release"
        Invoke-WebRequest -UseBasicParsing "$url/SHASUMS256.txt" -OutFile SHASUMS256.txt
        $entry = Get-Content SHASUMS256.txt | Where-Object { $_.EndsWith("  $archive") }
        if (!$entry) { throw 'No matching Node checksum' }
        Invoke-WebRequest -UseBasicParsing "$url/$archive" -OutFile $archive
        if ((Get-FileHash -Algorithm SHA256 $archive).Hash -ne $entry.Split(' ')[0]) {
            throw 'Node checksum mismatch'
        }
        Expand-Archive -LiteralPath $archive -DestinationPath $run
        $env:PATH = "$run\node-$release-win-x64;$originalPath"
    }
    if (!$prebuilt) {
        # Scene preparation and Editor checks only use built-in Node modules.
        Invoke-GalleryCommand node.exe @('tools/prepare-unity.js')
        Invoke-GalleryCommand node.exe @('tools/unity-local.js')
    }
    Invoke-GalleryCommand npm.cmd @('ci')
    Invoke-GalleryCommand npm.cmd @('test')
    $build = if ($prebuilt) { 'build:release' } else { 'build:unity' }
    Invoke-GalleryCommand npm.cmd @('run',$build)
    Invoke-GalleryCommand npm.cmd @('install','--no-save','--package-lock=false','playwright@1.56.1')
    $edge = Join-Path ${env:ProgramFiles(x86)} 'Microsoft\Edge\Application\msedge.exe'
    if (Test-Path -LiteralPath $edge -PathType Leaf) {
        $env:GALLERY_BROWSER = $edge
        Write-Host "Testing with installed Microsoft Edge."
    } else {
        Invoke-GalleryCommand npx.cmd @('playwright','install','chromium')
    }
    Invoke-GalleryCommand npm.cmd @('run','verify:unity')
    Write-Host "Inspect $run\build\screenshots\unity before staging. Nothing has been published."
    if ($OpenGallery -and $env:GALLERY_CHECK_ONLY -ne '1') {
        Write-Host 'Unity WebGL checks passed. Opening http://127.0.0.1:4173/'
        Write-Host 'Walk with W A S D, drag to look around, click artwork to approach.'
        Write-Host 'Keep this window open. Press Ctrl+C to stop the server.'
        Invoke-GalleryCommand node.exe @('node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4173','--strictPort','--open')
    }
} finally {
    $env:PATH = $originalPath
    Pop-Location
}
