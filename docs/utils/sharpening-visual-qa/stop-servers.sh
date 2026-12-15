#!/bin/sh
# Stops only the processes this harness started (pids in mock.pid / dev.pid and their descendants).
# Usage: sh stop-servers.sh [mock|dev]   (default: both)
QA_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$QA_DIR" || exit 1
TARGET="${1:-all}"

descendants() {
    for child in $(pgrep -P "$1"); do
        echo "$child"
        descendants "$child"
    done
}

stop_tree() {
    pid_file="$1"
    [ -f "$pid_file" ] || { echo "$pid_file missing"; return; }
    pid="$(cat "$pid_file")"
    if kill -0 "$pid" 2>/dev/null; then
        all="$(descendants "$pid")"
        kill "$pid" 2>/dev/null
        for extra in $all; do kill "$extra" 2>/dev/null; done
        echo "stopped $pid_file pid=$pid descendants=$(echo $all)"
    else
        echo "$pid_file pid=$pid not running"
    fi
    rm -f "$pid_file"
}

{ [ "$TARGET" = "all" ] || [ "$TARGET" = "mock" ]; } && stop_tree mock.pid
{ [ "$TARGET" = "all" ] || [ "$TARGET" = "dev" ]; } && stop_tree dev.pid
/bin/sleep 1
lsof -iTCP:3987 -iTCP:3988 -sTCP:LISTEN -P -n
echo "ports check done"
