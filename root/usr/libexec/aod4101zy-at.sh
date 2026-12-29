#!/bin/sh
# /usr/libexec/aod4101zy-at.sh - Execute AT command on AOD4101ZY with pure output filtering
CMD="$1"
[ -z "$CMD" ] && exit 1

IP=$(/sbin/uci -q get aod4101zy.main.ip)
USER=$(/sbin/uci -q get aod4101zy.main.user)
PASS=$(/sbin/uci -q get aod4101zy.main.pass)
[ -z "$IP" ] && IP="192.168.0.1"
[ -z "$USER" ] && USER="root"
[ -z "$PASS" ] && PASS="1234"

SAFE_CMD=$(printf '%s' "$CMD" | sed "s/'/'\\\\''/g")
printf "stty -echo\n/usr/libexec/aod4101zy-at.sh '%s' | sed 's/^/__AOD__/'\nexit\n" "$SAFE_CMD" | \
    sshpass -p "$PASS" ssh -tt -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null -o ConnectTimeout=6 -o LogLevel=ERROR "${USER}@${IP}" 2>/dev/null | \
    tr -d '\r' | sed -n 's/^__AOD__//p'
