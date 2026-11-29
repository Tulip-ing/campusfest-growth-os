[CmdletBinding()]
param([Parameter(Mandatory)][string]$CsvDirectory)
$ErrorActionPreference = 'Stop'
if (-not $env:DATABASE_URL) { throw 'Set DATABASE_URL privately in the current PowerShell session.' }
if (-not (Get-Command psql -ErrorAction SilentlyContinue)) { throw 'psql is required for the private CSV import.' }
$names = 'read_me','field_guide','event','targets','campaigns','people','daily_marketing','interest_engagement','registrations','registration_history','check_ins'
$resolved = (Resolve-Path -LiteralPath $CsvDirectory).Path
if ($resolved -match "['\r\n]") { throw 'The CSV directory must not contain apostrophes or line breaks.' }
$commands = foreach ($name in $names) {
    $file = (Resolve-Path -LiteralPath (Join-Path $resolved "$name.csv")).Path.Replace('\','/')
    "\copy hist.$name from '$file' with (format csv, header true)"
}
$checks = Get-Content (Join-Path $PSScriptRoot '../supabase/verify/verify_historical.sql') -Raw
$script = @(
    'begin;'
    'lock table hist.people in access exclusive mode;'
    "do " + '$$' + " begin if exists (select from hist.people) then raise exception 'Import refused: historical rows already exist'; end if; end " + '$$;'
    $commands
    ('create temporary table import_verification as ' + $checks)
    "do " + '$$' + " begin if exists (select from import_verification where result <> 'PASS') then raise exception 'Historical verification failed'; end if; end " + '$$;'
    'select * from import_verification;'
    'commit;'
)
$env:PGCONNECT_TIMEOUT = '15'
$script -join [Environment]::NewLine | & psql $env:DATABASE_URL -X -v ON_ERROR_STOP=1 -f -
if ($LASTEXITCODE -ne 0) { throw 'Import failed and the transaction was rolled back.' }
