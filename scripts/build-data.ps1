param(
    [string]$OutputPath = "data/quests.json"
)

$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $PSScriptRoot
$destination = Join-Path $root $OutputPath
$destinationDir = Split-Path -Parent $destination
$scriptDestination = Join-Path $destinationDir "quests.js"

if (-not (Test-Path $destinationDir)) {
    New-Item -ItemType Directory -Path $destinationDir | Out-Null
}

$sourceUrl = "https://raw.githubusercontent.com/Ignacio9172/spreadsheet_totk_json/main/spreadsheet_totk.json"
$payload = Invoke-RestMethod -Uri $sourceUrl

if (-not $payload.'Adventure Log') {
    throw "Adventure Log data was not found in the source payload."
}

function Get-RegionFromLocation {
    param([string]$Location)

    if ([string]::IsNullOrWhiteSpace($Location)) {
        return "Unknown"
    }

    $segments = $Location -split ","
    $candidate = $segments[-1].Trim()

    if ([string]::IsNullOrWhiteSpace($candidate)) {
        return "Unknown"
    }

    return $candidate
}

$quests = foreach ($entry in $payload.'Adventure Log') {
    if ([string]::IsNullOrWhiteSpace($entry.Name) -or [string]::IsNullOrWhiteSpace($entry.Type)) {
        continue
    }

    $sortValue = $entry.'Menu Order'
    if ($null -eq $sortValue -or $sortValue -eq "") {
        $sortValue = $entry.SortIndex
    }

    [PSCustomObject]@{
        id = if ($entry.ID) { [string]$entry.ID } else { ($entry.Name -replace "[^a-zA-Z0-9]+", "-").Trim("-").ToLowerInvariant() }
        name = [string]$entry.Name
        type = [string]$entry.Type
        questGiver = [string]$entry.Giver
        location = [string]$entry.Location
        region = Get-RegionFromLocation -Location ([string]$entry.Location)
        description = [string]$entry.'Caption Start'
        shrine = [string]$entry.Shrine
        sortOrder = if ($null -ne $sortValue -and $sortValue -ne "") { [int]$sortValue } else { 9999 }
    }
}

$sorted = $quests |
    Sort-Object @{ Expression = 'type'; Ascending = $true }, @{ Expression = 'sortOrder'; Ascending = $true }, @{ Expression = 'name'; Ascending = $true }

$json = $sorted | ConvertTo-Json -Depth 3
Set-Content -Path $destination -Value $json -Encoding utf8
Set-Content -Path $scriptDestination -Value ("window.__QUESTS__ = " + $json + ";") -Encoding utf8

$counts = $sorted | Group-Object type | Sort-Object Name | ForEach-Object {
    "{0}: {1}" -f $_.Name, $_.Count
}

Write-Output "Wrote $($sorted.Count) quests to $destination"
Write-Output "Wrote browser data to $scriptDestination"
Write-Output $counts