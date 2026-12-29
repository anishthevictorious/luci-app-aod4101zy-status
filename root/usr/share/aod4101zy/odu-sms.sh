#!/bin/sh
# /usr/libexec/aod4101zy-sms.sh - Read / delete SMS via AOD4101ZY native modem_sms ubus API
ACTION="$1"
ARG="$2"

case "$ACTION" in
    list|"")
        ubus call modem_sms list '{}' 2>/dev/null || echo '{"status":"error","messages":[],"used":0,"total":0}'
        ;;
    refresh)
        ubus call modem_sms list '{"refresh":"1"}' 2>/dev/null || echo '{"status":"error","messages":[],"used":0,"total":0}'
        ;;
    delete)
        case "$ARG" in
            ''|*[!0-9]*) echo '{"status":"error","message":"Invalid SMS index"}'; exit 1 ;;
        esac
        ubus call modem_sms delete "{\"index\":$ARG}" 2>/dev/null || echo '{"status":"error"}'
        ;;
    delete_all)
        ubus call modem_sms delete_all '{"confirm":"yes"}' 2>/dev/null || echo '{"status":"error"}'
        ;;
    *)
        echo '{"status":"error","message":"Unknown action"}'
        exit 1
        ;;
esac
