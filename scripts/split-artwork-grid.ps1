[CmdletBinding(DefaultParameterSetName = "Grid")]
param(
  [Parameter(Mandatory = $true)][string]$InputPath,

  [Parameter(ParameterSetName = "Grid")][int]$Cols = 2,
  [Parameter(ParameterSetName = "Grid")][int]$Rows = 2,
  [Parameter(ParameterSetName = "Grid", Mandatory = $true)][AllowEmptyString()][string[]]$Ids,

  [Parameter(ParameterSetName = "Legacy2x2", Mandatory = $true)][string]$TopLeft,
  [Parameter(ParameterSetName = "Legacy2x2", Mandatory = $true)][string]$TopRight,
  [Parameter(ParameterSetName = "Legacy2x2", Mandatory = $true)][string]$BottomLeft,
  [Parameter(ParameterSetName = "Legacy2x2", Mandatory = $true)][string]$BottomRight,

  [string]$OutDir = "public/artworks/cards",
  [double]$TrimPercent = 3,
  [int]$Quality = 88,
  [int]$MinBytes = 5120
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

Add-Type -AssemblyName System.Drawing

if (-not (Test-Path $InputPath)) {
  throw "Input file not found: $InputPath"
}

if ($PSCmdlet.ParameterSetName -eq "Legacy2x2") {
  $Cols = 2
  $Rows = 2
  $Ids = @($TopLeft, $TopRight, $BottomLeft, $BottomRight)
}

if ($Cols -lt 1 -or $Rows -lt 1) {
  throw "Cols and Rows must be >= 1 (got ${Cols}x${Rows})"
}

$expectedCount = $Cols * $Rows
if ($Ids.Count -ne $expectedCount) {
  throw "Ids count ($($Ids.Count)) must match Cols * Rows ($expectedCount)"
}

New-Item -ItemType Directory -Force -Path $OutDir | Out-Null

$src = [System.Drawing.Image]::FromFile((Resolve-Path $InputPath).Path)
try {
  $w = $src.Width
  $h = $src.Height
  $cellW = [int][Math]::Floor($w / [double]$Cols)
  $cellH = [int][Math]::Floor($h / [double]$Rows)

  $trimX = [int][Math]::Round($cellW * ($TrimPercent / 100.0))
  $trimY = [int][Math]::Round($cellH * ($TrimPercent / 100.0))
  $cropW = $cellW - (2 * $trimX)
  $cropH = $cellH - (2 * $trimY)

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

  for ($row = 0; $row -lt $Rows; $row++) {
    for ($col = 0; $col -lt $Cols; $col++) {
      $idx = ($row * $Cols) + $col
      $id = $Ids[$idx]
      if ([string]::IsNullOrWhiteSpace($id) -or $id -eq "-") {
        Write-Output ("Skipped empty slot [{0},{1}] (index {2})" -f $row, $col, $idx)
        continue
      }

      $srcX = ($col * $cellW) + $trimX
      $srcY = ($row * $cellH) + $trimY

      $bmp = New-Object System.Drawing.Bitmap($cropW, $cropH)
      try {
        $g = [System.Drawing.Graphics]::FromImage($bmp)
        try {
          $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
          $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
          $srcRect = New-Object System.Drawing.Rectangle($srcX, $srcY, $cropW, $cropH)
          $dstRect = New-Object System.Drawing.Rectangle(0, 0, $cropW, $cropH)
          $g.DrawImage($src, $dstRect, $srcRect, [System.Drawing.GraphicsUnit]::Pixel)
        } finally {
          $g.Dispose()
        }
        $outPath = Join-Path $OutDir ($id + ".jpg")
        $bmp.Save($outPath, $jpegCodec, $encParams)
        $size = (Get-Item $outPath).Length
        if ($size -le $MinBytes) {
          throw "Output JPEG too small ($size bytes <= $MinBytes): $outPath"
        }
        Write-Output ("Saved {0} ({1}x{2}, {3} KB)" -f $outPath, $cropW, $cropH, [Math]::Round($size / 1KB))
      } finally {
        $bmp.Dispose()
      }
    }
  }
} finally {
  $src.Dispose()
}
