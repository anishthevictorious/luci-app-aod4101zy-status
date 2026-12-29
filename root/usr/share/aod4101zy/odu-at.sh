#!/bin/sh
# /usr/libexec/aod4101zy-at.sh - Execute raw AT command via mipc_wan_cli
CMD="$1"
[ -z "$CMD" ] && exit 1

if ! command -v mipc_wan_cli >/dev/null 2>&1; then
    echo "ERROR: mipc_wan_cli not found"
    exit 1
fi

OUT=$(mipc_wan_cli --at_cmd "$CMD" 2>&1 | tr -d '\r')
# Strip leading "AT response:" header and trailing blank lines
CLEAN=$(echo "$OUT" | sed '1{/^AT response:/d}' | sed '/./,$!d')
if [ -n "$CLEAN" ]; then
    echo "$CLEAN"
else
    echo "$OUT"
fi
