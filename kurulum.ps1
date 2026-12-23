# Beyblade Live: yeni bilgisayara kurulum.
# KUR.bat çift tıklanınca çalışır. Tekrar çalıştırmak güvenlidir: kurulu olanı atlar, .env varsa dokunmaz.
$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

function Adim([string]$m) { Write-Host "`n==> $m" -ForegroundColor Cyan }
function Var([string]$c) { [bool](Get-Command $c -ErrorAction SilentlyContinue) }
function YoluYenile {
  $env:Path = [Environment]::GetEnvironmentVariable("Path", "Machine") + ";" + [Environment]::GetEnvironmentVariable("Path", "User")
}
function WingetKur([string]$id) {
  if (-not (Var winget)) { throw "winget bulunamadı. $id paketini elle kurup KUR.bat'ı tekrar çalıştır." }
  winget install --id $id -e --accept-source-agreements --accept-package-agreements
  YoluYenile
}

# Vite 8 ve node --env-file için Node.js 22+ gerekiyor.
Adim "Node.js"
if (-not (Var node)) { WingetKur "OpenJS.NodeJS.LTS" }
$nodeMajor = [int]((node -v).TrimStart("v").Split(".")[0])
if ($nodeMajor -lt 22) { throw "Node.js 22 veya üstü gerekli, bulunan: $(node -v). nodejs.org'dan LTS sürümünü kur." }
Write-Host "Node.js $(node -v) hazır"

# Redis ve PostgreSQL Docker'da çalışır (docker-compose.yml).
Adim "Docker Desktop"
if (-not (Var docker)) {
  WingetKur "Docker.DockerDesktop"
  Write-Host "`nDocker Desktop kuruldu. Bilgisayarı yeniden başlat, Docker Desktop'ı bir kez açıp ilk kurulumunu bitir," -ForegroundColor Yellow
  Write-Host "sonra KUR.bat'ı tekrar çalıştır. Kurulum kaldığı yerden devam eder." -ForegroundColor Yellow
  exit 0
}
Write-Host "Docker hazır"

Adim "Paketler (npm ci)"
npm ci
if ($LASTEXITCODE -ne 0) { throw "npm ci başarısız oldu; yukarıdaki hatayı kontrol et." }

Adim ".env"
if (Test-Path ".env") {
  Write-Host ".env zaten var, dokunulmadı."
} else {
  do { $kullanici = (Read-Host "Yayını açan TikTok kullanıcı adı (@ olmadan)").Trim().TrimStart("@") } while (-not $kullanici)
  # Veritabanı şifresi bu bilgisayara özel, rastgele üretilir.
  $sifre = -join ((48..57) + (65..90) + (97..122) | Get-Random -Count 24 | ForEach-Object { [char]$_ })
  $icerik = (Get-Content ".env.example" -Raw) -replace "degistir", $sifre -replace "(?m)^TIKTOK_USERNAME=.*$", "TIKTOK_USERNAME=$kullanici"
  [IO.File]::WriteAllText((Join-Path $PSScriptRoot ".env"), $icerik, (New-Object Text.UTF8Encoding $false))
  Write-Host ".env oluşturuldu (kullanıcı: $kullanici)"
}

Adim "Masaüstü kısayolu"
$kisayol = Join-Path ([Environment]::GetFolderPath("Desktop")) "Beyblade Yayın.lnk"
$s = (New-Object -ComObject WScript.Shell).CreateShortcut($kisayol)
$s.TargetPath = Join-Path $PSScriptRoot "BASLAT.bat"
$s.WorkingDirectory = $PSScriptRoot
$s.Save()
Write-Host "Masaüstüne 'Beyblade Yayın' kısayolu eklendi"

Write-Host "`nKurulum tamam. Yayın için masaüstündeki 'Beyblade Yayın' kısayoluna çift tıkla." -ForegroundColor Green
