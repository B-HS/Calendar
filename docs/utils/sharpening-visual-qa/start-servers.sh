#!/bin/sh
# Starts the mock API (3988) and the Calendar Next dev server (3987), only when both ports are free.
# Leaves mock.pid / dev.pid next to this script. If a port is held by a process this script did not start, it fails and kills nothing.
QA_DIR="$(cd "$(dirname "$0")" && pwd)"
CALENDAR_REPO="${CALENDAR_REPO:-/Users/hyunseokbyun/development/Calendar}"
MOCK_PORT=3988
DEV_PORT=3987

is_alive() { [ -f "$1" ] && kill -0 "$(cat "$1")" 2>/dev/null; }

cd "$QA_DIR" || exit 1

if is_alive mock.pid; then
    echo "mock already running pid=$(cat mock.pid)"
else
    if lsof -iTCP:$MOCK_PORT -sTCP:LISTEN -P -n >/dev/null 2>&1; then
        echo "port $MOCK_PORT is taken by another process; not starting mock" >&2
        lsof -iTCP:$MOCK_PORT -sTCP:LISTEN -P -n >&2
        exit 1
    fi
    if lsof -iTCP:$DEV_PORT -sTCP:LISTEN -P -n >/dev/null 2>&1 && ! is_alive dev.pid; then
        echo "port $DEV_PORT is taken by another process; not starting anything" >&2
        lsof -iTCP:$DEV_PORT -sTCP:LISTEN -P -n >&2
        exit 1
    fi
    nohup bun mock-api.ts > mock.log 2>&1 &
    echo $! > mock.pid
    echo "mock started pid=$(cat mock.pid)"
fi

if is_alive dev.pid; then
    echo "dev already running pid=$(cat dev.pid)"
else
    if lsof -iTCP:$DEV_PORT -sTCP:LISTEN -P -n >/dev/null 2>&1; then
        echo "port $DEV_PORT is taken by another process; not starting dev" >&2
        lsof -iTCP:$DEV_PORT -sTCP:LISTEN -P -n >&2
        exit 1
    fi
    rm -f dev.log
    cd "$CALENDAR_REPO" || exit 1
    API_URL=http://localhost:$MOCK_PORT NEXT_PUBLIC_API_URL=http://localhost:$MOCK_PORT NEXT_TELEMETRY_DISABLED=1 nohup node_modules/.bin/next dev -p $DEV_PORT -H localhost > "$QA_DIR/dev.log" 2>&1 &
    echo $! > "$QA_DIR/dev.pid"
    cd "$QA_DIR" || exit 1
    echo "dev started pid=$(cat dev.pid)"
fi

i=0
until curl -s -o /dev/null "http://localhost:$MOCK_PORT/__mock/health"; do
    i=$((i + 1)); [ $i -gt 40 ] && { echo "mock not ready (see mock.log)" >&2; exit 1; }; /bin/sleep 0.25
done
echo "mock ready: $(curl -s http://localhost:$MOCK_PORT/__mock/health)"

i=0
until grep -q "Ready in" dev.log 2>/dev/null; do
    i=$((i + 1)); [ $i -gt 240 ] && { echo "dev not ready (see dev.log)" >&2; exit 1; }; /bin/sleep 0.5
done
echo "dev ready: $(grep -m1 'Ready in' dev.log)"
