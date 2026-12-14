param([ValidateSet('F1','M1')][string]$Style)
$ErrorActionPreference='Stop'
$link="$env:LOCALAPPDATA\RiverGallery\RiverGallery.lnk"
if (!(Test-Path $link)) { throw 'Build River Gallery first.' }
$exe=(New-Object -ComObject WScript.Shell).CreateShortcut($link).TargetPath
$dir=Join-Path (Split-Path $exe) 'Exhibition'
if ($dir -notlike "$env:LOCALAPPDATA\RiverGallery\native-*\Windows\Exhibition") { throw 'Unknown gallery path' }
$plan=Get-Content -Raw -Encoding UTF8 "$dir\plan.json" | ConvertFrom-Json
$source=Join-Path $PSScriptRoot $Style
$pack=Get-Content -Raw -Encoding UTF8 "$source\plan.json" | ConvertFrom-Json
$files=@()
foreach($w in $plan.works) {
    if (!$w.original -or $w.id -notmatch '^[a-z0-9_-]+$') { throw 'This pack requires the complete Chagall catalogue.' }
    $trackData=$pack.works | Where-Object { $_.id -eq $w.id }
    foreach($part in 'guide','story','answer') {
        if (($trackData.$part -join "|") -cne ($w.$part -join "|")) { throw 'Subtitles differ. Use Update-Voice.cmd.' }
        for($i=0; $i -lt $w.$part.Count; $i++) {
            $name="$($w.id)-$part-$i.pcm"
            if ((Get-Item -LiteralPath "$source\$name").Length -lt 22050) { throw "Incomplete clip $name" }
            $files+=$name
        }
    }
}
foreach($name in $files) { Copy-Item -LiteralPath "$source\$name" -Destination $dir -Force }
Copy-Item -LiteralPath "$source\Voice.txt" -Destination $dir -Force
Write-Host "Installed Supertonic 3 Korean voice $Style ($($files.Count) clips). Select a track to hear it."
