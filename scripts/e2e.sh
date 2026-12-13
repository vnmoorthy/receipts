#!/usr/bin/env bash
# End-to-end proof that the learning loop works against the live stack (Notte + OpenAI + traceroot + smol).
# Requires ./run.sh to be running. Usage: scripts/e2e.sh [seed-for-run-2]
set -euo pipefail
B="${RECEIPTS_URL:-http://localhost:8787}"; J='content-type: application/json'; SEED="${1:-7}"
wait_run() {
  for _ in $(seq 1 90); do
    S=$(curl -s "$B/api/state" | python3 -c "import json,sys;print(json.load(sys.stdin)['runs'][-1]['status'])")
    case "$S" in verified|unverified|failed) break;; esac; sleep 3
  done
  curl -s "$B/api/state" | python3 -c "
import json,sys;r=json.load(sys.stdin)['runs'][-1]
print(f\"  {r['brand']} seed={r['seed']} rules={'on' if r['use_rules'] else 'off'} steps={r['metrics']['steps']} cost=\${r['metrics']['cost_usd']}\")
print(f\"  agent claimed: {r.get('claim')}\")
print(f\"  auditor ({(r.get('audit') or {}).get('backend')}): {(r.get('audit') or {}).get('status')}  →  {r['status'].upper()}\")"
}
curl -s -XPOST "$B/api/reset" -H "$J" -d '{"hard":true}' >/dev/null
echo "▶ Run 1 — no rules";  curl -s -XPOST "$B/api/run" -H "$J" -d '{"use_rules":false}' >/dev/null; wait_run
echo "▶ Learn from trace";  curl -s -XPOST "$B/api/learn" -H "$J" -d '{}' | python3 -c "import json,sys;[print('  +',r['name'],'(spans',', '.join(r['source_spans'][:2]),')') for r in json.load(sys.stdin)]"
echo "▶ Re-skin portal with seed $SEED"; curl -s -XPOST "$B/api/seed" -H "$J" -d "{\"seed\":$SEED}" >/dev/null; curl -s -XPOST "$B/api/reset" -H "$J" -d '{}' >/dev/null
echo "▶ Run 2 — with learned rules"; curl -s -XPOST "$B/api/run" -H "$J" -d '{"use_rules":true}' >/dev/null; wait_run
