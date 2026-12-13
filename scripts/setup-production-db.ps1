<#
.SYNOPSIS
  Prepares a hosted database: applies migrations, creates the admin and adds demo events.

.DESCRIPTION
  Run from anywhere after "npm ci" in backend/. The connection string and admin password are
  typed at hidden prompts, held only for the duration of this script and never written to disk.
  It is safe to run again: existing migrations, admin and demo events are left as they are.
#>
param(
  [securestring] $DirectUrl,
  [securestring] $AdminPassword,
  [string] $AdminEmail,
  [string] $AdminName = 'Admin',
  [switch] $SkipDemoEvents,
  # Skips the confirmation question
  [switch] $Yes
)

$ErrorActionPreference = 'Stop'
if (-not $DirectUrl) { $DirectUrl = Read-Host 'Database connection string (direct, not pooled)' -AsSecureString }
if (-not $AdminEmail) { $AdminEmail = Read-Host 'Admin email' }
if (-not $AdminPassword) { $AdminPassword = Read-Host 'Admin password (8 to 72 characters)' -AsSecureString }

function Get-PlainText([securestring] $Secret) {
  [System.Net.NetworkCredential]::new('', $Secret).Password
}

$url = Get-PlainText $DirectUrl
if ($url -notmatch '^postgres(ql)?://[^@]+@([^/?:]+)(:\d+)?/([^?]+)') {
  throw 'That is not a postgresql:// connection string.'
}
$target = "database '$($Matches[4])' on $($Matches[2])"
if ($Matches[2] -like '*-pooler*') {
  throw 'That is the pooled connection string. Use the direct one (no "-pooler" in the host).'
}
if (-not $Yes -and (Read-Host "Set up $target ? Type yes to continue") -ne 'yes') {
  throw 'Cancelled.'
}

# Variables set here take priority over the local .env file, so nothing local is used
$values = @{
  DATABASE_URL   = $url
  ADMIN_NAME     = $AdminName
  ADMIN_EMAIL    = $AdminEmail
  ADMIN_PASSWORD = Get-PlainText $AdminPassword
  # Required by the configuration check; seeding never signs a token with it
  JWT_SECRET     = [guid]::NewGuid().ToString('N') + [guid]::NewGuid().ToString('N')
}
$previous = @{}
foreach ($name in $values.Keys) {
  $previous[$name] = [Environment]::GetEnvironmentVariable($name)
  [Environment]::SetEnvironmentVariable($name, $values[$name])
}

Push-Location (Join-Path $PSScriptRoot '..\backend')
try {
  $steps = @('db:generate', 'db:migrate:deploy', 'seed:admin')
  if (-not $SkipDemoEvents) { $steps += 'seed:demo' }
  foreach ($step in $steps) {
    npm run $step
    if ($LASTEXITCODE -ne 0) { throw "npm run $step failed" }
  }
  Write-Host "Done: $target is ready."
}
finally {
  Pop-Location
  foreach ($name in $values.Keys) { [Environment]::SetEnvironmentVariable($name, $previous[$name]) }
}
