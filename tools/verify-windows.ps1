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
    foreach ($file in @('package-lock.json','src/main.js','public/gallery.json','unity/Assets/Hall.unity','unity/Packages/manifest.json')) {
        if (!(Test-Path -LiteralPath (Join-Path $root $file))) { throw "Incomplete local copy: $file" }
    }
}
if ($CheckOnly) {
    Write-Host "Gallery requires Unity $version with WebGL"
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

function Find-UnityCli {
    $candidates = @(
        "$env:LOCALAPPDATA\Unity\bin\unity.exe"
        "$env:LOCALAPPDATA\Packages\UnityTechnologies.UnityHub_*\LocalCache\Local\Unity\bin\unity.exe"
    )
    foreach ($pattern in $candidates) {
        $item = Get-Item -Path $pattern -ErrorAction SilentlyContinue | Select-Object -First 1
        if ($item) { return $item.FullName }
    }
    throw 'Install the Unity CLI in Unity Hub, or install the requested Editor and Web Build Support via Hub.'
}

$editor = $env:UNITY_EDITOR
if (!$editor) { $editor = "$env:ProgramFiles\Unity\Hub\Editor\$version\Editor\Unity.exe" }
if (!(Test-Path -LiteralPath $editor)) {
    if ($env:UNITY_EDITOR) { throw "Invalid UNITY_EDITOR: $editor" }
    Invoke-GalleryCommand (Find-UnityCli) @('install',$version,'-m','webgl')
    if (!(Test-Path -LiteralPath $editor)) {
        throw "Check the Hub install path and set UNITY_EDITOR for $version."
    }
}
$web = Join-Path (Split-Path -Parent $editor) 'Data\PlaybackEngines\WebGLSupport\BuildTools'
if (!(Test-Path -LiteralPath $web)) {
    Invoke-GalleryCommand (Find-UnityCli) @('install-modules','--editor-version',$version,'-m','webgl')
    if (!(Test-Path -LiteralPath $web)) { throw "Missing Web Build Support for $version" }
}

$run = $root
Write-Host "Windows build and diagnostics: $run"
$originalPath = $env:PATH
Push-Location $run
try {
    $node = Get-Command node.exe -ErrorAction SilentlyContinue
    if (!$node -or ([int](& node.exe -p 'process.versions.node.split(".")[0]')) -ne 24 -or
        !(Get-Command npm.cmd -ErrorAction SilentlyContinue)) {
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
    Invoke-GalleryCommand npm.cmd @('ci')
    Invoke-GalleryCommand npm.cmd @('test')
    Invoke-GalleryCommand npm.cmd @('run','unity:local')
    Invoke-GalleryCommand npm.cmd @('install','--no-save','--package-lock=false','playwright@1.56.1')
    Invoke-GalleryCommand npx.cmd @('playwright','install','chromium')
    Invoke-GalleryCommand npm.cmd @('run','verify:unity')
    Write-Host "Inspect $run\build\screenshots\unity before staging. Nothing has been published."
    if ($OpenGallery) {
        Write-Host 'Unity WebGL checks passed. Opening http://127.0.0.1:4173/'
        Write-Host 'Walk with W A S D, drag to look around, click artwork to approach.'
        Write-Host 'Keep this window open. Press Ctrl+C to stop the server.'
        Invoke-GalleryCommand node.exe @('node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4173','--strictPort','--open')
    }
} finally {
    $env:PATH = $originalPath
    Pop-Location
}
