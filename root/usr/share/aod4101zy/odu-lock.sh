#!/bin/sh
# /usr/libexec/aod4101zy-lock.sh - Lock or unlock 5G NR / LTE cell on AOD4101ZY (MT6890 / RG500L-ARS)
# Usage:
#   aod4101zy-lock.sh                   -> reads UCI; unlocks if empty
#   aod4101zy-lock.sh "" ""             -> unlock (AT+EMMCHLCK=0)
#   aod4101zy-lock.sh <ARFCN> <PCI> [ACT] [MODE]
#     ACT: 11 (NR5G, default), 7 (LTE), 2 (UMTS)
#     MODE: 1 (lock session, default), 2/3 (persistent - use with caution)

NR_ARFCN="$1"
NR_PCI="$2"
ACT="$3"
MODE="$4"

if [ "$#" -eq 0 ]; then
    NR_ARFCN=$(/sbin/uci -q get aod4101zy.main.arfcn)
    NR_PCI=$(/sbin/uci -q get aod4101zy.main.pci)
fi

[ -z "$ACT" ] && ACT="11"
[ -z "$MODE" ] && MODE=$(/sbin/uci -q get aod4101zy.main.lock_mode)
[ -z "$MODE" ] && MODE="1"

if [ -z "$NR_ARFCN" ] || [ -z "$NR_PCI" ]; then
    AT_CMD="AT+EMMCHLCK=0"
else
    case "$NR_ARFCN" in
        ''|*[!0-9]*) echo "ERROR: Invalid ARFCN"; exit 1 ;;
    esac
    case "$NR_PCI" in
        ''|*[!0-9]*) echo "ERROR: Invalid PCI"; exit 1 ;;
    esac
    case "$ACT" in
        0|2|7|11) ;;
        *) ACT="11" ;;
    esac
    case "$MODE" in
        1|2|3) ;;
        *) MODE="1" ;;
    esac
    AT_CMD="AT+EMMCHLCK=${MODE},${ACT},0,${NR_ARFCN},${NR_PCI}"
fi

OUT=$(mipc_wan_cli --at_cmd "$AT_CMD" 2>&1 | tr -d '\r')
echo "$OUT" | sed '1{/^AT response:/d}' | sed '/./,$!d'
