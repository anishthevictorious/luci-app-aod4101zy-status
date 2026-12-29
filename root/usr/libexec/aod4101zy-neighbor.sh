#!/bin/sh
# /usr/libexec/aod4101zy-neighbor.sh - Start background neighbor cell scan on AOD4101ZY
LOCK="/tmp/aod_neighbor.lock"
OUT="/tmp/aod_neighbor_result.txt"

if [ -f "$LOCK" ]; then
    echo "BUSY"
    exit 0
fi

touch "$LOCK"
rm -f "$OUT"

(
    IP=$(/sbin/uci -q get aod4101zy.main.ip)
    USER=$(/sbin/uci -q get aod4101zy.main.user)
    PASS=$(/sbin/uci -q get aod4101zy.main.pass)
    [ -z "$IP" ] && IP="192.168.0.1"
    [ -z "$USER" ] && USER="root"
    [ -z "$PASS" ] && PASS="1234"

    printf "stty -echo\n/usr/libexec/aod4101zy-neighbor.sh >/dev/null 2>&1; sleep 1; /usr/libexec/aod4101zy-neighbor-result.sh | sed 's/^/__AOD__/'\nexit\n" | \
        sshpass -p "$PASS" ssh -tt -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null -o ConnectTimeout=8 -o LogLevel=ERROR "${USER}@${IP}" 2>/dev/null | \
        tr -d '\r' | sed -n 's/^__AOD__//p' | grep '^CELL|' > "$OUT"
    rm -f "$LOCK"
) >/dev/null 2>&1 &

echo "STARTED"
