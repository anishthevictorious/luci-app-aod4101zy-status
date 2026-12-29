#!/bin/sh
# /usr/libexec/aod4101zy-data.sh - Collects live 5G & system telemetry from AOD4101ZY (MT6890 / RG500L-ARS)

at_cmd() {
    mipc_wan_cli --at_cmd "$1" 2>/dev/null | tr -d '\r' | sed '1{/^AT response:/d}' | sed '/^OK$/d;/^$/d'
}

json_esc() {
    printf '%s' "$1" | sed 's/\\/\\\\/g; s/"/\\"/g' | tr -d '\r\n'
}

# --- UCI Config ---
ETH_IFACE=$(/sbin/uci -q get aod4101zy.main.eth_iface)
[ -z "$ETH_IFACE" ] && ETH_IFACE="eth0"
WAN_IFACE=$(/sbin/uci -q get aod4101zy.main.wan_iface)

# --- CPU Usage (delta against /tmp/aod_cpu_stat) ---
p_total=0
p_idle=0
if [ -f /tmp/aod_cpu_stat ]; then
    read -r p_total p_idle < /tmp/aod_cpu_stat 2>/dev/null
fi
CPU=$(awk -v pt="${p_total:-0}" -v pi="${p_idle:-0}" '
    /^cpu / {
        t = $2+$3+$4+$5+$6+$7+$8+$9
        i = $5 + $6
        dt = t - pt
        di = i - pi
        if (pt > 0 && dt > 0) {
            u = int(100 * (dt - di) / dt)
            if (u < 0) u = 0
            if (u > 100) u = 100
            print u
        } else {
            print 0
        }
        print t " " i > "/tmp/aod_cpu_stat"
        exit
    }
' /proc/stat)
[ -z "$CPU" ] && CPU="0"

# --- RAM Usage ---
MEM=$(awk '
    /^MemTotal:/ { t = $2 }
    /^MemAvailable:/ { a = $2 }
    END { if (t > 0) print int(100 * (t - a) / t); else print 0 }
' /proc/meminfo)
[ -z "$MEM" ] && MEM="0"

# --- Uptime ---
UPTIME=$(awk '{print int($1)}' /proc/uptime 2>/dev/null)
[ -z "$UPTIME" ] && UPTIME="0"

# --- Temperatures (sysfs, instant & zero modem load) ---
read_temp_c() {
    local zpath="$1"
    local raw=""
    if [ -r "$zpath" ]; then
        raw=$(cat "$zpath" 2>/dev/null)
        case "$raw" in
            ''|*[!0-9-]*) echo "" ;;
            *) awk -v r="$raw" 'BEGIN { printf "%.1f", r / 1000 }' ;;
        esac
    fi
}

TEMP_SOC=$(read_temp_c /sys/class/thermal/thermal_zone0/temp)
TEMP_MD5G=$(read_temp_c /sys/class/thermal/thermal_zone9/temp)
TEMP_NRPA=$(read_temp_c /sys/class/thermal/thermal_zone13/temp)
TEMP_RF=$(read_temp_c /sys/class/thermal/thermal_zone15/temp)
TEMP_MDRF=$(read_temp_c /sys/class/thermal/thermal_zone20/temp)
[ -z "$TEMP_SOC" ] && TEMP_SOC="0"
[ -z "$TEMP_MD5G" ] && TEMP_MD5G="0"
[ -z "$TEMP_NRPA" ] && TEMP_NRPA="0"
[ -z "$TEMP_RF" ] && TEMP_RF="0"
[ -z "$TEMP_MDRF" ] && TEMP_MDRF="0"

# --- Ethernet Link (actual external switch port via swconfig, fallback to ethtool) ---
ETH_SPEED="Unknown"
ETH_DUPLEX="Unknown"
ETH_LINK="no"
if command -v swconfig >/dev/null 2>&1 && swconfig list 2>/dev/null | grep -q 'switch0'; then
    for swp in 0 1 2 3 4; do
        SWLINK=$(swconfig dev switch0 port "$swp" get link 2>/dev/null)
        if echo "$SWLINK" | grep -q 'link:up'; then
            ETH_LINK="yes"
            SP_RAW=$(echo "$SWLINK" | sed -n 's/.*speed:\([^ ]*\).*/\1/p')
            case "$SP_RAW" in
                1000baseT|1000baseX|1000) ETH_SPEED="1000Mb/s" ;;
                2500baseT|2500baseX|2500) ETH_SPEED="2500Mb/s" ;;
                100baseT|100)             ETH_SPEED="100Mb/s" ;;
                10baseT|10)               ETH_SPEED="10Mb/s" ;;
                *)                        [ -n "$SP_RAW" ] && ETH_SPEED="$SP_RAW" ;;
            esac
            if echo "$SWLINK" | grep -q 'full-duplex'; then
                ETH_DUPLEX="Full"
            elif echo "$SWLINK" | grep -q 'half-duplex'; then
                ETH_DUPLEX="Half"
            fi
            ETH_IFACE="port${swp}"
            break
        fi
    done
elif command -v ethtool >/dev/null 2>&1 && [ -d "/sys/class/net/$ETH_IFACE" ]; then
    ETHRAW=$(ethtool "$ETH_IFACE" 2>/dev/null)
    ES=$(echo "$ETHRAW" | awk -F': ' '/Speed:/{print $2}' | tr -d ' \r')
    ED=$(echo "$ETHRAW" | awk -F': ' '/Duplex:/{print $2}' | tr -d ' \r')
    EL=$(echo "$ETHRAW" | awk -F': ' '/Link detected:/{print $2}' | tr -d ' \r')
    [ -n "$ES" ] && ETH_SPEED="$ES"
    [ -n "$ED" ] && ETH_DUPLEX="$ED"
    [ -n "$EL" ] && ETH_LINK="$EL"
fi

# --- Active Data Interface (ccmni*) & Traffic Counters ---
if [ -z "$WAN_IFACE" ] || [ ! -d "/sys/class/net/$WAN_IFACE" ]; then
    WAN_IFACE=""
    best_bytes=-1
    for p in /sys/class/net/ccmni*; do
        [ -d "$p" ] || continue
        name="${p##*/}"
        flags=$(cat "$p/flags" 2>/dev/null)
        # Check IFF_UP (bit 0)
        is_up=$(awk -v f="${flags:-0}" 'BEGIN { print (int(f) % 2) }' 2>/dev/null)
        rb=$(cat "$p/statistics/rx_bytes" 2>/dev/null)
        [ -z "$rb" ] && rb=0
        if [ "$is_up" = "1" ] && [ "$rb" -gt "$best_bytes" ] 2>/dev/null; then
            best_bytes="$rb"
            WAN_IFACE="$name"
        fi
    done
    [ -z "$WAN_IFACE" ] && WAN_IFACE="ccmni2"
fi

RX_BYTES=$(cat "/sys/class/net/$WAN_IFACE/statistics/rx_bytes" 2>/dev/null)
TX_BYTES=$(cat "/sys/class/net/$WAN_IFACE/statistics/tx_bytes" 2>/dev/null)
[ -z "$RX_BYTES" ] && RX_BYTES="0"
[ -z "$TX_BYTES" ] && TX_BYTES="0"

# --- Modem AT Queries (native via mipc_wan_cli) ---
ECELL_RAW=$(at_cmd 'AT+ECELL')
COPS_RAW=$(at_cmd 'AT+COPS?')
C5GREG_RAW=$(at_cmd 'AT+C5GREG?')
ECAINFO_RAW=$(at_cmd 'AT+ECAINFO?')
LOCK_RAW=$(at_cmd 'AT+EMMCHLCK?')
POINTA_RAW=$(at_cmd 'AT+QNWCFG="nr5g_point_a_arfcn"')
TRS_RSRP_RAW=$(at_cmd 'AT+QNWCFG="nr5g_trs_rsrp"')
TRS_SINR_RAW=$(at_cmd 'AT+QNWCFG="nr5g_trs_sinr"')
SSB_RSRP_RAW=$(at_cmd 'AT+QNWCFG="nr5g_ssb_rsrp"')
SSB_SINR_RAW=$(at_cmd 'AT+QNWCFG="nr5g_ssb_sinr"')

# Cached modem firmware string (changes only on reboot/upgrade)
FW_CACHE="/tmp/aod_fw_ver"
if [ -s "$FW_CACHE" ]; then
    FW_VER=$(cat "$FW_CACHE" 2>/dev/null)
else
    FW_VER=$(at_cmd 'AT+QGMR' | head -n1 | tr -d '\r\n')
    [ -n "$FW_VER" ] && echo "$FW_VER" > "$FW_CACHE"
fi
[ -z "$FW_VER" ] && FW_VER="RG500L-ARS"

# --- Parse Operator ---
OPERATOR=$(echo "$COPS_RAW" | awk -F'"' '/\+COPS:/{print $2; exit}')
COPS_ACT=$(echo "$COPS_RAW" | awk -F',' '/\+COPS:/{print $4; exit}' | tr -d ' \r')

# --- Parse C5GREG ---
REG_STAT=$(echo "$C5GREG_RAW" | awk -F',' '/\+C5GREG:/{gsub(/[^0-9]/,"",$2); print $2; exit}')

# --- Parse EMMCHLCK ---
LOCK_LINE=$(echo "$LOCK_RAW" | grep '+EMMCHLCK:' | head -n1 | sed 's/.*+EMMCHLCK:[[:space:]]*//')
LOCK_STATE="0"
LOCK_ACT=""
LOCK_ARFCN=""
LOCK_PCI=""
case "$LOCK_LINE" in
    0|"") LOCK_STATE="0" ;;
    *)
        LOCK_STATE=$(echo "$LOCK_LINE" | awk -F',' '{gsub(/[ \t\r]/,"",$1); print $1}')
        LOCK_ACT=$(echo "$LOCK_LINE" | awk -F',' '{gsub(/[ \t\r]/,"",$2); print $2}')
        LOCK_ARFCN=$(echo "$LOCK_LINE" | awk -F',' '{gsub(/[ \t\r]/,"",$4); print $4}')
        LOCK_PCI=$(echo "$LOCK_LINE" | awk -F',' '{gsub(/[ \t\r]/,"",$5); print $5}')
        ;;
esac

# --- Parse Point-A & Per-Antenna RF Metrics ---
POINTA_ARFCN=$(echo "$POINTA_RAW" | awk -F',' '/nr5g_point_a_arfcn/{gsub(/[^0-9]/,"",$2); print $2; exit}')
TRS_RSRP=$(echo "$TRS_RSRP_RAW" | sed -n 's/.*nr5g_trs_rsrp",[[:space:]]*//p' | head -n1 | tr -d ' ')
TRS_SINR=$(echo "$TRS_SINR_RAW" | sed -n 's/.*nr5g_trs_sinr",[[:space:]]*//p' | head -n1 | tr -d ' ')
SSB_RSRP=$(echo "$SSB_RSRP_RAW" | sed -n 's/.*nr5g_ssb_rsrp",[[:space:]]*//p' | head -n1 | tr -d ' ')
SSB_SINR=$(echo "$SSB_SINR_RAW" | sed -n 's/.*nr5g_ssb_sinr",[[:space:]]*//p' | head -n1 | tr -d ' ')

# --- Parse ECAINFO? ---
# +ECAINFO: <pcell_state>,<scc_count>,...
CA_INFO=$(echo "$ECAINFO_RAW" | sed -n 's/.*+ECAINFO:[[:space:]]*//p' | head -n1 | tr -d ' ')
SCC_COUNT=$(echo "$CA_INFO" | awk -F',' '{print $2}')
[ -z "$SCC_COUNT" ] && SCC_COUNT="0"
CA_ACTIVE="0"
if [ "$SCC_COUNT" -gt 0 ] 2>/dev/null; then
    CA_ACTIVE="1"
fi

# --- Parse Serving Cell from AT+ECELL ---
# +ECELL: <count>,<act>,<cell_id_hex>,<lac_tac_hex>,<mcc>,<mnc>,<pci>,<rsrq_raw>,<rsrp_raw>,<f9>,<f10>,<f11>,<sinr_raw>,<f13>,<f14>,<arfcn>,...
SERV_PARSED=$(echo "$ECELL_RAW" | awk '
/\+ECELL:/ {
    line = $0
    sub(/.*\+ECELL:[[:space:]]*/, "", line)
    n = split(line, a, ",")
    count = a[1] + 0
    if (count >= 1 && n >= 16) {
        act = a[2]
        cid = a[3]; gsub(/"/, "", cid)
        tac = a[4]; gsub(/"/, "", tac)
        mcc = a[5]
        mnc = a[6]
        pci = a[7]
        rsrq_r = a[8]
        rsrp_r = a[9]
        sinr_r = a[13]
        arfcn = a[16]
        printf "%s|%s|%s|%s|%s|%s|%s|%s|%s|%s", act, cid, tac, mcc, mnc, pci, rsrq_r, rsrp_r, sinr_r, arfcn
    }
    exit
}
')

CELL_ACT=$(echo "$SERV_PARSED" | awk -F'|' '{print $1}')
CELL_ID_HEX=$(echo "$SERV_PARSED" | awk -F'|' '{print $2}')
TAC_HEX=$(echo "$SERV_PARSED" | awk -F'|' '{print $3}')
MCC=$(echo "$SERV_PARSED" | awk -F'|' '{print $4}')
MNC=$(echo "$SERV_PARSED" | awk -F'|' '{print $5}')
PCID=$(echo "$SERV_PARSED" | awk -F'|' '{print $6}')
RSRQ_RAW=$(echo "$SERV_PARSED" | awk -F'|' '{print $7}')
RSRP_RAW=$(echo "$SERV_PARSED" | awk -F'|' '{print $8}')
SINR_RAW=$(echo "$SERV_PARSED" | awk -F'|' '{print $9}')
SSB_ARFCN=$(echo "$SERV_PARSED" | awk -F'|' '{print $10}')

MCCMNC=""
[ -n "$MCC" ] && [ -n "$MNC" ] && MCCMNC="${MCC}${MNC}"

# Convert Cell ID hex to decimal if present
CELL_ID_DEC=""
if [ -n "$CELL_ID_HEX" ]; then
    CELL_ID_DEC=$(awk -v h="$CELL_ID_HEX" 'BEGIN { printf "%u", strtonum("0x" h) }' 2>/dev/null)
    if [ -z "$CELL_ID_DEC" ] || [ "$CELL_ID_DEC" = "0" ]; then
        CELL_ID_DEC=$(printf '%d' "0x$CELL_ID_HEX" 2>/dev/null)
    fi
fi

# Convert 3GPP TS 27.007 indices -> dBm / dB
RSRP=""
if [ -n "$SSB_RSRP" ]; then
    RSRP=$(echo "$SSB_RSRP" | awk -F',' '{print $1}')
fi
if [ -z "$RSRP" ] && [ -n "$RSRP_RAW" ] && [ "$RSRP_RAW" -ge 0 ] && [ "$RSRP_RAW" -le 126 ] 2>/dev/null; then
    RSRP=$(awk -v r="$RSRP_RAW" 'BEGIN { print r - 156 }')
fi

RSRQ=""
if [ -n "$RSRQ_RAW" ] && [ "$RSRQ_RAW" -ge 0 ] && [ "$RSRQ_RAW" -le 127 ] 2>/dev/null; then
    RSRQ=$(awk -v r="$RSRQ_RAW" 'BEGIN { printf "%.1f", (r / 2) - 43 }')
fi

SINR=""
if [ -n "$SSB_SINR" ]; then
    SINR=$(echo "$SSB_SINR" | awk -F',' '{print $1}')
fi
if [ -z "$SINR" ] && [ -n "$SINR_RAW" ] && [ "$SINR_RAW" -ge 0 ] && [ "$SINR_RAW" -le 127 ] 2>/dev/null; then
    SINR=$(awk -v r="$SINR_RAW" 'BEGIN { printf "%.1f", (r / 2) - 23 }')
fi

# Derive RAT string
RAT="UNKNOWN"
DUPLEX="--"
case "${CELL_ACT:-$COPS_ACT}" in
    11) RAT="NR5G-SA" ;;
    7)  RAT="LTE" ;;
    2)  RAT="UMTS" ;;
    *)  [ "$REG_STAT" = "1" ] || [ "$REG_STAT" = "5" ] && RAT="NR5G-SA" ;;
esac

# Derive 3GPP NR Band from ARFCN
REF_ARFCN="${POINTA_ARFCN:-$SSB_ARFCN}"
BAND="--"
if [ -n "$REF_ARFCN" ] && [ "$RAT" = "NR5G-SA" ]; then
    BAND=$(awk -v a="$REF_ARFCN" 'BEGIN {
        if (a >= 620000 && a <= 653333) { print "n78"; exit }
        if (a >= 653334 && a <= 680000) { print "n77"; exit }
        if (a >= 499200 && a <= 537999) { print "n41"; exit }
        if (a >= 460000 && a <= 480000) { print "n40"; exit }
        if (a >= 422000 && a <= 434000) { print "n1";  exit }
        if (a >= 361000 && a <= 376000) { print "n3";  exit }
        if (a >= 151600 && a <= 160600) { print "n28"; exit }
        if (a >= 173800 && a <= 178800) { print "n5";  exit }
        if (a >= 185000 && a <= 192000) { print "n8";  exit }
        print "NR"
    }')
    case "$BAND" in
        n78|n77|n41|n40) DUPLEX="TDD" ;;
        n1|n3|n28|n5|n8) DUPLEX="FDD" ;;
    esac
elif [ "$RAT" = "LTE" ] && [ -n "$SSB_ARFCN" ]; then
    BAND=$(awk -v a="$SSB_ARFCN" 'BEGIN {
        if (a >= 0 && a <= 599)       { print "B1";  exit }
        if (a >= 1200 && a <= 1949)   { print "B3";  exit }
        if (a >= 2400 && a <= 2649)   { print "B5";  exit }
        if (a >= 3450 && a <= 3799)   { print "B8";  exit }
        if (a >= 9210 && a <= 9659)   { print "B28"; exit }
        if (a >= 38650 && a <= 39649) { print "B40"; exit }
        if (a >= 39650 && a <= 41589) { print "B41"; exit }
        print "LTE"
    }')
    case "$BAND" in
        B40|B41) DUPLEX="TDD" ;;
        *)       DUPLEX="FDD" ;;
    esac
fi

# Connection state
STATE="DISCONNECTED"
if [ "$REG_STAT" = "1" ] || [ "$REG_STAT" = "5" ] || [ -n "$PCID" ]; then
    STATE="CONNECTED"
fi

# Escape string fields
E_OP=$(json_esc "$OPERATOR")
E_FW=$(json_esc "$FW_VER")
E_CA=$(json_esc "$CA_INFO")
E_TRS_RSRP=$(json_esc "$TRS_RSRP")
E_TRS_SINR=$(json_esc "$TRS_SINR")
E_SSB_RSRP=$(json_esc "$SSB_RSRP")
E_SSB_SINR=$(json_esc "$SSB_SINR")

printf '{"server_link":"ONLINE","state":"%s","rat":"%s","duplex":"%s","operator":"%s","mccmnc":"%s","band":"%s","arfcn":"%s","point_a_arfcn":"%s","pcid":"%s","cell_id_hex":"%s","cell_id_dec":"%s","tac":"%s","rsrp":"%s","rsrq":"%s","sinr":"%s","trs_rsrp":"%s","trs_sinr":"%s","ssb_rsrp":"%s","ssb_sinr":"%s","ca_active":"%s","ca_scc_count":"%s","ca_raw":"%s","lock_state":"%s","lock_act":"%s","lock_arfcn":"%s","lock_pci":"%s","temp":"%s","temp_md5g":"%s","temp_nrpa":"%s","temp_rf":"%s","temp_mdrf":"%s","uptime":"%s","cpu":"%s","mem":"%s","eth_iface":"%s","eth_speed":"%s","eth_duplex":"%s","eth_link":"%s","wan_iface":"%s","rx_bytes":"%s","tx_bytes":"%s","fw_ver":"%s"}\n' \
    "$STATE" "$RAT" "$DUPLEX" "$E_OP" "${MCCMNC:---}" "$BAND" "${SSB_ARFCN:---}" "${POINTA_ARFCN:---}" "${PCID:---}" \
    "${CELL_ID_HEX:---}" "${CELL_ID_DEC:---}" "${TAC_HEX:---}" "${RSRP:---}" "${RSRQ:---}" "${SINR:---}" \
    "${E_TRS_RSRP:---}" "${E_TRS_SINR:---}" "${E_SSB_RSRP:---}" "${E_SSB_SINR:---}" \
    "$CA_ACTIVE" "$SCC_COUNT" "${E_CA:---}" \
    "$LOCK_STATE" "${LOCK_ACT:---}" "${LOCK_ARFCN:---}" "${LOCK_PCI:---}" \
    "$TEMP_SOC" "$TEMP_MD5G" "$TEMP_NRPA" "$TEMP_RF" "$TEMP_MDRF" \
    "$UPTIME" "$CPU" "$MEM" \
    "$ETH_IFACE" "$ETH_SPEED" "$ETH_DUPLEX" "$ETH_LINK" \
    "$WAN_IFACE" "$RX_BYTES" "$TX_BYTES" "$E_FW"
