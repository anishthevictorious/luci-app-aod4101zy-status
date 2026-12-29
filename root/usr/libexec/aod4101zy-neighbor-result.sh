#!/bin/sh
# /usr/libexec/aod4101zy-neighbor-result.sh - Returns status/result of the neighbor cell scan
LOCK="/tmp/aod_neighbor.lock"
OUT="/tmp/aod_neighbor_result.txt"

if [ -f "$LOCK" ]; then
    echo "PENDING"
    exit 0
fi

if [ -f "$OUT" ]; then
    cat "$OUT"
    rm -f "$OUT"
    exit 0
fi

echo "NONE"
