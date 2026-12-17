function Get-GalleryVersion {
    $stamp = Join-Path $PSScriptRoot '../unity/ProjectSettings/ProjectVersion.txt'
    $manifest = Get-Content -Raw -LiteralPath $stamp
    if ($manifest -notmatch '(?m)^m_EditorVersion:\s*(6000\.\d+\.\d+f\d+)\s*$') {
        throw "Missing or invalid Unity Editor version in $stamp"
    }
    return $Matches[1]
}

# Only use the project's Editor. Never invoke Unity Hub or modify the version stamp.
function Find-GalleryEditor {
    param([string]$ProjectVersion, [string]$HubFolder, [string]$OverridePath)
    $path = if ($OverridePath) { $OverridePath } else { Join-Path $HubFolder "$ProjectVersion\Editor\Unity.exe" }
    if (Test-Path -LiteralPath $path -PathType Leaf) {
        $file = Get-Item -LiteralPath $path
        $version = $file.Directory.Parent.Name
        if ($file.VersionInfo.ProductVersion -match '^(6000\.\d+\.\d+f\d+)') { $version = $Matches[1] }
        if ($version -ne $ProjectVersion) { throw "Expected Unity $ProjectVersion, found $version at $path." }
        $tools = Join-Path $file.Directory.FullName 'Data\PlaybackEngines\WebGLSupport\BuildTools'
        if (Test-Path -LiteralPath $tools -PathType Container) {
            return @{ Version=$version; Path=$file.FullName; BuildTools=$tools }
        }
    }
    throw "No installed Unity $ProjectVersion with Web Build Support. Check UNITY_EDITOR. No installer was started."
}
