#!/usr/bin/env bash
# One CI entry point for every product (S-2). GitHub Actions and your machine run the same thing:
#   scripts/ci.sh <website|backoffice|seatoo-app|partner-app|platform> [format|lint|test|contract|build|smoke|all]
set -euo pipefail
cd "$(dirname "$0")/.."

product="${1:?usage: scripts/ci.sh <product> [stage]}"
stage="${2:-all}"
STAGES=(format lint test contract build smoke)

WEBSITE_PATHS=("apps/web/src/app/(website)" "apps/web/src/app/(account)" "apps/web/src/app/(partner-links)" apps/web/src/components/website apps/web/src/components/booking apps/web/src/components/account apps/web/src/components/partner-links)
BACKOFFICE_PATHS=("apps/web/src/app/(backoffice)" apps/web/src/components/backoffice)
PLATFORM_TS=(packages/domain/src packages/server/src packages/design-tokens/src apps/web/src/app/api apps/web/src/lib apps/web/src/components/shared apps/web/src/app/layout.tsx apps/web/src/app/robots.ts apps/web/src/app/sitemap.ts apps/web/next.config.ts)
FLUTTER_PKGS=(packages/seatoo_api packages/design-tokens/dart)

step() { printf '\n\033[1m▶ %s · %s\033[0m\n' "$product" "$1"; }

contract_common() {
  npm run --silent check -w @seatoo/design-tokens
  local tmp; tmp=$(mktemp -t seatoo-api-types.XXXXXX).ts
  if ! npx openapi-typescript docs/api/openapi.yaml -o "$tmp" >/dev/null; then
    echo "docs/api/openapi.yaml could not be turned into types (see error above)"; exit 1
  fi
  if ! diff -q "$tmp" apps/web/src/lib/api-types.ts >/dev/null; then
    echo "apps/web/src/lib/api-types.ts is out of date with docs/api/openapi.yaml — run: npm run api:types"; exit 1
  fi
}

web_stage() {
  local project="$1"; shift
  local paths=("$@")
  case "$stage_now" in
    format)   npx prettier --check "${paths[@]}" ;;
    lint)     npx eslint "${paths[@]}" && npm run --silent typecheck -w @seatoo/web ;;
    test)     npx vitest run "${paths[@]}" ;;
    contract) contract_common && npm run --silent typecheck -w @seatoo/web ;;
    build)    npm run --silent build -w @seatoo/web || return 1
              node scripts/check-client-bundle.mjs ;;
    smoke)    [ -f apps/web/.next/BUILD_ID ] || npm run --silent build -w @seatoo/web
              npx playwright test --project="$project" ;;
  esac
}

flutter_stage() {
  local dir="$1"
  # pub get first: analysis_options.yaml includes flutter_lints and sets page_width 120,
  # which dart format cannot read until packages resolve (fresh CI checkouts).
  case "$stage_now" in
    format)   (cd "$dir" && flutter pub get >/dev/null && dart format --output=none --set-exit-if-changed lib test) ;;
    lint)     (cd "$dir" && flutter pub get >/dev/null && flutter analyze) ;;
    test)     (cd "$dir" && flutter test) ;;
    contract) npm run --silent check -w @seatoo/design-tokens
              (cd packages/seatoo_api && dart pub get >/dev/null && dart test)
              (cd "$dir" && flutter pub get >/dev/null && flutter analyze --no-fatal-infos) ;;
    build)    if [ -n "${ANDROID_HOME:-}${ANDROID_SDK_ROOT:-}" ]; then (cd "$dir" && flutter build apk --debug)
              elif [ "$(uname)" = "Darwin" ]; then (cd "$dir" && flutter build ios --simulator --debug)
              else echo "no Android SDK or Xcode on this machine"; exit 1; fi ;;
    smoke)    [ -d "$dir/test/flows" ] || { echo "$dir/test/flows/ is missing — every app needs flow tests"; exit 1; }
              (cd "$dir" && flutter test test/flows) ;;
  esac
}

platform_stage() {
  case "$stage_now" in
    format)   npx prettier --check "${PLATFORM_TS[@]}"
              for p in "${FLUTTER_PKGS[@]}"; do (cd "$p" && flutter pub get >/dev/null && dart format --output=none --set-exit-if-changed lib test); done ;;
    lint)     npx eslint "${PLATFORM_TS[@]}" packages/design-tokens/scripts
              npm run --silent typecheck -w @seatoo/domain -w @seatoo/server -w @seatoo/design-tokens
              (cd packages/seatoo_api && dart pub get >/dev/null && dart analyze --fatal-infos)
              (cd packages/design-tokens/dart && flutter pub get >/dev/null && flutter analyze) ;;
    test)     npx vitest run packages "apps/web/src/app/api" apps/web/src/lib apps/web/src/components/shared
              (cd packages/seatoo_api && dart test)
              (cd packages/design-tokens/dart && flutter test) ;;
    contract) npx redocly lint docs/api/openapi.yaml --format=summary
              contract_common ;;
    build)    npm run --silent build -w @seatoo/web || return 1
              node scripts/check-client-bundle.mjs ;;
    smoke)    [ -f apps/web/.next/BUILD_ID ] || npm run --silent build -w @seatoo/web
              npx playwright test --project=platform ;;
  esac
}

run() {
  stage_now="$1"; step "$stage_now"
  case "$product" in
    website)     web_stage website "${WEBSITE_PATHS[@]}" ;;
    backoffice)  web_stage backoffice "${BACKOFFICE_PATHS[@]}" ;;
    seatoo-app)  flutter_stage apps/seatoo_app ;;
    partner-app) flutter_stage apps/partner_app ;;
    platform)    platform_stage ;;
    *) echo "unknown product: $product"; exit 2 ;;
  esac
}

if [ "$stage" = all ]; then for s in "${STAGES[@]}"; do run "$s"; done; else run "$stage"; fi
printf '\n\033[32m✔ %s %s passed\033[0m\n' "$product" "$stage"
