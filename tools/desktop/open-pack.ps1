param([switch]$Christmas)
$ErrorActionPreference='Stop'
$homeDir=Join-Path $env:LOCALAPPDATA 'RiverGallery'
$link=Join-Path $homeDir 'RiverGallery.lnk'
if (!(Test-Path -LiteralPath $link)) { throw 'Run Build-Windows.cmd once to install the player.' }
$exe=(New-Object -ComObject WScript.Shell).CreateShortcut($link).TargetPath
$bin=Split-Path $exe
if (!(Test-Path -LiteralPath (Join-Path $bin 'gallery-format.txt'))) {
    throw 'This player predates exhibition files. Run Build-Windows.cmd once to update it.'
}
Add-Type -AssemblyName System.Windows.Forms
$dialog=New-Object Windows.Forms.OpenFileDialog
$dialog.Filter='River Gallery (*.gallery.json)|*.gallery.json'
if (!$Christmas -and $dialog.ShowDialog() -ne 'OK') { exit 0 }
$node=Get-Command node.exe -ErrorAction SilentlyContinue
if (!$node) {
    $node=Get-ChildItem "$env:ProgramFiles\Unity\Hub\Editor\*\Editor\Data\PlaybackEngines\WebGLSupport\BuildTools\Emscripten\node\node.exe" | Sort-Object LastWriteTime -Descending | Select-Object -First 1
    if (!$node) { throw 'Node.js is required to open an exhibition.' }
    $runtime=$node.FullName
} else { $runtime=$node.Source }
if ($Christmas) {
    $hash='2026ceeaab3e4922a89ca171f7ac2712'
    $folder=Join-Path $homeDir "Exhibitions\$hash"
    & $runtime "$PSScriptRoot\..\christmas\desktop.mjs" $folder
    if ($LASTEXITCODE) { throw 'Check the Christmas resources.' }
    & "$PSScriptRoot\signs.ps1" -folder $folder
} else {
    $hash=(Get-FileHash -Algorithm SHA256 -LiteralPath $dialog.FileName).Hash.Substring(0,32).ToLowerInvariant()
    $folder=Join-Path $homeDir "Exhibitions\$hash"
    if (!(Test-Path -LiteralPath "$folder\ready.txt")) {
        & $runtime "$PSScriptRoot\portable.mjs" $dialog.FileName $folder
        if ($LASTEXITCODE) { throw 'Check the exhibition file.' }
        & "$PSScriptRoot\signs.ps1" -folder $folder
        Set-Content -Encoding Ascii -LiteralPath "$folder\ready.txt" -Value $hash
    }
}
Start-Process -FilePath $exe -WorkingDirectory $bin -ArgumentList "-galleryPack $hash"
