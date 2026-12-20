$ErrorActionPreference = 'Stop'

$root = $PSScriptRoot
$backend = Join-Path $root 'backend'
$frontend = Join-Path $root 'frontend'
$composeFile = Join-Path $backend 'docker-compose.yml'
$envFiles = @(
    (Join-Path $frontend '.env'),
    (Join-Path $backend 'gateway\.env'),
    (Join-Path $backend 'services\auth\.env'),
    (Join-Path $backend 'services\chat\.env'),
    (Join-Path $backend 'services\agent\.env'),
    (Join-Path $backend 'services\billing\.env')
)

foreach ($file in $envFiles) {
    if (-not (Test-Path $file)) {
        throw "Required configuration file is missing: $file"
    }
}

if (-not (Get-Command npm -ErrorAction SilentlyContinue)) {
    throw 'Node.js and npm are required.'
}
if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
    throw 'Docker Desktop and the Docker CLI are required to start Redis.'
}

$ports = @(5178, 6333, 8100, 8101, 8102, 8103, 8104)
foreach ($port in $ports) {
    if (Get-NetTCPConnection -State Listen -LocalPort $port -ErrorAction SilentlyContinue) {
        throw "Port $port is already in use. Stop that process before starting TaskForceAI."
    }
}

& docker compose -f $composeFile up -d redis qdrant
if ($LASTEXITCODE -ne 0) {
    throw 'Could not start Redis with Docker Compose.'
}

$apps = @(
    @{ Name = 'Auth'; Path = (Join-Path $backend 'services\auth') },
    @{ Name = 'Chat'; Path = (Join-Path $backend 'services\chat') },
    @{ Name = 'Agent'; Path = (Join-Path $backend 'services\agent') },
    @{ Name = 'Billing'; Path = (Join-Path $backend 'services\billing') },
    @{ Name = 'Gateway'; Path = (Join-Path $backend 'gateway') },
    @{ Name = 'Frontend'; Path = $frontend }
)

foreach ($app in $apps) {
    if (-not (Test-Path (Join-Path $app.Path 'node_modules'))) {
        throw "Dependencies are missing for $($app.Name). Run npm install in $($app.Path)."
    }

    Start-Process -FilePath 'powershell.exe' `
        -WorkingDirectory $app.Path `
        -ArgumentList @('-NoExit', '-Command', 'npm run dev') | Out-Null
}

$healthChecks = @(
    @{ Name = 'Qdrant'; Port = 6333; Url = 'http://127.0.0.1:6333/' },
    @{ Name = 'Gateway'; Port = 8100; Url = 'http://localhost:8100/' },
    @{ Name = 'Auth'; Port = 8101; Url = 'http://localhost:8101/' },
    @{ Name = 'Chat'; Port = 8102; Url = 'http://localhost:8102/' },
    @{ Name = 'Agent'; Port = 8103; Url = 'http://localhost:8103/' },
    @{ Name = 'Billing'; Port = 8104; Url = 'http://localhost:8104/' },
    @{ Name = 'Frontend'; Port = 5178; Url = 'http://localhost:5178/' }
)

foreach ($check in $healthChecks) {
    $ready = $false
    for ($attempt = 0; $attempt -lt 30; $attempt++) {
        try {
            $listener = Get-NetTCPConnection -State Listen -LocalPort $check.Port -ErrorAction SilentlyContinue |
                Select-Object -First 1
            if (-not $listener) {
                Start-Sleep -Seconds 1
                continue
            }

            $null = Invoke-WebRequest -UseBasicParsing -Uri $check.Url -TimeoutSec 2
            $ready = $true
            break
        } catch {
            Start-Sleep -Seconds 1
        }
    }

    if (-not $ready) {
        throw "$($check.Name) did not become ready at $($check.Url). Check its PowerShell window."
    }
}

Write-Output 'All TaskForceAI services are responding.'
Write-Output 'Open http://localhost:5178'
