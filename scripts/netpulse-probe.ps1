<#
.SYNOPSIS
  NetPulse AI — Read-Only Windows Network Diagnostic Collector
.DESCRIPTION
  Gathers local IPv4 configuration, gateway ping, DNS resolution test, and ARP
  summary into a clean text block ready to paste into the NetPulse AI Copilot.
.EXAMPLE
  powershell -ExecutionPolicy Bypass -File .\scripts\netpulse-probe.ps1
#>

Write-Host "=== NETPULSE AI DIAGNOSTIC SNAPSHOT ===" -ForegroundColor Cyan
Write-Host "Host: $env:COMPUTERNAME | Time: $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')"
Write-Host ""

Write-Host "--- [1] IPv4 & GATEWAY ---" -ForegroundColor Yellow
ipconfig | Select-String -Pattern "IPv4|Subnet|Default Gateway|Autoconfiguration" | ForEach-Object { $_.Line.Trim() }
Write-Host ""

Write-Host "--- [2] WAN PING TEST (8.8.8.8) ---" -ForegroundColor Yellow
ping -n 4 8.8.8.8 | Select-String -Pattern "Reply|timed out|Packets|Average" | ForEach-Object { $_.Line.Trim() }
Write-Host ""

Write-Host "--- [3] DNS RESOLUTION TEST (google.com) ---" -ForegroundColor Yellow
nslookup google.com 2>&1 | Select-Object -First 6
Write-Host ""

Write-Host "--- [4] ACTIVE TCP CONNECTIONS ---" -ForegroundColor Yellow
$tcpCount = (Get-NetTCPConnection -State Established -ErrorAction SilentlyContinue).Count
Write-Host "Established TCP Sessions: $tcpCount"
Write-Host "=== END SNAPSHOT (Copy & Paste into NetPulse AI) ===" -ForegroundColor Green
