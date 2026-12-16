param([string]$folder = (Join-Path $PWD 'Windows\Exhibition'))
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Drawing
$plan = Get-Content -Encoding UTF8 -Raw "$folder\plan.json" | ConvertFrom-Json
function Draw-Sign($name, $width, $height, $paper, $lines) {
    $bitmap = [Drawing.Bitmap]::new($width,$height)
    $g = [Drawing.Graphics]::FromImage($bitmap)
    $g.TextRenderingHint = 'AntiAliasGridFit'
    $g.SmoothingMode = 'AntiAlias'
    if ($paper) { $g.Clear([Drawing.Color]::FromArgb(250,248,241)) }
    foreach ($line in $lines) {
        $font = [Drawing.Font]::new('Malgun Gothic',[single]$line[3],[Drawing.FontStyle]$line[4],[Drawing.GraphicsUnit]::Pixel)
        $brush = [Drawing.SolidBrush]::new([Drawing.ColorTranslator]::FromHtml($line[5]))
        $g.DrawString([string]$line[0],$font,$brush,[single]$line[1],[single]$line[2])
        $font.Dispose()
        $brush.Dispose()
    }
    $bitmap.Save("$folder\$name.png",[Drawing.Imaging.ImageFormat]::Png)
    $g.Dispose()
    $bitmap.Dispose()
}
Draw-Sign 'Entrance' 2048 800 $false @(
    @($plan.heading,185,160,108,1,'#342C26'),
    @($plan.title,197,375,75,0,'#342C26'),
    @($plan.period,202,565,44,0,'#875C37')
)
foreach($bay in $plan.bays) {
    $letter=if ([Drawing.ColorTranslator]::FromHtml($bay.paint).GetBrightness() -lt 0.4) { '#FCEBCC' } else { '#302B27' }
    Draw-Sign "Name$($bay.number)" 1120 440 $false @(
        @(('0'+$bay.number+'    /    '+$plan.heading),80,76,48,1,'#8B6740'),
        @($bay.name,70,165,102,1,$letter)
    )
}
$i=0
foreach ($w in $plan.works) {
    Draw-Sign "Label$i" 1200 600 $true @(
        @($w.title,55,55,54,1,'#211E1B'),
        @($w.credit,58,176,33,0,'#433E38'),
        @($w.size,58,260,37,0,'#433E38'),
        @($w.rights,58,434,31,0,'#765D42')
    )
    $i++
}
# Pre-render with an installed Korean SAPI voice. No cloud service or runtime process.
try {
    Add-Type -AssemblyName System.Speech
    $synth=[System.Speech.Synthesis.SpeechSynthesizer]::new()
    $voice=$synth.GetInstalledVoices() | Where-Object { $_.Enabled -and $_.VoiceInfo.Culture.Name -eq 'ko-KR' } | Select-Object -First 1
    if (!$voice) { Write-Warning 'No Korean SAPI voice installed. Subtitle mode.'; return }
    $synth.SelectVoice($voice.VoiceInfo.Name)
    $format=[System.Speech.AudioFormat.SpeechAudioFormatInfo]::new(22050,[System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen,[System.Speech.AudioFormat.AudioChannel]::Mono)
    foreach($w in $plan.works) {
        foreach($track in 'guide','story','answer') {
            $index=0
            foreach($line in $w.$track) {
                $stream = [IO.MemoryStream]::new()
                $synth.SetOutputToAudioStream($stream,$format)
                $synth.Speak($line)
                $synth.SetOutputToNull()
                [IO.File]::WriteAllBytes("$folder\$($w.id)-$track-$index.pcm",$stream.ToArray())
                $stream.Dispose()
                $index++
            }
        }
    }
    $synth.Dispose()
} catch { Write-Warning $_.Exception.Message }
