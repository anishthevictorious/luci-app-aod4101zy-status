#!/bin/sh
# /usr/libexec/aod4101zy-cron.sh - Enable/disable scheduled AOD4101ZY reboot via cron
# Usage: aod4101zy-cron.sh <enable 0|1> <minute> <hour>

ENABLE="$1"
MIN="$2"
HOUR="$3"
CRONFILE="/etc/crontabs/root"
TAG="# aod4101zy-scheduled-reboot"

touch "$CRONFILE"
grep -vF "$TAG" "$CRONFILE" > "$CRONFILE.tmp" 2>/dev/null
mv "$CRONFILE.tmp" "$CRONFILE"

if [ "$ENABLE" = "1" ]; then
    case "$MIN" in ''|*[!0-9]*) MIN="0" ;; esac
    case "$HOUR" in ''|*[!0-9]*) HOUR="4" ;; esac
    [ "$MIN" -gt 59 ] 2>/dev/null && MIN="0"
    [ "$HOUR" -gt 23 ] 2>/dev/null && HOUR="4"
    echo "$MIN $HOUR * * * /usr/libexec/aod4101zy-reboot.sh $TAG" >> "$CRONFILE"
fi

/etc/init.d/cron restart >/dev/null 2>&1
echo "OK"
