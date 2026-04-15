$ErrorActionPreference = "Stop"
$logPath = "C:\Users\Arthu\Desktop\Gold Hand\.runtime\start-web-standalone.log"

New-Item -ItemType Directory -Force "C:\Users\Arthu\Desktop\Gold Hand\.runtime" | Out-Null
Start-Transcript -Path $logPath -Append | Out-Null

try {
  Set-Location "C:\Users\Arthu\Desktop\Gold Hand\apps\web"
  & "C:\Program Files\nodejs\node.exe" ".next/standalone/apps/web/server.js"
}
catch {
  Write-Error $_
  throw
}
finally {
  Stop-Transcript | Out-Null
}
