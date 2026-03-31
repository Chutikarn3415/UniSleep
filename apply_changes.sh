#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────────────
# apply_changes.sh
# Copies all /tmp/*_new.* files to their correct UniSleep project locations.
# Also patches GoogleCalendarService.java with the freeBusyReader filter.
#
# Usage:  bash apply_changes.sh
# ─────────────────────────────────────────────────────────────────────────────

set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"

echo "=== UniSleep — applying changes from /tmp ==="

# ── Frontend files ────────────────────────────────────────────────────────────

echo "[1/7] authStore.ts"
cp /tmp/authStore_new.ts "$ROOT/frontend/src/store/authStore.ts"

echo "[2/7] useSync.ts"
cp /tmp/useSync_new.ts "$ROOT/frontend/src/hooks/useSync.ts"

echo "[3/7] useGoogleAuth.ts"
cp /tmp/useGoogleAuth_new.ts "$ROOT/frontend/src/hooks/useGoogleAuth.ts"

echo "[4/7] navigation/index.tsx"
cp /tmp/navigation_index_new.tsx "$ROOT/frontend/src/navigation/index.tsx"

echo "[5/7] demoData.ts"
cp /tmp/demoData_new.ts "$ROOT/frontend/src/data/demoData.ts"

echo "[6/7] ScheduleScreen.tsx"
cp /tmp/ScheduleScreen_new.tsx "$ROOT/frontend/src/screens/ScheduleScreen.tsx"

echo "[7/7] TodayScreen.tsx"
cp /tmp/TodayScreen_new.tsx "$ROOT/frontend/src/screens/TodayScreen.tsx"

# ── Backend patch: freeBusyReader filter ──────────────────────────────────────

GCS="$ROOT/backend/src/main/java/com/unisleep/service/GoogleCalendarService.java"

if [[ ! -f "$GCS" ]]; then
  echo "⚠️  GoogleCalendarService.java not found at expected path — skipping backend patch"
else
  # Check if patch already applied
  if grep -q "freeBusyReader" "$GCS"; then
    echo "[backend] freeBusyReader filter already present — skipping"
  else
    echo "[backend] Patching GoogleCalendarService.java with freeBusyReader filter..."
    # Insert the skip-check before the ids.add() line inside listAllCalendarIds
    # Uses a temp file to be safe on both GNU and BSD sed
    TMPFILE=$(mktemp)
    awk '
      /ids\.add\(entry\.getId\(\)\)/ && !patched {
        indent = $0
        # Preserve leading whitespace
        match($0, /^[[:space:]]*/)
        ws = substr($0, RSTART, RLENGTH)
        print ws "if (\"freeBusyReader\".equals(entry.getAccessRole())) {"
        print ws "    log.debug(\"Skipping freeBusyReader calendar: {}\", entry.getSummary());"
        print ws "    continue;"
        print ws "}"
        patched = 1
      }
      { print }
    ' "$GCS" > "$TMPFILE"
    mv "$TMPFILE" "$GCS"
    echo "[backend] ✓ Patch applied"
  fi
fi

# ── Summary ───────────────────────────────────────────────────────────────────

echo ""
echo "✅  All changes applied."
echo ""
echo "Next steps:"
echo "  1. Rebuild frontend:  cd frontend && npx expo start --clear"
echo "  2. Restart backend:   export \$(grep -v '^#' backend/.env | grep -v '^\$' | xargs) && nohup ./mvnw spring-boot:run > /tmp/backend.log 2>&1 &"
echo ""
