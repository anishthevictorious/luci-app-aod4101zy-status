#!/bin/sh
# /usr/libexec/aod4101zy-data.sh - Poll AOD4101ZY live telemetry (HTTP CGI with SSH fallback & auto-setup)
IP=$(/sbin/uci -q get aod4101zy.main.ip)
[ -z "$IP" ] && IP="192.168.0.1"

OUT=$(curl -sf -m 5 "http://${IP}/cgi-bin/aod_status" 2>/dev/null | tr -d '\r')
if [ -n "$OUT" ] && echo "$OUT" | grep -q '"server_link":"ONLINE"'; then
    rm -f /tmp/aod_setup.lock
    echo "$OUT"
    exit 0
fi

# Fallback: SSH direct call
USER=$(/sbin/uci -q get aod4101zy.main.user)
PASS=$(/sbin/uci -q get aod4101zy.main.pass)
[ -z "$USER" ] && USER="root"
[ -z "$PASS" ] && PASS="1234"

OUT=$(printf "stty -echo\n/usr/libexec/aod4101zy-data.sh 2>/dev/null | sed 's/^/__AOD__/'\nexit\n" | \
    sshpass -p "$PASS" ssh -tt -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null -o ConnectTimeout=5 -o LogLevel=ERROR "${USER}@${IP}" 2>/dev/null | \
    tr -d '\r' | sed -n 's/^__AOD__//p' | grep '^{')
if [ -n "$OUT" ]; then
    echo "$OUT"
    exit 0
fi

# Auto-provision ODU if reachable but agent not installed yet
if [ ! -f /tmp/aod_setup.lock ] && [ -x /usr/libexec/aod4101zy-setup.sh ]; then
    touch /tmp/aod_setup.lock
    /usr/libexec/aod4101zy-setup.sh >/dev/null 2>&1 &
    echo '{"server_link":"INITIALIZING","state":"DISCONNECTED"}'
else
    echo '{"server_link":"OFFLINE","state":"DISCONNECTED"}'
fi
