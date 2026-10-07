#!/usr/bin/env bash
# Production smoke test: every public section in both locales must answer
# with the expected status. Exits non-zero on any mismatch so the autopilot
# can use it as a pass/fail gate after a deploy.
#
#   pnpm smoke                                   # against production
#   BASE_URL=http://localhost:3000 pnpm smoke
set -uo pipefail

BASE_URL="${BASE_URL:-https://istanbul-guide-delta.vercel.app}"
SECTIONS=(events restaurants cafes museums landmarks guides hidden-gems get-featured privacy)

checks=("/ 307" "/sitemap.xml 200" "/robots.txt 200" "/en/admin 401")
for locale in en tr; do
  checks+=("/$locale 200")
  for section in "${SECTIONS[@]}"; do
    checks+=("/$locale/$section 200")
  done
done

failures=0
for check in "${checks[@]}"; do
  path="${check% *}"
  expected="${check##* }"
  actual=$(curl -s -o /dev/null -w "%{http_code}" --max-time 20 "$BASE_URL$path")
  if [[ "$actual" == "$expected" ]]; then
    printf "  ok    %s  %s\n" "$actual" "$path"
  else
    printf "  FAIL  %s  %s  (expected %s)\n" "$actual" "$path" "$expected"
    failures=$((failures + 1))
  fi
done

echo
if (( failures > 0 )); then
  echo "$failures of ${#checks[@]} checks failed against $BASE_URL"
  exit 1
fi
echo "All ${#checks[@]} checks passed against $BASE_URL"
