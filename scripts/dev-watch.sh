#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

PORT=3000
CHECK_INTERVAL=15
DEV_PID=""

log() {
  echo "[dev-watch $(date '+%H:%M:%S')] $*"
}

is_healthy() {
  curl -sf "http://localhost:${PORT}/" -o /dev/null 2>/dev/null
}

stop_dev() {
  if [[ -n "$DEV_PID" ]] && kill -0 "$DEV_PID" 2>/dev/null; then
    kill "$DEV_PID" 2>/dev/null || true
    wait "$DEV_PID" 2>/dev/null || true
  fi
  DEV_PID=""
}

start_dev() {
  stop_dev
  log "Starting dev server on :${PORT}…"
  npm run dev &
  DEV_PID=$!
}

wait_for_ready() {
  for _ in $(seq 1 60); do
    if is_healthy; then
      log "Ready at http://localhost:${PORT}"
      return 0
    fi
    if [[ -n "$DEV_PID" ]] && ! kill -0 "$DEV_PID" 2>/dev/null; then
      log "Dev process exited during startup"
      return 1
    fi
    sleep 1
  done
  log "Timed out waiting for dev server"
  return 1
}

restart_dev() {
  start_dev
  wait_for_ready || true
}

trap 'log "Stopping"; stop_dev; exit 0' INT TERM

pkill -f "next dev" 2>/dev/null || true
sleep 1

restart_dev

while true; do
  sleep "$CHECK_INTERVAL"
  if [[ -z "$DEV_PID" ]] || ! kill -0 "$DEV_PID" 2>/dev/null; then
    log "Dev process died — restarting"
    restart_dev
    continue
  fi
  if ! is_healthy; then
    log "Health check failed — restarting"
    restart_dev
  fi
done
