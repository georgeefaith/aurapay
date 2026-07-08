#!/bin/bash
echo "Setting up pre-commit hooks..."

if [ ! -d ".git" ]; then
  echo "Error: .git directory not found. Please run this script from the project root."
  exit 1
fi

HOOK_FILE=".git/hooks/pre-commit"

cat << 'EOF' > "$HOOK_FILE"
#!/bin/bash
echo "Running pre-commit checks..."

# Check for Stellar secret keys (56-character base32 starting with S)
if git diff --cached | grep -E "[S][A-D]|[a-zA-Z0-9]{54}" | grep -E "^[S][A-Z2-7]{55}$" > /dev/null; then
  echo "❌ Error: Potential Stellar Secret Key detected in staged files!"
  echo "Please remove the secret key or exclude it from the commit."
  exit 1
fi

# General check for keywords
if git diff --cached | grep -iE "jwt_secret|private_key|api_key|admin_secret_key" | grep -v "example" | grep -v "test" > /dev/null; then
  echo "⚠️ Warning: Potential credentials variable name detected. Ensure no secrets are hardcoded."
fi

echo "✅ Pre-commit checks passed."
EOF

chmod +x "$HOOK_FILE"
echo "Hooks successfully configured!"
