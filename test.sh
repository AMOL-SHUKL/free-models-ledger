#!/usr/bin/env bash
set -euo pipefail

REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$REPO_DIR"

# Validate JSON syntax integrity
jq empty snapshot.json
for hist in history/*.json; do
  [ -f "$hist" ] || continue
  jq empty "$hist"
done

# Enforce V1-V13 ledger, config, secret, symlink, and expiry checks
node scripts/verify-ledger.mjs --repo "$REPO_DIR"

# Run deterministic static analysis and AST scan
agent-verify snapshot.json LEDGER.md UPDATE.md CHANGELOG.md README.md test.sh scripts/sync-ledger.mjs scripts/verify-ledger.mjs
sg scan -c /.agents/skills/engineering/ast-grep/sgconfig.yml .

# Verify live /LEDGER.md symlink resolves to canonical ledger and matches repo LEDGER.md
[ -L /LEDGER.md ]
diff -u /LEDGER.md LEDGER.md

echo "ledger-audit: PASS"
