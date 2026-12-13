#!/usr/bin/env bash
# Receipts — one command to run everything.
#   ./run.sh            → starts a public Cloudflare tunnel (so Notte's cloud browser can reach the
#                          mock portals) + the API/dashboard on http://localhost:${PORT:-8787}
#   PUBLIC_URL=https://x.example ./run.sh   → use your own public URL instead of a quick tunnel
set -euo pipefail
cd "$(dirname "$0")"
PORT="${PORT:-8787}"
if [ -z "${PUBLIC_URL:-}" ]; then
  LOG="${TUNNEL_LOG:-/tmp/receipts-tunnel.log}"
  if ! grep -aq "trycloudflare.com" "$LOG" 2>/dev/null || ! pgrep -f "cloudflared tunnel.*localhost:$PORT" >/dev/null; then
    command -v cloudflared >/dev/null || { echo "Install cloudflared (brew install cloudflared) or set PUBLIC_URL"; exit 1; }
    nohup cloudflared tunnel --no-autoupdate --protocol http2 --url "http://localhost:$PORT" > "$LOG" 2>&1 &
    for _ in $(seq 1 40); do grep -aq "Registered tunnel" "$LOG" 2>/dev/null && break; sleep 0.5; done
  fi
  PUBLIC_URL=$(grep -ao 'https://[a-z0-9-]*\.trycloudflare\.com' "$LOG" | head -1)
fi
export PUBLIC_URL
echo "▶ Receipts dashboard: http://localhost:$PORT"
echo "▶ Public portal URL : $PUBLIC_URL/portal/  (bank: $PUBLIC_URL/bank/)"
cd backend
exec ../.venv/bin/uvicorn app:app --host 0.0.0.0 --port "$PORT"
