#!/bin/sh
# /usr/libexec/aod4101zy-reboot.sh - Reboot the AOD4101ZY ODU
(
    sleep 1
    sync
    /sbin/reboot
) >/dev/null 2>&1 &
echo "REBOOTING"
