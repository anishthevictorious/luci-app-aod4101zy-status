#!/bin/sh
# /usr/libexec/aod4101zy-setup.sh - Auto-provision AOD4101ZY ODU helper scripts & CGI endpoint over SSH
LOCK="/tmp/aod_setup.lock"
touch "$LOCK"
trap 'rm -f "$LOCK"' EXIT INT TERM HUP

IP=$(/sbin/uci -q get aod4101zy.main.ip)
USER=$(/sbin/uci -q get aod4101zy.main.user)
PASS=$(/sbin/uci -q get aod4101zy.main.pass)
[ -z "$IP" ] && IP="192.168.0.1"
[ -z "$USER" ] && USER="root"
[ -z "$PASS" ] && PASS="1234"

AGENT_DIR="/usr/share/aod4101zy"
SSH_OPTS="-tt -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null -o ConnectTimeout=8 -o LogLevel=ERROR"

upload_via_ssh() {
    local local_file="$1"
    local remote_file="$2"
    local mode="$3"
    local tmp_b64="/tmp/aod_up_$$"
    [ -f "$local_file" ] || return 1

    # Encode via awk/hexdump to avoid requiring base64 on the ODU
    {
        echo "stty -echo"
        echo "mkdir -p $(dirname "$remote_file")"
        echo "cat << 'AOD_EOF' > $remote_file"
        cat "$local_file" | tr -d '\r'
        echo ""
        echo "AOD_EOF"
        echo "chmod $mode $remote_file"
        echo "exit"
    } | sshpass -p "$PASS" ssh $SSH_OPTS "${USER}@${IP}" >/dev/null 2>&1
}

upload_via_ssh "$AGENT_DIR/odu-data.sh"            /usr/libexec/aod4101zy-data.sh            755
upload_via_ssh "$AGENT_DIR/odu-at.sh"              /usr/libexec/aod4101zy-at.sh              755
upload_via_ssh "$AGENT_DIR/odu-lock.sh"            /usr/libexec/aod4101zy-lock.sh            755
upload_via_ssh "$AGENT_DIR/odu-neighbor.sh"        /usr/libexec/aod4101zy-neighbor.sh        755
upload_via_ssh "$AGENT_DIR/odu-neighbor-result.sh" /usr/libexec/aod4101zy-neighbor-result.sh 755
upload_via_ssh "$AGENT_DIR/odu-reboot.sh"          /usr/libexec/aod4101zy-reboot.sh          755
upload_via_ssh "$AGENT_DIR/odu-sms.sh"             /usr/libexec/aod4101zy-sms.sh             755
upload_via_ssh "$AGENT_DIR/aod_status.cgi"         /www/cgi-bin/aod_status                   755

echo "OK"
