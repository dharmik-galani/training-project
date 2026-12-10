#!/usr/bin/env bash
set -e

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "Starting ALGOX Backend on http://localhost:8000 ..."
(
  cd "$ROOT_DIR/backend"
  .venv/bin/uvicorn app.main:app --reload --port 8000
) &
BACKEND_PID=$!

echo "Starting ALGOX Frontend on http://localhost:3000 ..."
(
  cd "$ROOT_DIR/frontend"
  npm run dev
) &
FRONTEND_PID=$!

trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null || true" EXIT

echo ""
echo "ALGOX is starting up:"
echo "  Frontend: http://localhost:3000"
echo "  Backend API Docs: http://localhost:8000/docs"
echo "Press Ctrl+C to stop both servers."
echo ""

wait

