#!/bin/sh
# Restarts only the mock API (fresh in-memory state). The dev server keeps running.
QA_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$QA_DIR" || exit 1
if [ -f mock.pid ] && kill -0 "$(cat mock.pid)" 2>/dev/null; then kill "$(cat mock.pid)"; fi
rm -f mock.pid
/bin/sleep 0.5
if lsof -iTCP:3988 -sTCP:LISTEN -P -n >/dev/null 2>&1; then
    echo "port 3988 is taken by another process; not restarting mock" >&2
    exit 1
fi
nohup bun mock-api.ts > mock.log 2>&1 &
echo $! > mock.pid
i=0
until curl -s -o /dev/null "http://localhost:3988/__mock/health"; do
    i=$((i + 1)); [ $i -gt 40 ] && { echo "mock not ready" >&2; exit 1; }; /bin/sleep 0.25
done
echo "mock restarted pid=$(cat mock.pid): $(curl -s http://localhost:3988/__mock/health)"
