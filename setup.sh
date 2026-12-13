#!/usr/bin/env bash
# One-time setup: Python deps (uv), frontend build (pnpm), env file.
set -euo pipefail
cd "$(dirname "$0")"
command -v uv >/dev/null || { echo "Install uv: curl -LsSf https://astral.sh/uv/install.sh | sh"; exit 1; }
uv venv -q --python 3.12 .venv
uv pip install -q --python .venv -r backend/requirements.txt
(cd frontend && (command -v pnpm >/dev/null && pnpm install && pnpm build) || (npm install && npm run build))
[ -f .env ] || cp .env.example .env
echo "✔ Setup done. Fill in .env, then: ./run.sh"
