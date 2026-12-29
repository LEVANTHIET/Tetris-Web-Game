param(
    [switch]$SkipTests
)

[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$ErrorActionPreference = "Stop"

$projectRoot = $PSScriptRoot
$globalVerify = Join-Path $env:USERPROFILE ".gemini\config\skills\trust-pyramid\scripts\agy-verify.ps1"

if (Test-Path -LiteralPath $globalVerify) {
    & powershell -NoProfile -ExecutionPolicy Bypass -File $globalVerify -ProjectPath $projectRoot -Profile "web-js-ui" -SkipTests
    if ($LASTEXITCODE -ne 0) {
        exit $LASTEXITCODE
    }
} else {
    Write-Host "=== [STANDALONE VERIFIER] Checking: $projectRoot ===" -ForegroundColor Cyan
    $excludePattern = '(\\|/)(\.git|node_modules|dist|build|out)(\\|/|$)'
    $codeFiles = @(Get-ChildItem -Path $projectRoot -File -Recurse -ErrorAction SilentlyContinue | Where-Object {
        (@(".js", ".mjs", ".ts") -contains $_.Extension.ToLower()) -and ($_.FullName -notmatch $excludePattern)
    })
    $failed = $false
    foreach ($file in $codeFiles) {
        $relPath = $file.FullName.Substring($projectRoot.Length).TrimStart('\', '/') -replace '\\', '/'
        $lines = @(Get-Content -LiteralPath $file.FullName -Encoding UTF8)
        if ($lines.Count -gt 350) {
            Write-Host "[VI PHAM] File '$relPath' dai $($lines.Count) dong (> 350)." -ForegroundColor Red
            $failed = $true
        }
        for ($i = 0; $i -lt $lines.Count; $i++) {
            $line = [string]$lines[$i]
            if ($line -match '(//\s*eslint-disable|/\*\s*eslint-disable)') {
                Write-Host "[VI PHAM] Phat hien eslint-disable tai ${relPath}:$($i + 1)." -ForegroundColor Red
                $failed = $true
            }
            if ($relPath -match '^core/' -and ($line -match '\b(document|window)\.' -or $line -match 'from\s+[''"](?:\.\./)*ui/')) {
                Write-Host "[VI PHAM] Tang core/ cham DOM hoac import ui/ tai ${relPath}:$($i + 1)." -ForegroundColor Red
                $failed = $true
            }
        }
    }
    if ($failed) {
        exit 1
    }
    Write-Host "[PASS] Kiem dinh doc lap dat chuan!" -ForegroundColor Green
}

if (-not $SkipTests) {
    $testsDir = Join-Path $projectRoot "tests"
    if (Test-Path -LiteralPath $testsDir) {
        $testFiles = @(Get-ChildItem -Path $testsDir -Filter "*.test.mjs" -File -Recurse | Select-Object -ExpandProperty FullName)
        if ($testFiles.Count -gt 0) {
            Write-Host "-> Dang chay kiem thu tu dong Node.js ($($testFiles.Count) file)..." -ForegroundColor DarkCyan
            & node --test @testFiles
            if ($LASTEXITCODE -ne 0) {
                Write-Host "[FAILED] Kiem thu Node.js that bai!" -ForegroundColor Red
                exit 1
            }
        }
    }
}

Write-Host "[PASS] verify.ps1 hoan tat!" -ForegroundColor Green
exit 0
