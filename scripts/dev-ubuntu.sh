#!/usr/bin/env bash

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

if [ -x "$HOME/.local/bin/node" ]; then
  export PATH="$HOME/.local/bin:$PATH"
fi

echo "Starting LinkSecure for local development"

if ! command -v node >/dev/null 2>&1 || ! command -v npm >/dev/null 2>&1; then
  echo "[ERROR] Install Node.js 20+ (including npm) and ensure both are on PATH." >&2
  exit 1
fi

NODE_MAJOR="$(node -p 'Number(process.versions.node.split(".")[0])')"
if [ "$NODE_MAJOR" -lt 20 ]; then
  echo "[ERROR] Node.js 20 or newer is required (found $(node --version))." >&2
  exit 1
fi

if [ ! -f ".env.example" ]; then
  echo "[ERROR] Root .env.example is missing." >&2
  exit 1
fi

if [ ! -d "client/node_modules" ] || [ ! -d "server/node_modules" ]; then
  echo "[INFO] Installing dependencies from lockfiles..."
  npm run install:all
fi

port_is_open() {
  node -e 'const net = require("node:net"); const socket = net.connect(Number(process.argv[1]), "127.0.0.1"); socket.once("connect", () => { socket.destroy(); process.exit(0); }); socket.once("error", () => process.exit(1));' "$1" >/dev/null 2>&1
}

for port in 5000 8080; do
  if port_is_open "$port"; then
    echo "[ERROR] Port $port is already in use. Stop that process before starting LinkSecure." >&2
    exit 1
  fi
done

echo "[INFO] Building backend..."
npm --prefix server run build

BACKEND_PID=""
FRONTEND_PID=""

cleanup() {
  local exit_code=$?
  trap - EXIT INT TERM
  echo
  echo "[INFO] Stopping LinkSecure..."
  if [ -n "$FRONTEND_PID" ] && kill -0 "$FRONTEND_PID" 2>/dev/null; then
    kill "$FRONTEND_PID" 2>/dev/null || true
  fi
  if [ -n "$BACKEND_PID" ] && kill -0 "$BACKEND_PID" 2>/dev/null; then
    kill "$BACKEND_PID" 2>/dev/null || true
  fi
  [ -z "$FRONTEND_PID" ] || wait "$FRONTEND_PID" 2>/dev/null || true
  [ -z "$BACKEND_PID" ] || wait "$BACKEND_PID" 2>/dev/null || true
  exit "$exit_code"
}

trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

npm --prefix server run dev:local &
BACKEND_PID=$!
npm --prefix client run dev -- --host 127.0.0.1 &
FRONTEND_PID=$!

backend_ready() {
  node -e 'fetch("http://127.0.0.1:5000/api/health").then(async (r) => { const data = await r.json(); process.exit(r.ok && data.dependencies?.database?.status === "CONNECTED" ? 0 : 1); }).catch(() => process.exit(1));' >/dev/null 2>&1
}

frontend_ready() {
  node -e 'fetch("http://127.0.0.1:8080/").then((r) => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1));' >/dev/null 2>&1
}

echo "[INFO] Waiting for frontend and MongoDB-backed API..."
for _ in $(seq 1 60); do
  if backend_ready && frontend_ready; then
    echo "[INFO] MongoDB:  connected (temporary local development database)"
    echo "[INFO] Backend:  http://127.0.0.1:5000"
    echo "[INFO] Frontend: http://127.0.0.1:8080"
    break
  fi
  if ! kill -0 "$BACKEND_PID" 2>/dev/null || ! kill -0 "$FRONTEND_PID" 2>/dev/null; then
    echo "[ERROR] A service exited before becoming ready. Check the output above." >&2
    exit 1
  fi
  sleep 1
done

if ! backend_ready || ! frontend_ready; then
  echo "[ERROR] Services did not become ready within 60 seconds." >&2
  exit 1
fi

wait -n "$BACKEND_PID" "$FRONTEND_PID"
