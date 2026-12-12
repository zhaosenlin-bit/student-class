param(
  [string]$OutputPath = ""
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$source = Join-Path $root "custom\pe-form-coach"
$work = Join-Path $root "work\form-installer"
$stamp = Get-Date -Format "yyyyMMddHHmmss"
$stage = Join-Path $work ("build-" + $stamp)
$payloadRoot = Join-Path $stage "payload"
$packageRoot = Join-Path $stage "package"
$launcher = Join-Path $packageRoot "PoseCoach.exe"
$payload = Join-Path $packageRoot "payload.zip"
$sed = Join-Path $stage "installer.sed"
$target = if ($OutputPath) { [IO.Path]::GetFullPath($OutputPath) } else { Join-Path $root "work\form-installer\PoseCoach-Light-Setup-1.0.0.exe" }

New-Item -ItemType Directory -Force $payloadRoot | Out-Null
New-Item -ItemType Directory -Force $packageRoot | Out-Null
New-Item -ItemType Directory -Force (Split-Path -Parent $target) | Out-Null

Copy-Item -LiteralPath (Join-Path $source "index.html") -Destination $payloadRoot
Copy-Item -LiteralPath (Join-Path $source "app.css") -Destination $payloadRoot
Copy-Item -LiteralPath (Join-Path $source "app.js") -Destination $payloadRoot
Copy-Item -LiteralPath (Join-Path $source "NOTICE.txt") -Destination $payloadRoot
Copy-Item -LiteralPath (Join-Path $source "vendor") -Destination $payloadRoot -Recurse

Compress-Archive -Path (Join-Path $payloadRoot "*") -DestinationPath $payload -CompressionLevel Optimal

$csc = Join-Path $env:WINDIR "Microsoft.NET\Framework64\v4.0.30319\csc.exe"
& $csc /nologo /target:winexe /optimize+ "/out:$launcher" `
  /reference:System.dll `
  /reference:System.Core.dll `
  /reference:System.Drawing.dll `
  /reference:System.Windows.Forms.dll `
  /reference:System.IO.Compression.dll `
  /reference:System.IO.Compression.FileSystem.dll `
  (Join-Path $source "desktop\PoseCoachLauncher.cs")
if ($LASTEXITCODE -ne 0) { throw "Launcher compilation failed." }

if (Test-Path -LiteralPath $target) {
  $resolvedTarget = [IO.Path]::GetFullPath($target)
  $allowedRoot = [IO.Path]::GetFullPath((Join-Path $root "work\form-installer"))
  if (-not $resolvedTarget.StartsWith($allowedRoot, [StringComparison]::OrdinalIgnoreCase)) {
    throw "Refusing to replace an installer outside the form-installer work directory."
  }
  Remove-Item -LiteralPath $resolvedTarget -Force
}

$sedText = @"
[Version]
Class=IEXPRESS
SEDVersion=3
[Options]
PackagePurpose=InstallApp
ShowInstallProgramWindow=0
HideExtractAnimation=1
UseLongFileName=1
InsideCompressed=0
CAB_FixedSize=0
CAB_ResvCodeSigning=0
RebootMode=N
InstallPrompt=
DisplayLicense=
FinishMessage=
TargetName=$target
FriendlyName=Leqixiang Pose Coach
AppLaunched=PoseCoach.exe /install
PostInstallCmd=<None>
AdminQuietInstCmd=
UserQuietInstCmd=
SourceFiles=SourceFiles
[Strings]
FILE0="PoseCoach.exe"
FILE1="payload.zip"
[SourceFiles]
SourceFiles0=$packageRoot
[SourceFiles0]
%FILE0%=
%FILE1%=
"@
Set-Content -LiteralPath $sed -Value $sedText -Encoding ASCII

$iexpress = Join-Path $env:WINDIR "System32\iexpress.exe"
& $iexpress /N /Q $sed

$deadline = (Get-Date).AddMinutes(3)
while (-not (Test-Path -LiteralPath $target) -and (Get-Date) -lt $deadline) {
  Start-Sleep -Milliseconds 500
}
if (-not (Test-Path -LiteralPath $target)) {
  throw "IExpress did not produce the installer."
}

$file = Get-Item -LiteralPath $target
[pscustomobject]@{
  Installer = $file.FullName
  Megabytes = [math]::Round($file.Length / 1MB, 2)
  PayloadMegabytes = [math]::Round((Get-Item -LiteralPath $payload).Length / 1MB, 2)
  LauncherKilobytes = [math]::Round((Get-Item -LiteralPath $launcher).Length / 1KB, 1)
} | Format-List
