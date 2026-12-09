#!/usr/bin/env bash
# Pre-deploy gate (devops). Run before switching or promoting production:
#   npm run deploy:check            # full check, runs CI for all 5 products (~10 min)
#   npm run deploy:check -- --no-ci # quick check, skips CI (use only if CI just passed on this commit)
# Ends with READY (exit 0) or NOT READY (exit 1) and a list of what to fix.
set -uo pipefail
cd "$(dirname "$0")/.."

run_ci=1
[[ "${1:-}" == "--no-ci" ]] && run_ci=0
problems=()
ok() { printf '  \033[32m✔\033[0m %s\n' "$1"; }
bad() { printf '  \033[31m✘\033[0m %s\n' "$1"; problems+=("$1"); }

echo "▶ Git"
branch=$(git rev-parse --abbrev-ref HEAD)
[[ "$branch" == "main" ]] && ok "on main" || bad "on '$branch', production ships from main"
if [[ -z "$(git status --porcelain --untracked-files=no)" ]]; then ok "no uncommitted changes"; else bad "uncommitted changes (git status)"; fi
if git fetch -q origin main 2>/dev/null; then
  ahead=$(git rev-list --count origin/main..HEAD); behind=$(git rev-list --count HEAD..origin/main)
  if [[ "$ahead" == 0 && "$behind" == 0 ]]; then ok "in sync with origin/main"; else bad "not in sync with origin/main (ahead $ahead, behind $behind) — push or pull first"; fi
else
  bad "could not reach origin to compare"
fi
echo "  commit: $(git log -1 --format='%h %s')"

echo "▶ Launch blockers (docs/pm/BACKLOG.md, tickets GL-*)"
open_blockers=$(grep -E '^\| GL-[0-9]+ ' docs/pm/BACKLOG.md | grep -v '^| GL-6 ' | awk -F'|' '$(NF-1) !~ /^ *done/ {gsub(/^ +| +$/,"",$2); gsub(/^ +| +$/,"",$(NF-1)); print $2" (status: "$(NF-1)")"}')
if [[ -z "$open_blockers" ]]; then ok "all launch tickets done"; else
  while IFS= read -r b; do bad "open: $b — see docs/pm/BACKLOG.md"; done <<< "$open_blockers"
fi

echo "▶ Vercel config"
if node -e 'JSON.parse(require("fs").readFileSync("apps/web/vercel.json","utf8"))' 2>/dev/null; then ok "apps/web/vercel.json is valid"; else bad "apps/web/vercel.json is not valid JSON"; fi
missing_example=$(for v in NEXT_PUBLIC_APP_URL DATABASE_URL CRON_SECRET SEATOO_GUEST_KEY_SECRET STRIPE_SECRET_KEY STRIPE_WEBHOOK_SECRET RESEND_API_KEY; do grep -q "^$v=" apps/web/.env.example || echo "$v"; done)
[[ -z "$missing_example" ]] && ok "required env names listed in apps/web/.env.example (values are set in Vercel by the owner)" || bad "missing in .env.example: $missing_example"

if [[ $run_ci == 1 ]]; then
  echo "▶ CI (all 5 products — takes a while)"
  logdir=$(mktemp -d)
  for p in platform website backoffice seatoo-app partner-app; do
    if scripts/ci.sh "$p" > "$logdir/$p.log" 2>&1; then ok "ci:$p"; else bad "ci:$p failed — see $logdir/$p.log"; fi
  done
else
  echo "▶ CI skipped (--no-ci)"
fi

echo
if [[ ${#problems[@]} == 0 ]]; then printf '\033[32mREADY\033[0m — safe to deploy this commit.\n'; exit 0; fi
printf '\033[31mNOT READY\033[0m — fix %d item(s) above first.\n' "${#problems[@]}"; exit 1
