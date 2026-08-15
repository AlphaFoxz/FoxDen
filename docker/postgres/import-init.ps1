$ErrorActionPreference = "Stop"

$composeFile = Join-Path (Split-Path $PSScriptRoot -Parent) "docker-compose.yml"
$container = docker compose -f $composeFile ps -q postgres
if ([string]::IsNullOrWhiteSpace($container)) {
    throw "Postgres service is not running. Start it with: docker compose -f $composeFile up -d postgres"
}
$sql = Join-Path $PSScriptRoot "init\001_foxden_platform_mvp.sql"

if (-not (Test-Path -LiteralPath $sql)) {
    throw "Init SQL not found: $sql"
}

docker cp $sql "${container}:/tmp/001_foxden_platform_mvp.sql"
docker exec $container psql -v ON_ERROR_STOP=1 -U postgres -d foxden_platform -f /tmp/001_foxden_platform_mvp.sql
