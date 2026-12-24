#!/bin/bash
set -e
cd "$(dirname "$0")/.."
export PATH="$HOME/.local/opt/dashboard-node/bin:$PATH"
DAYBOOK_DB=dev.sqlite .venv/bin/python -m uvicorn backend.main:app --port 8001 --reload --reload-dir backend &
server=$!
trap 'kill "$server" 2>/dev/null || true' EXIT
cd frontend
npm run dev
