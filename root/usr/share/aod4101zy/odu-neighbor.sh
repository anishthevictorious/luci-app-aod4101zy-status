#!/bin/sh
# /usr/libexec/aod4101zy-neighbor.sh - Scans serving + neighbor cells via AT+ECELL
LOCK="/tmp/aod_neighbor.lock"
OUT="/tmp/aod_neighbor_result.txt"

if [ -f "$LOCK" ]; then
    echo "BUSY"
    exit 0
fi

touch "$LOCK"
rm -f "$OUT"

(
    RAW=$(mipc_wan_cli --at_cmd 'AT+ECELL' 2>/dev/null | tr -d '\r')
    echo "$RAW" | awk '
    /\+ECELL:/ {
        line = $0
        sub(/.*\+ECELL:[[:space:]]*/, "", line)
        n = split(line, a, ",")
        count = a[1] + 0
        for (i = 0; i < count; i++) {
            base = 2 + (i * 15)
            if (base + 14 > n) break
            act = a[base]
            cid = a[base + 1]; gsub(/"/, "", cid)
            mcc = a[base + 3]
            mnc = a[base + 4]
            pci = a[base + 5]
            rsrq_r = a[base + 6]
            rsrp_r = a[base + 7]
            sinr_r = a[base + 11]
            arfcn = a[base + 14]
            rsrp = (rsrp_r != "" && rsrp_r + 0 >= 0 && rsrp_r + 0 <= 126) ? (rsrp_r + 0 - 156) : ""
            rsrq = (rsrq_r != "" && rsrq_r + 0 >= 0 && rsrq_r + 0 <= 127) ? sprintf("%.1f", (rsrq_r + 0) / 2 - 43) : ""
            sinr = (sinr_r != "" && sinr_r + 0 >= 0 && sinr_r + 0 <= 127) ? sprintf("%.1f", (sinr_r + 0) / 2 - 23) : ""
            if (pci != "" || arfcn != "") {
                printf "CELL|%s|%s|%s|%s|%s|%s|%s|%s|%s|%d\n", act, mcc, mnc, pci, arfcn, rsrp, rsrq, sinr, cid, (i == 0 ? 1 : 0)
            }
        }
    }
    ' > "$OUT"
    rm -f "$LOCK"
) >/dev/null 2>&1 &

echo "STARTED"
