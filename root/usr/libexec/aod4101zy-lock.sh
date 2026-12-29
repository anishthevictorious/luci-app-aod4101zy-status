#!/bin/sh
# /usr/libexec/aod4101zy-lock.sh - Lock or unlock 5G NR / LTE cell on AOD4101ZY over SSH
NR_ARFCN="$1"
NR_PCI="$2"
ACT="$3"
MODE="$4"
[ -z "$ACT" ] && ACT="11"
[ -z "$MODE" ] && MODE=$(/sbin/uci -q get aod4101zy.main.lock_mode)
[ -z "$MODE" ] && MODE="1"

IP=$(/sbin/uci -q get aod4101zy.main.ip)
USER=$(/sbin/uci -q get aod4101zy.main.user)
PASS=$(/sbin/uci -q get aod4101zy.main.pass)
[ -z "$IP" ] && IP="192.168.0.1"
[ -z "$USER" ] && USER="root"
[ -z "$PASS" ] && PASS="1234"

if [ -z "$NR_ARFCN" ] || [ -z "$NR_PCI" ]; then
    REMOTE="/usr/libexec/aod4101zy-lock.sh '' '' '$ACT' '$MODE'"
else
    case "$NR_ARFCN" in ''|*[!0-9]*) echo "ERROR: Invalid ARFCN"; exit 1 ;; esac
    case "$NR_PCI" in ''|*[!0-9]*) echo "ERROR: Invalid PCI"; exit 1 ;; esac
    REMOTE="/usr/libexec/aod4101zy-lock.sh '$NR_ARFCN' '$NR_PCI' '$ACT' '$MODE'"
fi

printf "stty -echo\n%s | sed 's/^/__AOD__/'\nexit\n" "$REMOTE" | \
    sshpass -p "$PASS" ssh -tt -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null -o ConnectTimeout=6 -o LogLevel=ERROR "${USER}@${IP}" 2>/dev/null | \
    tr -d '\r' | sed -n 's/^__AOD__//p'
