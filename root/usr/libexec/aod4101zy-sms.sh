#!/bin/sh
# /usr/libexec/aod4101zy-sms.sh - Read / delete SMS inbox from AOD4101ZY with pure JSON output
ACTION="$1"
ARG="$2"
[ -z "$ACTION" ] && ACTION="list"

IP=$(/sbin/uci -q get aod4101zy.main.ip)
USER=$(/sbin/uci -q get aod4101zy.main.user)
PASS=$(/sbin/uci -q get aod4101zy.main.pass)
[ -z "$IP" ] && IP="192.168.0.1"
[ -z "$USER" ] && USER="root"
[ -z "$PASS" ] && PASS="1234"

case "$ACTION" in
    list|refresh|delete_all)
        REMOTE="/usr/libexec/aod4101zy-sms.sh '$ACTION'"
        ;;
    delete)
        case "$ARG" in
            ''|*[!0-9]*) echo '{"status":"error","message":"Invalid SMS index"}'; exit 1 ;;
        esac
        REMOTE="/usr/libexec/aod4101zy-sms.sh delete '$ARG'"
        ;;
    *)
        echo '{"status":"error","message":"Unknown action"}'
        exit 1
        ;;
esac

printf "stty -echo\n%s | sed 's/^/__AOD__/'\nexit\n" "$REMOTE" | \
    sshpass -p "$PASS" ssh -tt -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null -o ConnectTimeout=8 -o LogLevel=ERROR "${USER}@${IP}" 2>/dev/null | \
    tr -d '\r' | sed -n 's/^__AOD__//p'
