# Select an installed release for a throwaway copy. Never invoke Unity Hub.
function Find-GalleryEditor {
    param([string]$ProjectVersion, [string]$HubFolder, [string]$OverridePath)
    $minimum = [version]($ProjectVersion -replace 'f','.')
    if ($OverridePath) {
        $file = Get-Item -LiteralPath $OverridePath -ErrorAction Stop
        $version = $file.Directory.Parent.Name
        if ($file.VersionInfo.ProductVersion -match '^(6000\.\d+\.\d+f\d+)') { $version = $Matches[1] }
        $candidates = @(@{ Version=$version; Path=$file.FullName })
    } else {
        $candidates = Get-ChildItem -LiteralPath $HubFolder -Directory -ErrorAction SilentlyContinue |
            Where-Object { $_.Name -match '^6000\.\d+\.\d+f\d+$' } |
            Sort-Object -Property @{Expression={$_.Name -eq $ProjectVersion};Descending=$true},
                @{Expression={[version]($_.Name -replace 'f','.')};Descending=$true} |
            ForEach-Object { @{ Version=$_.Name; Path=(Join-Path $_.FullName 'Editor\Unity.exe') } }
    }
    foreach ($candidate in $candidates) {
        if ($candidate.Version -notmatch '^6000\.\d+\.\d+f\d+$') { continue }
        if ([version]($candidate.Version -replace 'f','.') -lt $minimum) { continue }
        $tools = Join-Path (Split-Path -Parent $candidate.Path) 'Data\PlaybackEngines\WebGLSupport\BuildTools'
        if ((Test-Path -LiteralPath $candidate.Path -PathType Leaf) -and (Test-Path -LiteralPath $tools -PathType Container)) {
            $candidate.BuildTools = $tools
            return $candidate
        }
    }
    throw "No installed Unity 6 release at least $ProjectVersion with Web Build Support. Check UNITY_EDITOR. No installer was started."
}
