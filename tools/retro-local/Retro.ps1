#requires -Version 7.4
[CmdletBinding()]
param(
    [ValidateSet('Setup','Start','Stop')][string]$Action = 'Setup',
    [string]$Pc, [string]$Phone
)
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true
if (!$IsWindows) { throw 'Run on Windows with Docker Desktop Linux containers.' }
$work = Join-Path $env:LOCALAPPDATA 'Retro111-Isolated'
$builder = Join-Path $PSScriptRoot 'prepare.mjs'
if ($env:DOCKER_HOST -or $env:SUPABASE_ACCESS_TOKEN -or $env:SUPABASE_DB_PASSWORD -or
    $env:SUPABASE_SERVICE_ROLE_KEY -or $env:SUPABASE_URL -or $env:RETRO_LOCAL_ANON) {
    throw 'Open a clean local shell without cloud credentials or Docker overrides.'
}
if ((docker context inspect --format '{{.Endpoints.docker.Host}}') -notlike 'npipe://*') {
    throw 'Use a local Docker Desktop context.'
}
if ($Action -eq 'Setup') {
    if (Test-Path $work) { throw "Existing workspace. Use Start or review $work first." }
    if ($Pc -notmatch '^[0-9.]+$' -or $Phone -notmatch '^[0-9.]+$') { throw 'Specify -Pc and -Phone IPv4 addresses.' }
    New-Item -ItemType Directory -Path $work | Out-Null
}
Push-Location $work
try {
    if ($Action -eq 'Setup') {
        supabase init
        Invoke-WebRequest 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.57.4/dist/umd/supabase.min.js' -OutFile sdk.js
        $priorCA = $env:CAROOT
        try {
            $env:CAROOT = (New-Item -ItemType Directory -Path test-ca).FullName
            mkcert -cert-file site.pem -key-file site-key.pem $Pc
        } finally { $env:CAROOT = $priorCA }
        Write-Host 'Enter the private staging password at the Caddy prompt. Save it in your password manager.'
        caddy hash-password | Set-Content password.hash -Encoding ascii
        node $builder $work $Pc $Phone
        @{ pc=$Pc; phone=$Phone } | ConvertTo-Json | Set-Content devices.json
        Write-Host 'Setup prepared. No listeners started.'
        return
    }
    if ((Test-Path supabase/.temp/project-ref) -or (Test-Path .env) -or
        !(Select-String -Path supabase/config.toml -Pattern '^project_id = "retro111isolated"$' -Quiet)) {
        throw 'Unexpected or linked workspace.'
    }
    if ($Action -eq 'Stop') {
        if (Get-NetTCPConnection -State Listen -LocalPort 8443,8444 -ErrorAction SilentlyContinue) {
            throw 'Stop the foreground Caddy session first with Ctrl+C.'
        }
        supabase stop
        return
    }
    $devices = Get-Content devices.json -Raw | ConvertFrom-Json
    $Pc = $devices.pc
    $Phone = $devices.phone
    Get-NetIPAddress -IPAddress $Pc -AddressFamily IPv4 | Out-Null
    node $builder $work $Pc $Phone
    if (Get-NetTCPConnection -State Listen -LocalPort 54321,8443,8444 -ErrorAction SilentlyContinue) {
        throw 'Local ports occupied. Check the previous session.'
    }
    $assets = $null
    try {
        # Suppress the CLI status table containing local secrets.
        supabase start 1>$null
        $status = supabase status -o json | ConvertFrom-Json
        if ($status.API_URL -notin @('http://127.0.0.1:54321','http://localhost:54321') -or !$status.ANON_KEY) {
            throw 'Unexpected local API or missing local anon credential.'
        }
        $env:RETRO_LOCAL_ANON = $status.ANON_KEY
        $status = $null
        $assets = node $builder $work $Pc $Phone
        if ($assets -cnotmatch '^web-[a-zA-Z0-9]{6}$') { throw 'Unexpected web output.' }
        Remove-Item Env:RETRO_LOCAL_ANON
        caddy validate --config Caddyfile
        Write-Host "Verify local Studio and firewall. Phone $Phone only. Press Ctrl+C to stop."
        Write-Host "https://${Pc}:8443/retro-game-hub.html"
        caddy run --config Caddyfile
    } finally {
        Remove-Item Env:RETRO_LOCAL_ANON -ErrorAction SilentlyContinue
        supabase stop
        if ($assets -cmatch '^web-[a-zA-Z0-9]{6}$') {
            Remove-Item -LiteralPath (Join-Path $work $assets) -Recurse -Force
        }
    }
} finally {
    Pop-Location
}
