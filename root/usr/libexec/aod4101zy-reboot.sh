#!/bin/sh
# /usr/libexec/aod4101zy-reboot.sh - Reboot the AOD4101ZY ODU over SSH
IP=$(/sbin/uci -q get aod4101zy.main.ip)
USER=$(/sbin/uci -q get aod4101zy.main.user)
PASS=$(/sbin/uci -q get aod4101zy.main.pass)
[ -z "$IP" ] && IP="192.168.0.1"
[ -z "$USER" ] && USER="root"
[ -z "$PASS" ] && PASS="1234"

printf "stty -echo\n/usr/libexec/aod4101zy-reboot.sh\nexit\n" | \
    sshpass -p "$PASS" ssh -tt -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null -o ConnectTimeout=6 -o LogLevel=ERROR "${USER}@${IP}" >/dev/null 2>&1 &
echo "REBOOTING"
