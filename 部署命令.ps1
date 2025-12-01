# GitHub Pages Deployment Script
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$OutputEncoding = [System.Text.Encoding]::UTF8

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "GitHub Pages Deployment Script" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Check Git
Write-Host "[1/5] Checking Git installation..." -ForegroundColor Yellow
try {
    $gitVersion = git --version 2>&1
    Write-Host "Git installed: $gitVersion" -ForegroundColor Green
} catch {
    Write-Host "Error: Git not found. Please install Git first." -ForegroundColor Red
    Write-Host "Download: https://git-scm.com/download/win" -ForegroundColor Yellow
    Write-Host ""
    Read-Host "Press Enter to exit"
    exit 1
}
Write-Host ""

# Initialize Git
Write-Host "[2/5] Initializing Git repository..." -ForegroundColor Yellow
if (-not (Test-Path .git)) {
    git init
    Write-Host "Git repository initialized" -ForegroundColor Green
} else {
    Write-Host "Git repository already exists" -ForegroundColor Green
}
Write-Host ""

# Add remote
Write-Host "[3/5] Configuring remote repository..." -ForegroundColor Yellow
git remote remove origin 2>$null
git remote add origin https://github.com/lichris0580-cloud/OA.git
Write-Host "Remote added: https://github.com/lichris0580-cloud/OA.git" -ForegroundColor Green
Write-Host ""

# Add files
Write-Host "[4/5] Adding all files..." -ForegroundColor Yellow
git add .
Write-Host "Files added to staging area" -ForegroundColor Green
Write-Host ""

# Commit and push
Write-Host "[5/5] Committing and pushing code..." -ForegroundColor Yellow
$commitMsg = Read-Host "Enter commit message (press Enter for default)"
if ([string]::IsNullOrWhiteSpace($commitMsg)) {
    $commitMsg = "Initial commit: Document Editor System"
}

git commit -m $commitMsg
if ($LASTEXITCODE -ne 0) {
    Write-Host "Warning: Commit may have failed (no changes or already committed)" -ForegroundColor Yellow
}

git branch -M main
git push -u origin main

if ($LASTEXITCODE -eq 0) {
    Write-Host ""
    Write-Host "========================================" -ForegroundColor Green
    Write-Host "Code pushed successfully!" -ForegroundColor Green
    Write-Host ""
    Write-Host "Next steps:" -ForegroundColor Cyan
    Write-Host "1. Visit https://github.com/lichris0580-cloud/OA" -ForegroundColor White
    Write-Host "2. Go to Settings - Pages" -ForegroundColor White
    Write-Host "3. Select 'GitHub Actions' as Source" -ForegroundColor White
    Write-Host "4. Save and wait for auto deployment" -ForegroundColor White
    Write-Host ""
    Write-Host "Deployment URL: https://lichris0580-cloud.github.io/OA/" -ForegroundColor Cyan
    Write-Host "========================================" -ForegroundColor Green
} else {
    Write-Host ""
    Write-Host "========================================" -ForegroundColor Red
    Write-Host "Push failed! Possible reasons:" -ForegroundColor Red
    Write-Host "1. Need to configure Git user info" -ForegroundColor Yellow
    Write-Host "2. Need to configure GitHub authentication (SSH key or Personal Access Token)" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "Please follow these steps:" -ForegroundColor Cyan
    Write-Host "1. Configure user info:" -ForegroundColor White
    Write-Host "   git config --global user.name `"Your Name`"" -ForegroundColor Gray
    Write-Host "   git config --global user.email `"your.email@example.com`"" -ForegroundColor Gray
    Write-Host ""
    Write-Host "2. If using HTTPS, you may need to enter GitHub username and Personal Access Token" -ForegroundColor White
    Write-Host "   Get Token: https://github.com/settings/tokens" -ForegroundColor Gray
    Write-Host "========================================" -ForegroundColor Red
}
Write-Host ""
Read-Host "Press Enter to exit"

