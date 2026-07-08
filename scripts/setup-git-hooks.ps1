Write-Host "Setting up pre-commit hooks for Windows..."

if (-not (Test-Path ".git")) {
    Write-Error "Error: .git directory not found. Please run this script from the project root."
    exit 1
}

$HookFile = ".git/hooks/pre-commit"

$HookContent = @"
#!/bin/bash
echo "Running pre-commit checks..."

if git diff --cached | grep -E "[S][A-D]|[a-zA-Z0-9]{54}" | grep -E "^[S][A-Z2-7]{55}$" > /dev/null; then
  echo "❌ Error: Potential Stellar Secret Key detected in staged files!"
  exit 1
fi

echo "✅ Pre-commit checks passed."
"@

Set-Content -Path $HookFile -Value $HookContent
Write-Host "Hooks successfully configured!"
