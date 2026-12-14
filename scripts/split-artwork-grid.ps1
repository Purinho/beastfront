param(
  [Parameter(Mandatory = $true)][string]$InputPath,
  [Parameter(Mandatory = $true)][string]$TopLeft,
  [Parameter(Mandatory = $true)][string]$TopRight,
  [Parameter(Mandatory = $true)][string]$BottomLeft,
  [Parameter(Mandatory = $true)][string]$BottomRight,
  [string]$OutDir = "public/artworks/cards",
  [double]$TrimPercent = 3,
  [int]$Quality = 88
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

Add-Type -AssemblyName System.Drawing

if (-not (Test-Path $InputPath)) {
  throw "Input file not found: $InputPath"
}

New-Item -ItemType Directory -Force -Path $OutDir | Out-Null

$src = [System.Drawing.Image]::FromFile((Resolve-Path $InputPath).Path)
try {
  $w = $src.Width
  $h = $src.Height
  $halfW = [int][Math]::Floor($w / 2.0)
  $halfH = [int][Math]::Floor($h / 2.0)

  $trimX = [int][Math]::Round($halfW * ($TrimPercent / 100.0))
  $trimY = [int][Math]::Round($halfH * ($TrimPercent / 100.0))
  $cropW = $halfW - (2 * $trimX)
  $cropH = $halfH - (2 * $trimY)

  if ($cropW -le 50 -or $cropH -le 50) {
    throw "Resulting crop dimensions too small: ${cropW}x${cropH}"
  }

  $jpegCodec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() |
    Where-Object { $_.MimeType -eq "image/jpeg" } |
    Select-Object -First 1
  $encParams = New-Object System.Drawing.Imaging.EncoderParameters(1)
  $encParams.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter(
    [System.Drawing.Imaging.Encoder]::Quality,
    [long]$Quality
  )

  $quadrants = @(
    @{ Id = $TopLeft; X = $trimX; Y = $trimY },
    @{ Id = $TopRight; X = $halfW + $trimX; Y = $trimY },
    @{ Id = $BottomLeft; X = $trimX; Y = $halfH + $trimY },
    @{ Id = $BottomRight; X = $halfW + $trimX; Y = $halfH + $trimY }
  )

  foreach ($q in $quadrants) {
    $bmp = New-Object System.Drawing.Bitmap($cropW, $cropH)
    try {
      $g = [System.Drawing.Graphics]::FromImage($bmp)
      try {
        $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
        $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
        $srcRect = New-Object System.Drawing.Rectangle($q.X, $q.Y, $cropW, $cropH)
        $dstRect = New-Object System.Drawing.Rectangle(0, 0, $cropW, $cropH)
        $g.DrawImage($src, $dstRect, $srcRect, [System.Drawing.GraphicsUnit]::Pixel)
      } finally {
        $g.Dispose()
      }
      $outPath = Join-Path $OutDir ($q.Id + ".jpg")
      $bmp.Save($outPath, $jpegCodec, $encParams)
      $size = (Get-Item $outPath).Length
      if ($size -le 10240) {
        throw "Output JPEG too small ($size bytes): $outPath"
      }
      Write-Output ("Saved {0} ({1}x{2}, {3} KB)" -f $outPath, $cropW, $cropH, [Math]::Round($size / 1KB))
    } finally {
      $bmp.Dispose()
    }
  }
} finally {
  $src.Dispose()
}
