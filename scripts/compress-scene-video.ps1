param(
  [Parameter(Mandatory = $true)]
  [string]$InputDir,

  [string]$OutputDir = "public/scene",
  [int]$MaxSizeMB = 3
)

$ErrorActionPreference = "Stop"

if (-not (Get-Command ffmpeg -ErrorAction SilentlyContinue)) {
  Write-Error "Khong tim thay 'ffmpeg' trong PATH. Cai dat ffmpeg (vd: winget install Gyan.FFmpeg) roi chay lai."
  exit 1
}

if (-not (Test-Path $InputDir)) {
  Write-Error "Khong tim thay thu muc dau vao: $InputDir"
  exit 1
}

New-Item -ItemType Directory -Force -Path $OutputDir | Out-Null

$clipKeys = @("intro-vi", "intro-en", "outro-vi", "outro-en")
$maxBytes = $MaxSizeMB * 1024 * 1024
$manifestClips = [ordered]@{}
$officeBackdropReady = $false

foreach ($key in $clipKeys) {
  $src = $null
  foreach ($ext in @(".mp4", ".mov", ".mkv", ".webm")) {
    $candidate = Join-Path $InputDir "$key$ext"
    if (Test-Path $candidate) {
      $src = $candidate
      break
    }
  }

  if (-not $src) {
    $manifestClips[$key] = $false
    Write-Host "[SKIP] Khong co file nguon cho $key"
    continue
  }

  $outMp4 = Join-Path $OutputDir "$key.mp4"
  $outPoster = Join-Path $OutputDir "$key-poster.jpg"

  $crf = 26
  do {
    Write-Host "[ENCODE] $key (CRF=$crf) -> $outMp4"
    & ffmpeg -y -i $src `
      -vf "scale='min(1280,iw)':-2,fps=30" `
      -c:v libx264 -preset slow -crf $crf -pix_fmt yuv420p `
      -c:a aac -b:a 96k -ac 1 `
      -movflags +faststart `
      $outMp4
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

    $size = (Get-Item $outMp4).Length
    if ($size -le $maxBytes) { break }
    $crf += 3
  } while ($crf -le 38)

  $finalSizeMB = [math]::Round((Get-Item $outMp4).Length / 1MB, 2)
  if ((Get-Item $outMp4).Length -gt $maxBytes) {
    Write-Warning "$key.mp4 van lon hon $MaxSizeMB MB ($finalSizeMB MB). Hay cat ngan clip goc."
  } else {
    Write-Host "[OK] $key.mp4 ($finalSizeMB MB)"
  }

  # Poster (first frame)
  & ffmpeg -y -i $outMp4 -frames:v 1 -q:v 4 $outPoster
  if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

  # Extract last frame of intro clip as TV office backdrop
  if (-not $officeBackdropReady -and ($key -eq "intro-vi" -or $key -eq "intro-en")) {
    $outBackdrop = Join-Path $OutputDir "office-tv.jpg"
    & ffmpeg -y -sseof -0.25 -i $outMp4 -frames:v 1 -q:v 3 $outBackdrop
    if ($LASTEXITCODE -eq 0 -and (Test-Path $outBackdrop)) {
      $officeBackdropReady = $true
      Write-Host "[OK] Xuat nen TV: $outBackdrop"
    }
  }

  $manifestClips[$key] = $true
}

$manifest = [ordered]@{
  clips = $manifestClips
  officeTvBackdrop = $officeBackdropReady
}
$manifestPath = Join-Path $OutputDir "manifest.json"
$manifest | ConvertTo-Json -Depth 4 | Set-Content -Path $manifestPath -Encoding UTF8
Write-Host "[DONE] Da cap nhat $manifestPath"
