<div align="center">

# luci-app-aod4101zy-status

### Made with Claude as a Personal Fun Project.

[![Version](https://img.shields.io/badge/version-1.0-blue.svg)]()
[![OpenWrt Compatible](https://img.shields.io/badge/OpenWrt-Compatible-success.svg)]()
[![ImmortalWrt Compatible](https://img.shields.io/badge/ImmortalWrt-Compatible-success.svg)]()

A lightweight LuCI web interface for OpenWrt that monitors and controls the **Zyxel AOD4101ZY** 5G ODU directly from your router — no need to log into the ODU separately.

The router connects to the ODU over SSH and HTTP, pulls live modem diagnostics, reads the SMS inbox, and can push AT commands for cell locking, all from a dashboard inside LuCI.

</div>

---

## Features

- **Native 5G Dashboard:** view all key stats from inside LuCI
- **Signal & quality metrics:** SS-RSRP, SS-RSRQ, SS-SINR, TRS/SSB RSRP and SINR, band, RAT mode, NR-ARFCN, Point-A ARFCN, PCI
- **Carrier Aggregation status:** shows whether CA is active and the number of secondary cells
- **Cell control:** lock the modem to a specific **NR-ARFCN / PCI** via `AT+EMMCHLCK`, or unlock back to auto
- **Nearby cell scan:** background scan showing serving and neighbor cells, with operator identification (Jio / VI / Airtel / BSNL) by MCC-MNC
- **SMS inbox:** read, refresh and delete messages (single or all)
- **Device health:** CPU usage, RAM usage, uptime and temperatures (SoC, modem, NR PA, RF)
- **Ethernet link status:** actual switch port speed and duplex
- **Traffic counters:** live RX/TX totals
- **One-click reboot** of the ODU
- **AT Terminal:** run raw AT commands against the modem from a built-in terminal modal
- **Scheduled reboot** via router cron
- **Configurable SSH credentials:** ODU IP, username and password are set from the Settings dialog and stored via UCI
- **Auto-provisioning:** if the ODU is missing the helper scripts, the router uploads them over SSH along with a small CGI status endpoint

## Prerequisites

- OpenWrt/ImmortalWrt router with the ODU connected and reachable (default `192.168.0.1`)
- SSH enabled on the ODU with root access
- Dependencies (pulled in by the package): `luci-base`, `openssh-client`, `sshpass`, `curl`

## Installation

```sh
cd /tmp && uclient-fetch -O luci-app-aod4101zy-status-1.0-r1.apk https://github.com/anishthevictorious/luci-app-aod4101zy-status/releases/download/1.0-r1/luci-app-aod4101zy-status-1.0-r1.apk && apk add --allow-untrusted ./luci-app-aod4101zy-status-*.apk
```

Clone into your OpenWrt buildroot and build normally:

```sh
git clone https://github.com/anishthevictorious/luci-app-aod4101zy-status.git package/luci-app-aod4101zy-status
make menuconfig   # enable LuCI -> Applications -> luci-app-aod4101zy-status
make package/luci-app-aod4101zy-status/compile V=s
```

## Usage & Configuration

Once installed, go to **Status → AOD4101ZY 5G** in LuCI.

On first load, the dashboard connects to the ODU and provisions the reporting scripts if needed — you'll briefly see an initializing state while this happens.

Config lives in `/etc/config/aod4101zy` (UCI), and can also be edited from the **Settings** dialog in the dashboard:

> [!IMPORTANT]
> On first use, open the dashboard's **Settings** panel and configure your ODU's IP address, username and password (defaults are `root` / `1234`). The dashboard won't show live data until these are set correctly.
>

| Option | Default | Description |
| --- | --- | --- |
| `ip` | `192.168.0.1` | ODU IP address |
| `user` | `root` | SSH username |
| `pass` | `1234` | SSH password |
| `lock_mode` | `1` | `AT+EMMCHLCK` lock mode (`1` recommended, `2` persistent, `3`) |
| `sched_reboot` | `0` | Enable daily scheduled reboot |
| `sched_time` | `04:00` | Reboot time (24h) |

### Cell Locking (PCI/ARFCN)

Use **Manual Lock** and enter the NR-ARFCN and PCI of the tower, or press **Lock** on a row in the **Scan Nearby Cells** results. **Unlock Cell** returns the modem to automatic tower selection.

### SMS Inbox

Open the SMS inbox from the dashboard to read messages received on the SIM. You can delete one message or all of them.

### AT Terminal

Open the terminal modal from the dashboard to send raw AT commands (e.g. `AT+ECELL`) directly to the modem and see the response.


> [!CAUTION]
>
> This project is not affiliated with, endorsed by, or authorized by Jio, Zyxel, Quectel or MediaTek.
>
> Features such as cell locking, rebooting, and diagnostic AT commands interact directly with the ODU's modem. Using AT commands to change cellular connectivity parameters (like PCI/ARFCN locking) is done at your own risk — incorrect values may cause temporary loss of connectivity until reset. The developers are not responsible for connection drops, device misconfigurations, or service interruptions caused by third-party modems or network operators.
>
> The SSH password is stored in plain text on the router, and the status endpoint on the ODU (`/cgi-bin/aod_status`) has no login. Use this only on a network you trust.
