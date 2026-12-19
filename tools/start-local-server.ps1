param([switch]$Foreground)

$root = Split-Path -Parent $PSScriptRoot
$server = Join-Path $root 'server\server.mjs'

# The bundled Node is used when it is there; otherwise whatever node is on
# the PATH will do — the server only uses the standard library.
$bundled = Get-ChildItem (Join-Path $root 'tools\node24') -Directory -ErrorAction SilentlyContinue |
  Where-Object { $_.Name -like 'node-v*-win-x64' } |
  ForEach-Object { Join-Path $_.FullName 'node.exe' } |
  Where-Object { Test-Path $_ } |
  Select-Object -First 1
$node = if ($bundled) { $bundled } else {
  $found = Get-Command node -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
  if (-not $found) { throw 'node not found on PATH' }
  $found.Source
}

if ($Foreground) {
  & $node $server
  exit $LASTEXITCODE
}

# Anything launched from an agent shell gets reaped after roughly ten
# minutes of idling, even when created outside its job object via WMI.
# This branch is therefore only a quick local check. For a session that
# must stay up, double-click start-server.cmd: that process belongs to the
# user's desktop, not to the agent session, and is never reaped.
# WMI starts node.exe directly, with no cmd /c wrapper, so there is no
# console to receive a stray CTRL_C; --detached is a second guard.
$cmd = '"{0}" "{1}" --detached' -f $node, $server
$created = Invoke-CimMethod -ClassName Win32_Process -MethodName Create `
  -Arguments @{ CommandLine = $cmd; CurrentDirectory = $root }
Write-Output ("server pid=" + $created.ProcessId)
Start-Sleep -Seconds 3

foreach ($u in @('http://localhost:4173/', 'http://localhost:4173/api/catalog',
                 'http://localhost:4173/api/access/mirror',
                 'http://localhost:4173/courseware/mirror')) {
  try {
    $r = Invoke-WebRequest -Uri $u -UseBasicParsing -TimeoutSec 25
    Write-Output ("{0} -> {1} len={2} type={3}" -f $u, $r.StatusCode, $r.RawContentLength, $r.Headers['Content-Type'])
  } catch {
    Write-Output ("{0} -> ERR {1}" -f $u, $_.Exception.Response.StatusCode.value__)
  }
}

# The launch handshake is a POST that the live site only accepts when it
# carries the front-end's own Origin and X-Requested-With: studio header.
try {
  $body = '{"tabId":"local-check"}'
  $r = Invoke-WebRequest -Uri 'http://localhost:4173/api/launch/mirror' -Method POST `
    -ContentType 'application/json' -Body $body -UseBasicParsing -TimeoutSec 25 `
    -Headers @{ 'X-Requested-With' = 'studio'; Origin = 'http://localhost:4173' }
  Write-Output ("launch handshake -> {0} len={1}" -f $r.StatusCode, $r.RawContentLength)
} catch {
  Write-Output ("launch handshake -> ERR {0}" -f $_.Exception.Response.StatusCode.value__)
}
