'use strict';
'require view';
'require fs';
'require poll';
'require uci';
'require ui';

var isConfiguring = false;

return view.extend({
    handleSaveApply: null, handleSave: null, handleReset: null,

    render: function() {
        var html = `
        <style>
            #cbi-aod4101zy {
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Inter', sans-serif;
                color: #e2e8f0;
                background: transparent;
            }
            #cbi-aod4101zy * { box-sizing: border-box; }

            .sa-header-bar { display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px; flex-wrap: wrap; gap: 10px; }
            .sa-title-row { display: flex; align-items: center; gap: 15px; width: auto; flex-wrap: wrap; }
            .sa-header-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
            .sa-header-bar h2 { margin: 0; white-space: nowrap; line-height: 1; font-weight: 800; font-size: 24px; color: #f8fafc; }

            .sa-uptime { display: flex; flex-direction: row; align-items: baseline; justify-content: flex-start; margin-top: 2px; }
            .sa-uptime-label { font-size: 13px; color: #94a3b8; font-weight: 500; margin-right: 6px; }
            .sa-uptime-val { font-size: 13px; font-weight: 600; color: #f8fafc; }

            .action-btn {
                margin: 0 !important;
                padding: 6px 12px !important;
                height: 32px !important;
                border-radius: 6px !important;
                font-size: 13px !important;
                font-weight: 600 !important;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                cursor: pointer;
                transition: filter 0.15s ease, background 0.15s ease;
                background: rgba(30, 41, 59, 0.55) !important;
                border: 1px solid rgba(255, 255, 255, 0.18) !important;
                color: #f8fafc !important;
                gap: 6px;
            }
            .action-btn:hover:not(:disabled) { filter: brightness(1.18); }
            .action-btn:disabled { opacity: 0.4; cursor: not-allowed; }

            #odu-reboot-btn {
                border-color: rgba(220, 38, 38, 0.85) !important;
                box-shadow: 0 0 8px rgba(220, 38, 38, 0.25) !important;
            }
            #odu-terminal-btn {
                border-color: rgba(167, 139, 250, 0.7) !important;
            }
            #odu-settings-btn {
                border-color: rgba(2, 132, 199, 0.85) !important;
            }
            #odu-sms-btn {
                border-color: rgba(16, 185, 129, 0.8) !important;
            }

            .sa-grid-top { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 15px; margin-bottom: 20px; }

            .sa-card {
                padding: 16px 15px;
                text-align: center;
                border-radius: 12px;
                background: transparent;
                border: 1px solid rgba(255, 255, 255, 0.15);
            }
            .sa-icon { width: 42px; height: 42px; margin: 0 auto 12px auto; display: flex; align-items: center; justify-content: center; }
            .sa-card h2 { margin: 6px 0; font-size: 22px; font-weight: 700; color: #f8fafc; }
            .sa-card span { font-size: 11px; text-transform: uppercase; font-weight: 700; letter-spacing: 0.5px; color: #94a3b8; }

            .sa-grid-bot { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; align-items: start; margin-bottom: 18px; }
            .sa-section h3 { font-size: 15px; font-weight: 700; color: #f8fafc; margin: 0 0 12px 0; }

            .sa-transparent-node {
                background: transparent;
                border: 1px solid rgba(255, 255, 255, 0.15);
                border-radius: 8px;
                overflow: hidden;
            }
            .sa-table { width: 100%; border-collapse: collapse; }
            .sa-tr { border-bottom: 1px solid rgba(255, 255, 255, 0.1); }
            .sa-tr:last-child { border-bottom: none; }
            .sa-td { padding: 10px 14px; font-size: 13px; }
            .sa-td.left { font-weight: 500; color: #94a3b8; width: 45%; }
            .sa-td.right { text-align: right; font-weight: 600; width: 55%; color: #e2e8f0; word-break: break-all; }
            .val-highlight { font-size: 13.5px; }

            .sa-grid-mid { display: grid; grid-template-columns: 1fr; gap: 15px; margin-bottom: 18px; }

            .at-preset-bar { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 10px; }
            .at-preset-btn {
                background: #1e293b;
                color: #cbd5e1;
                border: 1px solid #334155;
                border-radius: 5px;
                padding: 4px 9px;
                font-size: 11px;
                font-family: monospace;
                cursor: pointer;
            }
            .at-preset-btn:hover { background: #334155; color: #fff; }

            @media (max-width: 900px) {
                .sa-grid-bot { grid-template-columns: 1fr; }
            }
            @media (max-width: 650px) {
                .sa-title-row { width: 100%; justify-content: space-between; gap: 10px; }
                .sa-uptime { justify-content: flex-end; margin-top: 0; }
                .sa-header-actions { width: 100%; }
                .action-btn { flex: 1; height: 38px !important; font-size: 13px !important; }
                .sa-card { padding: 14px 10px; }
                .sa-card h2 { font-size: 20px; }
                .sa-td { padding: 8px 10px; }
            }
        </style>

        <div class="cbi-map" id="cbi-aod4101zy">
            <div class="sa-header-bar">
                <div class="sa-title-row">
                    <h2>AOD4101ZY</h2>
                    <div class="sa-uptime">
                        <span class="sa-uptime-label">Uptime:</span>
                        <span id="ui-uptime-val" class="sa-uptime-val">--</span>
                    </div>
                </div>
                <div class="sa-header-actions">
                    <button class="btn action-btn" id="odu-reboot-btn">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>
                        <span>Reboot</span>
                    </button>
                    <button class="btn action-btn" id="odu-terminal-btn">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/></svg>
                        <span>Terminal</span>
                    </button>
                    <button class="btn action-btn" id="odu-sms-btn">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
                        <span>SMS</span>
                    </button>
                    <button class="btn action-btn" id="odu-settings-btn">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
                        <span>Settings</span>
                    </button>
                </div>
            </div>

            <div class="sa-grid-top">
                <div class="sa-card">
                    <div class="sa-icon" id="icon-op">
                        <svg width="44" height="44" viewBox="0 0 44 44">
                            <circle cx="22" cy="22" r="20" fill="#1d4ed8"/>
                            <text x="22" y="27" text-anchor="middle" fill="#ffffff" font-size="14" font-weight="800" font-family="sans-serif">5G</text>
                        </svg>
                    </div>
                    <h2 id="ui-operator" style="color:#60a5fa; text-shadow:0 0 15px rgba(96,165,250,0.4);">--</h2>
                    <span id="ui-top-mode">--</span>
                </div>
                <div class="sa-card">
                    <div class="sa-icon" id="icon-cpu">
                        <svg viewBox="0 0 24 24" fill="none" stroke="#94a3b8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="36" height="36">
                            <rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/>
                            <line x1="9" y1="1" x2="9" y2="4"/><line x1="15" y1="1" x2="15" y2="4"/>
                            <line x1="9" y1="20" x2="9" y2="23"/><line x1="15" y1="20" x2="15" y2="23"/>
                            <line x1="20" y1="9" x2="23" y2="9"/><line x1="20" y1="14" x2="23" y2="14"/>
                            <line x1="1" y1="9" x2="4" y2="9"/><line x1="1" y1="14" x2="4" y2="14"/>
                        </svg>
                    </div>
                    <h2 id="ui-cpu">--%</h2>
                    <span>CPU Usage <span id="ui-temp" style="color:#facc15; margin-left:4px; font-weight:600;">(--°C)</span></span>
                </div>
                <div class="sa-card">
                    <div class="sa-icon" id="icon-mem">
                        <svg viewBox="0 0 24 24" fill="none" stroke="#94a3b8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="36" height="36">
                            <path d="M6 19v-3"/><path d="M10 19v-3"/><path d="M14 19v-3"/><path d="M18 19v-3"/>
                            <rect x="4" y="5" width="16" height="11" rx="1"/>
                        </svg>
                    </div>
                    <h2 id="ui-mem">--%</h2>
                    <span>RAM Usage</span>
                </div>
                <div class="sa-card">
                    <div class="sa-icon" id="icon-sig">
                        <svg viewBox="0 0 24 24" fill="none" width="36" height="36">
                            <rect x="2" y="17" width="3" height="5" rx="0.5" fill="#334155"/>
                            <rect x="6.5" y="14" width="3" height="8" rx="0.5" fill="#334155"/>
                            <rect x="11" y="11" width="3" height="11" rx="0.5" fill="#334155"/>
                            <rect x="15.5" y="8" width="3" height="14" rx="0.5" fill="#334155"/>
                            <rect x="20" y="5" width="3" height="17" rx="0.5" fill="#334155"/>
                        </svg>
                    </div>
                    <h2 id="ui-sig-pct">--%</h2>
                    <span>Signal Quality</span>
                </div>
                <div class="sa-card">
                    <div class="sa-icon" id="icon-conn">
                        <svg viewBox="0 0 24 24" fill="none" stroke="#2dd4bf" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="36" height="36"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3" fill="#2dd4bf"/></svg>
                    </div>
                    <h2 id="ui-state" style="color:#2dd4bf; font-size:18px;">CONNECTING...</h2>
                    <span>Connection</span>
                </div>
                <div class="sa-card">
                    <div class="sa-icon">
                        <svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="36" height="36">
                            <path d="M8 16V4" stroke="#4ade80"/><polyline points="4 12 8 16 12 12" stroke="#4ade80"/>
                            <path d="M16 8v12" stroke="#38bdf8"/><polyline points="12 12 16 8 20 12" stroke="#38bdf8"/>
                        </svg>
                    </div>
                    <div style="display:flex; gap:14px; justify-content:center; margin-top:2px;">
                        <div style="text-align:center;">
                            <div style="font-size:10px; color:#94a3b8;">DOWN</div>
                            <b id="ui-rx-bytes" style="font-size:14px; color:#4ade80;">0 B</b>
                            <div id="ui-rx-rate" style="font-size:11px; font-weight:700; color:#4ade80;">↓ 0.00 MBPS</div>
                        </div>
                        <div style="text-align:center;">
                            <div style="font-size:10px; color:#94a3b8;">UP</div>
                            <b id="ui-tx-bytes" style="font-size:14px; color:#38bdf8;">0 B</b>
                            <div id="ui-tx-rate" style="font-size:11px; font-weight:700; color:#38bdf8;">↑ 0.00 MBPS</div>
                        </div>
                    </div>
                    <span>Data Usage (Session)</span>
                </div>
            </div>

            <div class="sa-grid-bot">
                <div class="sa-section">
                    <h3>Cellular Parameters (Primary Cell)</h3>
                    <div class="sa-transparent-node">
                        <table class="sa-table">
                            <tr class="sa-tr"><td class="sa-td left">Ethernet Link</td><td class="sa-td right val-highlight" id="ui-ethlink">--</td></tr>
                            <tr class="sa-tr"><td class="sa-td left">Band</td><td class="sa-td right val-highlight" id="ui-band">--</td></tr>
                            <tr class="sa-tr"><td class="sa-td left">RAT Mode</td><td class="sa-td right val-highlight" id="ui-rat">--</td></tr>
                            <tr class="sa-tr"><td class="sa-td left">NR-ARFCN</td><td class="sa-td right val-highlight" id="ui-arfcn">--</td></tr>
                            <tr class="sa-tr"><td class="sa-td left">Physical Cell ID</td><td class="sa-td right val-highlight" id="ui-pcid">--</td></tr>
                            <tr class="sa-tr"><td class="sa-td left">Cell ID (Hex / Dec)</td><td class="sa-td right val-highlight" id="ui-cid">--</td></tr>
                            <tr class="sa-tr"><td class="sa-td left">TAC (Hex)</td><td class="sa-td right val-highlight" id="ui-tac">--</td></tr>
                            <tr class="sa-tr"><td class="sa-td left">Cell Lock</td><td class="sa-td right val-highlight" id="ui-lock-status">Unlocked</td></tr>
                            <tr class="sa-tr"><td class="sa-td left">SS-RSRP</td><td class="sa-td right val-highlight" id="ui-rsrp">--</td></tr>
                            <tr class="sa-tr"><td class="sa-td left">SS-RSRQ</td><td class="sa-td right val-highlight" id="ui-rsrq" style="color:#f472b6;">--</td></tr>
                            <tr class="sa-tr"><td class="sa-td left">SS-SINR</td><td class="sa-td right val-highlight" id="ui-sinr" style="color:#38bdf8;">--</td></tr>
                        </table>
                    </div>
                </div>

                <div class="sa-section">
                    <h3>Cellular Parameters (Secondary Cell)</h3>
                    <div class="sa-transparent-node">
                        <table class="sa-table">
                            <tr class="sa-tr"><td class="sa-td left">Aggregation Status</td><td class="sa-td right val-highlight" id="ui-ca-status">--</td></tr>
                            <tr class="sa-tr"><td class="sa-td left">Band</td><td class="sa-td right val-highlight" id="ui-scc-band">NA</td></tr>
                            <tr class="sa-tr"><td class="sa-td left">Bandwidth</td><td class="sa-td right val-highlight" id="ui-scc-bw">NA</td></tr>
                            <tr class="sa-tr"><td class="sa-td left">NR-ARFCN</td><td class="sa-td right val-highlight" id="ui-scc-arfcn">NA</td></tr>
                            <tr class="sa-tr"><td class="sa-td left">Physical Cell ID</td><td class="sa-td right val-highlight" id="ui-scc-pcid">NA</td></tr>
                            <tr class="sa-tr"><td class="sa-td left">BLER</td><td class="sa-td right val-highlight" id="ui-scc-bler">NA</td></tr>
                            <tr class="sa-tr"><td class="sa-td left">Modulation</td><td class="sa-td right val-highlight" id="ui-scc-mod">NA</td></tr>
                            <tr class="sa-tr"><td class="sa-td left">MIMO</td><td class="sa-td right val-highlight" id="ui-scc-mimo">NA</td></tr>
                            <tr class="sa-tr"><td class="sa-td left">SS-RSRP</td><td class="sa-td right val-highlight" id="ui-scc-rsrp">NA</td></tr>
                            <tr class="sa-tr"><td class="sa-td left">SS-RSRQ</td><td class="sa-td right val-highlight" id="ui-scc-rsrq" style="color:#f472b6;">NA</td></tr>
                            <tr class="sa-tr"><td class="sa-td left">SS-SINR</td><td class="sa-td right val-highlight" id="ui-scc-sinr" style="color:#38bdf8;">NA</td></tr>
                        </table>
                    </div>
                </div>
            </div>

            <div class="sa-grid-mid">
                <div class="sa-card" style="padding:14px 15px; text-align:left;">
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px; flex-wrap:wrap; gap:8px;">
                        <div style="font-weight:700; color:#f8fafc; font-size:14px;">Nearby Cells</div>
                        <div style="display:flex; gap:8px; flex-wrap:wrap;">
                            <button class="btn action-btn" id="odu-manual-lock-btn">Manual Lock</button>
                            <button class="btn action-btn" id="odu-unlock-btn" style="border-color:rgba(185,28,28,0.85) !important; color:#fca5a5 !important;">Unlock Cell</button>
                            <button class="btn action-btn" id="odu-scan-btn">Scan Nearby Cells</button>
                        </div>
                    </div>
                    <div id="odu-scan-status" style="font-size:12px; color:#94a3b8; margin-bottom:8px; display:none;"></div>
                    <div class="sa-transparent-node" id="odu-scan-wrap" style="display:none; overflow-x:auto; -webkit-overflow-scrolling:touch;">
                        <table class="sa-table" style="min-width:560px;">
                            <thead>
                                <tr class="sa-tr">
                                    <th class="sa-td" style="text-align:left; font-weight:700; color:#94a3b8;">PLMN</th>
                                    <th class="sa-td" style="text-align:left; font-weight:700; color:#94a3b8;">PCI</th>
                                    <th class="sa-td" style="text-align:left; font-weight:700; color:#94a3b8;">ARFCN</th>
                                    <th class="sa-td" style="text-align:right; font-weight:700; color:#94a3b8;">RSRP</th>
                                    <th class="sa-td" style="text-align:right; font-weight:700; color:#94a3b8;">RSRQ</th>
                                    <th class="sa-td" style="text-align:right; font-weight:700; color:#94a3b8;">SINR</th>
                                    <th class="sa-td" style="text-align:right; font-weight:700; color:#94a3b8;">Action</th>
                                </tr>
                            </thead>
                            <tbody id="odu-scan-table"></tbody>
                        </table>
                    </div>
                </div>
            </div>

            <div class="sa-grid-bot" style="margin-bottom:0;">
                <div class="sa-section">
                    <h3>RF Antenna Metrics</h3>
                    <div class="sa-transparent-node">
                        <table class="sa-table">
                            <tr class="sa-tr"><td class="sa-td left">TRS RSRP (4-Ant)</td><td class="sa-td right val-highlight" id="ui-trs-rsrp">--</td></tr>
                            <tr class="sa-tr"><td class="sa-td left">TRS SINR (4-Ant)</td><td class="sa-td right val-highlight" id="ui-trs-sinr">--</td></tr>
                            <tr class="sa-tr"><td class="sa-td left">SSB RSRP (4-Ant)</td><td class="sa-td right val-highlight" id="ui-ssb-rsrp">--</td></tr>
                            <tr class="sa-tr"><td class="sa-td left">SSB SINR (4-Ant)</td><td class="sa-td right val-highlight" id="ui-ssb-sinr">--</td></tr>
                            <tr class="sa-tr"><td class="sa-td left">Point-A ARFCN</td><td class="sa-td right val-highlight" id="ui-pointa">--</td></tr>
                        </table>
                    </div>
                </div>
                <div class="sa-section">
                    <h3>Device Health &amp; Firmware</h3>
                    <div class="sa-transparent-node">
                        <table class="sa-table">
                            <tr class="sa-tr"><td class="sa-td left">SoC Max Temp</td><td class="sa-td right val-highlight" id="ui-t-soc">--</td></tr>
                            <tr class="sa-tr"><td class="sa-td left">5G Modem Temp</td><td class="sa-td right val-highlight" id="ui-t-md5g">--</td></tr>
                            <tr class="sa-tr"><td class="sa-td left">NR PA Temp</td><td class="sa-td right val-highlight" id="ui-t-nrpa">--</td></tr>
                            <tr class="sa-tr"><td class="sa-td left">RF NTC / Modem RF</td><td class="sa-td right val-highlight" id="ui-t-rf">--</td></tr>
                            <tr class="sa-tr"><td class="sa-td left">Data Interface / FW</td><td class="sa-td right val-highlight" id="ui-fw" style="font-size:11.5px;">--</td></tr>
                        </table>
                    </div>
                </div>
            </div>
        </div>`;

        var container = document.createElement('div');
        container.innerHTML = html;

        var cachedBt = sessionStorage.getItem('aod_boot_time');
        if (cachedBt) window.aodBootTime = parseInt(cachedBt, 10);

        var currentLockState = '0';
        var currentServingPci = '';
        var currentServingArfcn = '';
        var currentMcc = '';
        var currentMnc = '';
        var lastRx = null, lastTx = null, lastRateTs = null;

        function lookupOperator(mcc, mnc) {
            var m = parseInt(mnc, 10);
            if (mcc === '405' && m >= 840 && m <= 879) return 'Jio';
            if (mcc === '404' && m >= 1 && m <= 19) return 'VI';
            if (mcc === '404' && [20, 22, 24, 27, 30, 44, 46].indexOf(m) !== -1) return 'VI';
            if (mcc === '404' && [10, 40, 45, 49, 70, 72, 73, 74, 75, 77, 78, 79, 80, 90, 91, 92, 93, 94, 95, 96, 97, 98].indexOf(m) !== -1) return 'Airtel';
            if (mcc === '405' && m >= 25 && m <= 52) return 'Airtel';
            if (mcc === '404' && [38, 51, 53, 57, 58, 59].indexOf(m) !== -1) return 'BSNL';
            return null;
        }

        function setOperatorBadge(opName) {
            var iconEl = document.getElementById('icon-op');
            var textEl = document.getElementById('ui-operator');
            if (!iconEl || !textEl) return;
            var label = opName || 'Searching...';
            var bg = '#1d4ed8', color = '#60a5fa', badge = '5G';
            if (/airtel/i.test(label)) { bg = '#b91c1c'; color = '#f87171'; badge = 'Airtel'; }
            else if (/jio/i.test(label)) { bg = '#0f3f9e'; color = '#60a5fa'; badge = 'Jio'; }
            else if (/vi|vodafone|idea/i.test(label)) { bg = '#b45309'; color = '#fbbf24'; badge = 'Vi'; }
            else if (/bsnl/i.test(label)) { bg = '#15803d'; color = '#4ade80'; badge = 'BSNL'; }

            textEl.innerText = label;
            textEl.style.color = color;
            if (/jio/i.test(label)) {
                iconEl.innerHTML =
                    '<img src="/luci-static/resources/view/aod4101zy/jio-logo.png" ' +
                    'style="width:46px; height:46px; border-radius:50%; object-fit:contain; filter:drop-shadow(0 4px 6px rgba(0,0,0,0.35));" alt="Jio">';
            } else {
                iconEl.innerHTML =
                    '<svg width="44" height="44" viewBox="0 0 44 44">' +
                    '<circle cx="22" cy="22" r="20" fill="' + bg + '"/>' +
                    '<text x="22" y="27" text-anchor="middle" fill="#ffffff" font-size="' + (badge.length > 3 ? '10' : '13') + '" font-weight="800" font-family="sans-serif">' + badge + '</text>' +
                    '</svg>';
            }
        }

        function tempColor(t) {
            var v = parseFloat(t);
            if (isNaN(v)) return '#94a3b8';
            if (v >= 65) return '#ef4444';
            if (v >= 50) return '#facc15';
            return '#4ade80';
        }

        function updateUnlockBtn(locked) {
            var unlockBtn = container.querySelector('#odu-unlock-btn');
            if (unlockBtn) unlockBtn.disabled = !locked;
        }
        updateUnlockBtn(false);

        function applyCellLock(arfcn, pci, act, skipConfirm) {
            var isUnlock = !arfcn && !pci;
            var msg = isUnlock
                ? 'Unlock the modem from its current cell (auto camp)?'
                : 'Lock modem to PCI ' + pci + ' / ARFCN ' + arfcn + ' (AT+EMMCHLCK)?';
            if (!skipConfirm && !confirm(msg)) return;

            isConfiguring = true;
            var stateEl = document.getElementById('ui-state');
            var iconEl = document.getElementById('icon-conn');
            var secondsLeft = 12;
            var baseText = isUnlock ? 'UNLOCKING CELL' : 'LOCKING CELL';

            if (stateEl && iconEl) {
                stateEl.innerText = baseText + ' (' + secondsLeft + 's)';
                stateEl.style.color = '#2dd4bf';
                iconEl.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="#2dd4bf" width="36" height="36"><path d="M12 2A10 10 0 1 0 22 12A10 10 0 0 0 12 2M12 20A8 8 0 1 1 20 12A8 8 0 0 1 12 20M12 4A8 8 0 0 0 4 12H6A6 6 0 0 1 12 6V4Z"><animateTransform attributeName="transform" type="rotate" from="0 12 12" to="360 12 12" dur="1s" repeatCount="indefinite"/></path></svg>';
                var t = setInterval(function() {
                    secondsLeft--;
                    if (secondsLeft > 0) stateEl.innerText = baseText + ' (' + secondsLeft + 's)';
                    else { clearInterval(t); isConfiguring = false; window.location.reload(); }
                }, 1000);
            } else {
                setTimeout(function() { isConfiguring = false; window.location.reload(); }, 12000);
            }

            var safeArfcn = String(arfcn || '').replace(/[^0-9]/g, '');
            var safePci = String(pci || '').replace(/[^0-9]/g, '');
            var safeAct = String(act || '11').replace(/[^0-9]/g, '') || '11';

            var cmds = [
                'uci set aod4101zy.main.arfcn="' + safeArfcn + '"',
                'uci set aod4101zy.main.pci="' + safePci + '"',
                'uci commit aod4101zy',
                '/usr/libexec/aod4101zy-lock.sh "' + safeArfcn + '" "' + safePci + '" "' + safeAct + '"'
            ].join('; ');

            fs.exec_direct('/bin/sh', ['-c', cmds]).then(function(out) {
                if (out && /ERROR/i.test(out)) {
                    ui.addNotification(null, E('p', 'Cell lock response: ' + out.trim()), 'warning');
                }
            }).catch(function(e) {
                ui.addNotification(null, E('p', 'Cell lock failed: ' + e), 'error');
            });
        }

        container.querySelector('#odu-reboot-btn').addEventListener('click', function() {
            if (!confirm('Are you sure you want to reboot the AOD4101ZY ODU?')) return;
            isConfiguring = true;
            var stateEl = document.getElementById('ui-state');
            var iconEl = document.getElementById('icon-conn');
            var secondsLeft = 60;
            if (stateEl && iconEl) {
                stateEl.style.color = '#ef4444';
                stateEl.innerText = 'REBOOTING (' + secondsLeft + 's)';
                iconEl.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" width="36" height="36"><circle cx="20" cy="20" r="16" fill="none" stroke="#334155" stroke-width="3"/><circle cx="20" cy="20" r="16" fill="none" stroke="#ef4444" stroke-width="3" stroke-dasharray="25 75" stroke-linecap="round"><animateTransform attributeName="transform" type="rotate" from="0 20 20" to="360 20 20" dur="1s" repeatCount="indefinite"/></circle></svg>';
                var t = setInterval(function() {
                    secondsLeft--;
                    if (secondsLeft > 0) stateEl.innerText = 'REBOOTING (' + secondsLeft + 's)';
                    else { clearInterval(t); window.location.reload(); }
                }, 1000);
            }
            fs.exec_direct('/usr/libexec/aod4101zy-reboot.sh').catch(function() {});
        });

        container.querySelector('#odu-unlock-btn').addEventListener('click', function() {
            if (this.disabled) return;
            applyCellLock('', '', '11');
        });

        container.querySelector('#odu-manual-lock-btn').addEventListener('click', function() {
            var arfcn = prompt('Enter NR-ARFCN to lock (e.g. 632736):', currentServingArfcn || '');
            if (arfcn === null) return;
            arfcn = arfcn.trim();
            if (!/^\d+$/.test(arfcn)) { alert('Valid numeric ARFCN is required.'); return; }

            var pci = prompt('Enter NR PCI to lock (e.g. 427):', currentServingPci || '');
            if (pci === null) return;
            pci = pci.trim();
            if (!/^\d+$/.test(pci)) { alert('Valid numeric PCI is required.'); return; }

            applyCellLock(arfcn, pci, '11', false);
        });

        var scanBtn = container.querySelector('#odu-scan-btn');
        scanBtn.addEventListener('click', function() {
            var statusEl = document.getElementById('odu-scan-status');
            var wrapEl = document.getElementById('odu-scan-wrap');
            var tblEl = document.getElementById('odu-scan-table');

            scanBtn.disabled = true;
            scanBtn.innerText = 'Scanning...';
            statusEl.style.display = 'block';
            statusEl.innerText = 'Reading serving & neighbor cells via AT+ECELL...';
            wrapEl.style.display = 'none';

            function renderRows(lines) {
                tblEl.innerHTML = '';
                if (!lines.length) {
                    statusEl.innerText = 'No cells reported by AT+ECELL.';
                    return;
                }

                uci.load('aod4101zy').then(function() {
                    var lockedArfcn = uci.get('aod4101zy', 'main', 'arfcn') || '';
                    var lockedPci = uci.get('aod4101zy', 'main', 'pci') || '';

                    lines.forEach(function(line) {
                        var f = line.split('|');
                        var act = f[1] || '11';
                        var mcc = f[2] || '';
                        var mnc = f[3] || '';
                        var pci = f[4] || '';
                        var arfcn = f[5] || '';
                        var rsrp = f[6] || '--';
                        var rsrq = f[7] || '--';
                        var sinr = f[8] || '--';
                        var isServing = f[10] === '1' || (pci === currentServingPci && arfcn === currentServingArfcn);

                        var plmnStr = (mcc && mnc) ? (mcc + mnc) : (currentMcc && currentMnc ? (currentMcc + currentMnc + '*') : '--');
                        var isForeign = mcc && currentMcc && (mcc !== currentMcc || mnc !== currentMnc);
                        var opName = (mcc && mnc) ? lookupOperator(mcc, mnc) : null;
                        if (opName && mcc && mnc) {
                            plmnStr += ' <span style="color:' + (isForeign ? '#fbbf24' : '#94a3b8') + ';">(' + opName + ')</span>';
                        }

                        var isLockedTarget = lockedArfcn && lockedPci && arfcn === lockedArfcn && pci === lockedPci;

                        var row = document.createElement('tr');
                        row.className = 'sa-tr';
                        row.innerHTML =
                            '<td class="sa-td" style="text-align:left;">' + plmnStr + '</td>' +
                            '<td class="sa-td" style="text-align:left; font-weight:700;">' + (pci || '--') + '</td>' +
                            '<td class="sa-td" style="text-align:left;">' + (arfcn || '--') + (isServing ? ' <span style="color:#4ade80; font-size:11px;">(serving)</span>' : '') + '</td>' +
                            '<td class="sa-td" style="text-align:right;">' + (rsrp !== '' && rsrp !== '--' ? rsrp + ' dBm' : '--') + '</td>' +
                            '<td class="sa-td" style="text-align:right; color:#f472b6;">' + (rsrq !== '' && rsrq !== '--' ? rsrq + ' dB' : '--') + '</td>' +
                            '<td class="sa-td" style="text-align:right; color:#38bdf8;">' + (sinr !== '' && sinr !== '--' ? sinr + ' dB' : '--') + '</td>' +
                            '<td class="sa-td" style="text-align:right;"></td>';
                        tblEl.appendChild(row);

                        var actionCell = row.lastElementChild;
                        if (isLockedTarget) {
                            var lbl = document.createElement('span');
                            lbl.style.cssText = 'color:#38bdf8; font-size:12px; font-weight:700;';
                            lbl.innerText = isServing ? 'Active · Locked' : 'Locked';
                            actionCell.appendChild(lbl);
                        } else if (arfcn && pci) {
                            var b = document.createElement('button');
                            b.className = 'btn action-btn';
                            b.style.cssText = 'background:#0284c7 !important; border-color:#0369a1 !important; height:26px !important; padding:2px 12px !important; font-size:12px !important;';
                            b.innerText = 'Lock';
                            b.onclick = function() { applyCellLock(arfcn, pci, act, false); };
                            actionCell.appendChild(b);
                        } else {
                            actionCell.innerText = '--';
                        }
                    });

                    statusEl.innerText = lines.length + ' cell(s) found.';
                    wrapEl.style.display = 'block';
                });
            }

            function finish() {
                scanBtn.disabled = false;
                scanBtn.innerText = 'Scan Nearby Cells';
            }

            function pollResult(attemptsLeft) {
                if (attemptsLeft <= 0) {
                    statusEl.innerText = 'Scan timed out.';
                    finish();
                    return;
                }
                fs.exec_direct('/usr/libexec/aod4101zy-neighbor-result.sh').then(function(res) {
                    var out = (res || '').trim();
                    if (out === 'PENDING') {
                        setTimeout(function() { pollResult(attemptsLeft - 1); }, 1000);
                        return;
                    }
                    if (!out || out === 'NONE') {
                        renderRows([]);
                        finish();
                        return;
                    }
                    var lines = out.split('\n').filter(function(l) { return l.indexOf('CELL|') === 0; });
                    renderRows(lines);
                    finish();
                }).catch(function(e) {
                    statusEl.innerText = 'Scan failed: ' + e;
                    finish();
                });
            }

            fs.exec_direct('/usr/libexec/aod4101zy-neighbor.sh').then(function(res) {
                if ((res || '').trim() === 'BUSY') statusEl.innerText = 'A scan is already running...';
                setTimeout(function() { pollResult(15); }, 800);
            }).catch(function(e) {
                statusEl.innerText = 'Could not start scan: ' + e;
                finish();
            });
        });

        container.querySelector('#odu-terminal-btn').addEventListener('click', function() {
            var presets = ['ATI', 'AT+ECELL', 'AT+EMMCHLCK?', 'AT+C5GREG?', 'AT+ECAINFO?', 'AT+QTEMP', 'AT+QNWCFG="nr5g_ssb_rsrp"'];
            var body = document.createElement('div');
            var presetHtml = presets.map(function(c) {
                return '<button type="button" class="at-preset-btn" data-cmd="' + c.replace(/"/g, '&quot;') + '">' + c + '</button>';
            }).join('');

            body.innerHTML =
                '<div class="at-preset-bar">' + presetHtml + '</div>' +
                '<div style="background:#0f172a; color:#c4b5fd; padding:16px; border-radius:8px; font-family:monospace; min-height:280px; max-height:55vh; overflow-y:auto; margin-bottom:12px; font-size:13px; line-height:1.5; white-space:pre-wrap;" id="odu-term-out">' +
                '<div>AOD4101ZY AT Terminal</div>' +
                '<div style="color:#64748b;">Warning: Invalid AT commands may disrupt connectivity.</div>\n' +
                '</div>' +
                '<div style="display:flex; gap:8px;">' +
                '<input type="text" id="odu-term-in" class="cbi-input-text" placeholder="e.g. AT+ECELL" style="flex:1; font-family:monospace; font-size:14px; padding:8px 10px;" autocomplete="off">' +
                '<button class="btn cbi-button-action important" id="odu-term-send">Send</button>' +
                '</div>';

            var btnWrap = document.createElement('div');
            btnWrap.className = 'right';
            btnWrap.style.marginTop = '12px';
            var btnClose = document.createElement('button');
            btnClose.className = 'btn';
            btnClose.innerText = 'Close';
            btnClose.onclick = ui.hideModal;
            btnWrap.appendChild(btnClose);
            body.appendChild(btnWrap);

            ui.showModal('AT Terminal', [body]);

            var modalEl = document.querySelector('.modal');
            if (modalEl) {
                modalEl.style.width = 'min(680px, 92vw)';
                modalEl.style.maxWidth = '92vw';
                modalEl.style.boxSizing = 'border-box';
            }

            var inEl = document.getElementById('odu-term-in');
            var outEl = document.getElementById('odu-term-out');
            var sendBtn = document.getElementById('odu-term-send');
            inEl.focus();

            function executeCmd(overrideCmd) {
                var cmd = (overrideCmd !== undefined ? overrideCmd : inEl.value).trim();
                if (!cmd) return;
                if (!/^AT/i.test(cmd)) cmd = 'AT' + cmd;

                var qDiv = document.createElement('div');
                qDiv.style.color = '#38bdf8';
                qDiv.style.marginTop = '8px';
                qDiv.innerText = '> ' + cmd;
                outEl.appendChild(qDiv);

                var waitDiv = document.createElement('div');
                waitDiv.style.color = '#94a3b8';
                waitDiv.innerText = 'Executing...';
                outEl.appendChild(waitDiv);
                outEl.scrollTop = outEl.scrollHeight;

                inEl.value = '';
                inEl.disabled = true;
                sendBtn.disabled = true;

                fs.exec_direct('/usr/libexec/aod4101zy-at.sh', [cmd]).then(function(res) {
                    waitDiv.innerText = (res && res.trim() !== '') ? res.trim() : 'OK';
                    waitDiv.style.color = '#f8fafc';
                    outEl.scrollTop = outEl.scrollHeight;
                }).catch(function(e) {
                    waitDiv.innerText = 'Error: ' + e;
                    waitDiv.style.color = '#ef4444';
                }).finally(function() {
                    inEl.disabled = false;
                    sendBtn.disabled = false;
                    inEl.focus();
                });
            }

            sendBtn.onclick = function() { executeCmd(); };
            inEl.onkeypress = function(e) { if (e.key === 'Enter') executeCmd(); };
            body.querySelectorAll('.at-preset-btn').forEach(function(pb) {
                pb.onclick = function() { executeCmd(pb.getAttribute('data-cmd')); };
            });
        });

        container.querySelector('#odu-sms-btn').addEventListener('click', function() {
            function escHtml(s) {
                return String(s == null ? '' : s)
                    .replace(/&/g, '&amp;')
                    .replace(/</g, '&lt;')
                    .replace(/>/g, '&gt;')
                    .replace(/"/g, '&quot;');
            }

            var body = document.createElement('div');
            body.innerHTML =
                '<div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px; gap:8px; flex-wrap:wrap;">' +
                '<div id="odu-sms-meta" style="font-size:12.5px; color:#94a3b8;">Loading SMS inbox...</div>' +
                '<div style="display:flex; gap:8px;">' +
                '<button class="btn action-btn" id="odu-sms-refresh" style="height:28px !important; font-size:12px !important; border-color:rgba(16,185,129,0.75) !important;">Refresh</button>' +
                '<button class="btn action-btn" id="odu-sms-delall" style="height:28px !important; font-size:12px !important; border-color:rgba(220,38,38,0.75) !important; color:#fca5a5 !important;">Delete All</button>' +
                '</div></div>' +
                '<div id="odu-sms-list" style="background:#0f172a; border:1px solid rgba(255,255,255,0.1); border-radius:8px; padding:12px; min-height:240px; max-height:58vh; overflow-y:auto;"></div>';

            var btnWrap = document.createElement('div');
            btnWrap.className = 'right';
            btnWrap.style.marginTop = '12px';
            var btnClose = document.createElement('button');
            btnClose.className = 'btn';
            btnClose.innerText = 'Close';
            btnClose.onclick = ui.hideModal;
            btnWrap.appendChild(btnClose);
            body.appendChild(btnWrap);

            ui.showModal('SMS Inbox', [body]);

            var modalEl = document.querySelector('.modal');
            if (modalEl) {
                modalEl.style.width = 'min(700px, 94vw)';
                modalEl.style.maxWidth = '94vw';
                modalEl.style.boxSizing = 'border-box';
            }

            var metaEl = document.getElementById('odu-sms-meta');
            var listEl = document.getElementById('odu-sms-list');
            var refreshBtn = document.getElementById('odu-sms-refresh');
            var delAllBtn = document.getElementById('odu-sms-delall');

            function loadSms(action) {
                metaEl.innerText = 'Loading SMS inbox...';
                refreshBtn.disabled = true;
                fs.exec_direct('/usr/libexec/aod4101zy-sms.sh', [action || 'list']).then(function(res) {
                    var data;
                    try { data = JSON.parse((res || '').trim()); } catch (e) { data = null; }
                    if (!data || data.status === 'error') {
                        metaEl.innerText = 'Failed to read SMS inbox.';
                        listEl.innerHTML = '<div style="color:#f87171; padding:12px;">Could not fetch SMS from AOD4101ZY.</div>';
                        return;
                    }
                    var msgs = Array.isArray(data.messages) ? data.messages : [];
                    metaEl.innerText = 'Messages: ' + (data.used != null ? data.used : msgs.length) + ' / ' + (data.total || 60);
                    delAllBtn.disabled = msgs.length === 0;
                    if (msgs.length === 0) {
                        listEl.innerHTML = '<div style="color:#64748b; text-align:center; padding:40px 10px;">Inbox is empty.</div>';
                        return;
                    }
                    listEl.innerHTML = '';
                    msgs.forEach(function(m) {
                        var card = document.createElement('div');
                        card.style.cssText = 'border:1px solid rgba(255,255,255,0.1); background:rgba(30,41,59,0.55); border-radius:8px; padding:10px 12px; margin-bottom:10px;';
                        var isUnread = /UNREAD/i.test(m.status || '');
                        var msgIndex = (m.index != null ? m.index : m.id);
                        card.innerHTML =
                            '<div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:6px; flex-wrap:wrap;">' +
                            '<div><b style="color:#f8fafc; font-size:13.5px;">' + escHtml(m.sender || 'Unknown') + '</b>' +
                            (isUnread ? ' <span style="font-size:10px; padding:1px 6px; border-radius:999px; background:rgba(16,185,129,0.2); color:#34d399; font-weight:700; margin-left:4px;">UNREAD</span>' : '') +
                            '</div>' +
                            '<div style="display:flex; align-items:center; gap:8px;">' +
                            '<span style="font-size:11px; color:#94a3b8;">' + escHtml(m.time || '') + '</span>' +
                            '<button class="btn action-btn sms-del-one" style="height:24px !important; padding:2px 8px !important; font-size:11px !important; border-color:rgba(220,38,38,0.65) !important; color:#fca5a5 !important;">Delete</button>' +
                            '</div></div>' +
                            '<div style="color:#e2e8f0; font-size:13px; line-height:1.5; white-space:pre-wrap; word-break:break-word;">' + escHtml(m.body || '') + '</div>';
                        var delBtn = card.querySelector('.sms-del-one');
                        delBtn.onclick = function() {
                            if (!confirm('Delete this SMS from ' + (m.sender || 'Unknown') + '?')) return;
                            delBtn.disabled = true;
                            fs.exec_direct('/usr/libexec/aod4101zy-sms.sh', ['delete', String(msgIndex)]).then(function() {
                                loadSms('list');
                            }).catch(function(e) {
                                delBtn.disabled = false;
                                ui.addNotification(null, E('p', 'Failed to delete SMS: ' + e), 'error');
                            });
                        };
                        listEl.appendChild(card);
                    });
                }).catch(function(e) {
                    metaEl.innerText = 'Error reading SMS.';
                    listEl.innerHTML = '<div style="color:#f87171; padding:12px;">' + escHtml(String(e)) + '</div>';
                }).finally(function() {
                    refreshBtn.disabled = false;
                });
            }

            refreshBtn.onclick = function() { loadSms('refresh'); };
            delAllBtn.onclick = function() {
                if (!confirm('Delete ALL SMS messages from the inbox?')) return;
                delAllBtn.disabled = true;
                fs.exec_direct('/usr/libexec/aod4101zy-sms.sh', ['delete_all']).then(function() {
                    loadSms('list');
                }).catch(function(e) {
                    delAllBtn.disabled = false;
                    ui.addNotification(null, E('p', 'Failed to delete all SMS: ' + e), 'error');
                });
            };

            loadSms('list');
        });

        container.querySelector('#odu-settings-btn').addEventListener('click', function() {
            uci.load('aod4101zy').then(function() {
                var oduIp = uci.get('aod4101zy', 'main', 'ip') || '192.168.0.1';
                var oduUser = uci.get('aod4101zy', 'main', 'user') || 'root';
                var oduPass = uci.get('aod4101zy', 'main', 'pass') || '1234';
                var lockMode = uci.get('aod4101zy', 'main', 'lock_mode') || '1';
                var schedEnabled = uci.get('aod4101zy', 'main', 'sched_reboot') === '1';
                var schedTime = uci.get('aod4101zy', 'main', 'sched_time') || '04:00';

                var body = document.createElement('div');
                body.innerHTML =
                    '<ul class="cbi-tabmenu">' +
                    '<li class="cbi-tab" id="tab-config"><a href="javascript:void(0);">Config</a></li>' +
                    '<li class="cbi-tab-disabled" id="tab-schedule"><a href="javascript:void(0);">Reboot Schedule</a></li>' +
                    '</ul>' +
                    '<div id="container-config" style="margin-top:15px;">' +
                    '<div class="cbi-value"><label class="cbi-value-title">ODU IP Address</label><div class="cbi-value-field"><input type="text" id="cfg-ip" class="cbi-input-text" value="' + oduIp + '" placeholder="192.168.0.1"></div></div>' +
                    '<div class="cbi-value"><label class="cbi-value-title">SSH Username</label><div class="cbi-value-field"><input type="text" id="cfg-user" class="cbi-input-text" value="' + oduUser + '" placeholder="root"></div></div>' +
                    '<div class="cbi-value"><label class="cbi-value-title">SSH Password</label><div class="cbi-value-field"><input type="text" id="cfg-pass" class="cbi-input-text" value="' + oduPass + '" placeholder="1234"></div></div>' +
                    '<div class="cbi-value"><label class="cbi-value-title">AT+EMMCHLCK Mode</label><div class="cbi-value-field"><select id="cfg-lock-mode" class="cbi-input-select">' +
                    '<option value="1"' + (lockMode === '1' ? ' selected' : '') + '>1 - Lock (Recommended)</option>' +
                    '<option value="2"' + (lockMode === '2' ? ' selected' : '') + '>2 - Lock (Persistent)</option>' +
                    '<option value="3"' + (lockMode === '3' ? ' selected' : '') + '>3 - Lock (Mode 3)</option>' +
                    '</select></div></div>' +
                    '</div>' +
                    '<div id="container-schedule" style="display:none; margin-top:15px;">' +
                    '<div class="cbi-value"><label class="cbi-value-title">Enable Scheduled Reboot</label><div class="cbi-value-field"><input type="checkbox" id="cfg-sched-enable"' + (schedEnabled ? ' checked' : '') + '></div></div>' +
                    '<div class="cbi-value"><label class="cbi-value-title">Reboot Time (24h, clock)</label><div class="cbi-value-field"><input type="time" id="cfg-sched-time" class="cbi-input-text" value="' + schedTime + '"></div></div>' +
                    '<div class="right" style="margin-top:15px;"><button class="btn cbi-button-action important" id="btn-save-schedule">Save Schedule</button></div>' +
                    '</div>';

                var btnWrap = document.createElement('div');
                btnWrap.className = 'right';
                btnWrap.style.marginTop = '18px';
                var btnCancel = document.createElement('button');
                btnCancel.className = 'btn';
                btnCancel.innerText = 'Close';
                btnCancel.onclick = ui.hideModal;
                btnWrap.appendChild(btnCancel);

                var btnSave = document.createElement('button');
                btnSave.className = 'btn cbi-button-action important';
                btnSave.innerText = 'Save & Apply';
                btnSave.id = 'btn-save-settings';
                btnWrap.appendChild(btnSave);

                body.appendChild(btnWrap);
                ui.showModal('Settings', [body]);

                var tConfig = document.getElementById('tab-config');
                var tSchedule = document.getElementById('tab-schedule');
                var cConfig = document.getElementById('container-config');
                var cSchedule = document.getElementById('container-schedule');

                tConfig.onclick = function() {
                    tConfig.className = 'cbi-tab';
                    tSchedule.className = 'cbi-tab-disabled';
                    cConfig.style.display = 'block';
                    cSchedule.style.display = 'none';
                    btnSave.style.display = 'inline-block';
                };
                tSchedule.onclick = function() {
                    tSchedule.className = 'cbi-tab';
                    tConfig.className = 'cbi-tab-disabled';
                    cSchedule.style.display = 'block';
                    cConfig.style.display = 'none';
                    btnSave.style.display = 'none';
                };

                btnSave.onclick = function() {
                    var newIp = (document.getElementById('cfg-ip').value.trim() || '192.168.0.1').replace(/[^a-zA-Z0-9.:_-]/g, '');
                    var newUser = (document.getElementById('cfg-user').value.trim() || 'root').replace(/[^a-zA-Z0-9._-]/g, '');
                    var newPass = document.getElementById('cfg-pass').value.replace(/"/g, '');
                    var newMode = (document.getElementById('cfg-lock-mode').value || '1').replace(/[^123]/g, '') || '1';
                    btnSave.innerText = 'Saving...';
                    btnSave.disabled = true;

                    var cmds = [
                        'uci set aod4101zy.main.ip="' + newIp + '"',
                        'uci set aod4101zy.main.user="' + newUser + '"',
                        'uci set aod4101zy.main.pass="' + newPass + '"',
                        'uci set aod4101zy.main.lock_mode="' + newMode + '"',
                        'uci commit aod4101zy'
                    ].join('; ');

                    fs.exec_direct('/bin/sh', ['-c', cmds]).then(function() {
                        ui.hideModal();
                        window.location.reload();
                    }).catch(function(e) {
                        ui.addNotification(null, E('p', 'Failed to save: ' + e), 'error');
                        btnSave.innerText = 'Save & Apply';
                        btnSave.disabled = false;
                    });
                };

                document.getElementById('btn-save-schedule').onclick = function() {
                    var btnSched = this;
                    var enable = document.getElementById('cfg-sched-enable').checked;
                    var time = document.getElementById('cfg-sched-time').value || '04:00';
                    var parts = time.split(':');
                    var hour = parts[0] || '4';
                    var min = parts[1] || '0';

                    btnSched.innerText = 'Saving...';
                    btnSched.disabled = true;

                    var cmds = [
                        'uci set aod4101zy.main.sched_reboot="' + (enable ? '1' : '0') + '"',
                        'uci set aod4101zy.main.sched_time="' + time + '"',
                        'uci commit aod4101zy',
                        '/usr/libexec/aod4101zy-cron.sh "' + (enable ? '1' : '0') + '" "' + min + '" "' + hour + '"'
                    ].join('; ');

                    fs.exec_direct('/bin/sh', ['-c', cmds]).then(function() {
                        ui.addNotification(null, E('p', enable ? ('Scheduled reboot enabled for ' + time + ' daily.') : 'Scheduled reboot disabled.'), 'info');
                        ui.hideModal();
                    }).catch(function(e) {
                        ui.addNotification(null, E('p', 'Failed to save schedule: ' + e), 'error');
                    }).finally(function() {
                        btnSched.innerText = 'Save Schedule';
                        btnSched.disabled = false;
                    });
                };
            });
        });

        if (window.aodUptimeTicker) clearInterval(window.aodUptimeTicker);
        window.aodUptimeTicker = setInterval(function() {
            if (isConfiguring) return;
            var el = document.getElementById('ui-uptime-val');
            if (!el || !window.aodBootTime) return;
            var up = Math.floor((Date.now() - window.aodBootTime) / 1000);
            if (up >= 0) {
                var d = Math.floor(up / 86400);
                var h = Math.floor((up % 86400) / 3600);
                var m = Math.floor((up % 3600) / 60);
                var s = up % 60;
                var upStr = '';
                if (d > 0) upStr += d + 'd ';
                if (h > 0) upStr += h + 'h ';
                if (m > 0) upStr += m + 'm ';
                upStr += s + 's';
                el.innerText = upStr;
            }
        }, 1000);

        function formatBytes(bytes) {
            if (!bytes || bytes <= 0) return '0 B';
            var k = 1024, sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
            var i = Math.floor(Math.log(bytes) / Math.log(k));
            return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
        }

        poll.add(function() {
            if (isConfiguring) return;
            return fs.exec_direct('/usr/libexec/aod4101zy-data.sh').then(function(res) {
                if (isConfiguring || !res) return;
                try {
                    var data = JSON.parse(res.trim());

                    if (data.server_link === 'OFFLINE') {
                        var st = document.getElementById('ui-state');
                        st.innerText = 'LINK DOWN';
                        st.style.color = '#f43f5e';
                        return;
                    }

                    if (data.uptime && data.uptime !== '0') {
                        var up = parseInt(data.uptime, 10);
                        if (!isNaN(up) && up > 0) {
                            window.aodBootTime = Date.now() - (up * 1000);
                            sessionStorage.setItem('aod_boot_time', window.aodBootTime);
                        }
                    }

                    // CPU & Temp
                    var cpuVal = parseInt(data.cpu, 10);
                    if (!isNaN(cpuVal)) {
                        var cCol = cpuVal >= 70 ? '#ef4444' : (cpuVal >= 35 ? '#facc15' : '#4ade80');
                        var cpuEl = document.getElementById('ui-cpu');
                        cpuEl.innerText = cpuVal + '%';
                        cpuEl.style.color = cCol;
                        document.getElementById('icon-cpu').innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="' + cCol + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="36" height="36"><rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><line x1="9" y1="1" x2="9" y2="4"/><line x1="15" y1="1" x2="15" y2="4"/><line x1="9" y1="20" x2="9" y2="23"/><line x1="15" y1="20" x2="15" y2="23"/><line x1="20" y1="9" x2="23" y2="9"/><line x1="20" y1="14" x2="23" y2="14"/><line x1="1" y1="9" x2="4" y2="9"/><line x1="1" y1="14" x2="4" y2="14"/></svg>';
                    }
                    var tEl = document.getElementById('ui-temp');
                    if (tEl && data.temp) {
                        tEl.innerText = '(' + Math.round(parseFloat(data.temp)) + '°C)';
                        tEl.style.color = tempColor(data.temp);
                    }

                    // RAM
                    var memVal = parseInt(data.mem, 10);
                    if (!isNaN(memVal)) {
                        var mCol = memVal >= 70 ? '#ef4444' : (memVal >= 35 ? '#facc15' : '#4ade80');
                        var memEl = document.getElementById('ui-mem');
                        memEl.innerText = memVal + '%';
                        memEl.style.color = mCol;
                        document.getElementById('icon-mem').innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="' + mCol + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="36" height="36"><path d="M6 19v-3"/><path d="M10 19v-3"/><path d="M14 19v-3"/><path d="M18 19v-3"/><rect x="4" y="5" width="16" height="11" rx="1"/></svg>';
                    }

                    // Operator & connection
                    setOperatorBadge(data.operator || 'Searching...');
                    document.getElementById('ui-top-mode').innerText =
                        (data.mccmnc && data.mccmnc !== '--' ? data.mccmnc : 'Searching PLMN') + ' | ' + (data.rat || '--');

                    if (data.mccmnc && /^\d{5,6}$/.test(data.mccmnc)) {
                        currentMcc = data.mccmnc.slice(0, 3);
                        currentMnc = data.mccmnc.slice(3);
                    }
                    currentServingPci = (data.pcid && data.pcid !== '--') ? data.pcid : '';
                    currentServingArfcn = (data.arfcn && data.arfcn !== '--') ? data.arfcn : '';

                    var stateEl = document.getElementById('ui-state');
                    var iconConn = document.getElementById('icon-conn');
                    if (data.state === 'CONNECTED') {
                        stateEl.innerText = 'LINK ACTIVE';
                        stateEl.style.color = '#4ade80';
                        stateEl.style.textShadow = '0 0 15px rgba(74,222,128,0.4)';
                        iconConn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="#4ade80" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="36" height="36"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>';
                    } else {
                        stateEl.innerText = 'DISCONNECTED';
                        stateEl.style.color = '#f43f5e';
                        stateEl.style.textShadow = '0 0 15px rgba(244,63,94,0.4)';
                        iconConn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="#f43f5e" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="36" height="36"><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M17.31 17.31A10.43 10.43 0 0 1 12 19c-7 0-10-7-10-7a13.23 13.23 0 0 1 7.58-6.19"/><path d="m2 2 20 20"/></svg>';
                    }

                    // Traffic + Live Mbps Rate
                    var rx = parseInt(data.rx_bytes, 10) || 0;
                    var tx = parseInt(data.tx_bytes, 10) || 0;
                    var now = Date.now();
                    if (lastRx !== null && lastRateTs !== null && now > lastRateTs) {
                        var dt = (now - lastRateTs) / 1000;
                        var rxMbps = Math.max(0, ((rx - lastRx) * 8) / (dt * 1000000));
                        var txMbps = Math.max(0, ((tx - lastTx) * 8) / (dt * 1000000));
                        document.getElementById('ui-rx-rate').innerText = '↓ ' + rxMbps.toFixed(2) + ' MBPS';
                        document.getElementById('ui-tx-rate').innerText = '↑ ' + txMbps.toFixed(2) + ' MBPS';
                    }
                    lastRx = rx; lastTx = tx; lastRateTs = now;
                    document.getElementById('ui-rx-bytes').innerText = formatBytes(rx);
                    document.getElementById('ui-tx-bytes').innerText = formatBytes(tx);

                    // Ethernet
                    var ethEl = document.getElementById('ui-ethlink');
                    if (data.eth_link === 'yes' && data.eth_speed && data.eth_speed !== 'Unknown') {
                        ethEl.innerText = data.eth_speed + ' (' + (data.eth_duplex || 'Full') + ')';
                        ethEl.style.color = '#4ade80';
                    } else {
                        ethEl.innerText = 'LINK DOWN';
                        ethEl.style.color = '#ef4444';
                    }

                    // Primary Cell
                    document.getElementById('ui-band').innerText =
                        (data.band && data.band !== '--') ? (data.band + (data.duplex && data.duplex !== '--' ? ' (' + data.duplex + ')' : '')) : '--';
                    document.getElementById('ui-rat').innerText = data.rat || '--';
                    document.getElementById('ui-arfcn').innerText = data.arfcn || '--';
                    document.getElementById('ui-pcid').innerText = data.pcid || '--';
                    document.getElementById('ui-cid').innerText =
                        (data.cell_id_hex && data.cell_id_hex !== '--')
                            ? (data.cell_id_hex + (data.cell_id_dec && data.cell_id_dec !== '--' ? ' (' + data.cell_id_dec + ')' : ''))
                            : '--';
                    document.getElementById('ui-tac').innerText = data.tac || '--';

                    // Lock status
                    currentLockState = data.lock_state || '0';
                    var isLocked = currentLockState !== '0' && currentLockState !== '';
                    var lockEl = document.getElementById('ui-lock-status');
                    if (isLocked) {
                        lockEl.innerText = 'Locked' + (data.lock_pci && data.lock_pci !== '--' ? ' (PCI ' + data.lock_pci + ' / ' + data.lock_arfcn + ')' : '');
                        lockEl.style.color = '#38bdf8';
                    } else {
                        lockEl.innerText = 'Unlocked (Auto)';
                        lockEl.style.color = '#94a3b8';
                    }
                    updateUnlockBtn(isLocked);

                    // RF Metrics
                    var rsrp = parseFloat(data.rsrp);
                    var rsrq = parseFloat(data.rsrq);
                    var sinr = parseFloat(data.sinr);

                    var rsrpEl = document.getElementById('ui-rsrp');
                    if (!isNaN(rsrp)) {
                        rsrpEl.innerText = rsrp + ' dBm';
                        rsrpEl.style.color = rsrp >= -85 ? '#4ade80' : (rsrp >= -100 ? '#fbbf24' : '#f43f5e');
                    } else { rsrpEl.innerText = '--'; rsrpEl.style.color = '#e2e8f0'; }

                    var rsrqEl = document.getElementById('ui-rsrq');
                    if (!isNaN(rsrq)) {
                        rsrqEl.innerText = rsrq + ' dB';
                        rsrqEl.style.color = rsrq >= -9 ? '#4ade80' : (rsrq >= -13 ? '#fbbf24' : '#f43f5e');
                    } else { rsrqEl.innerText = '--'; rsrqEl.style.color = '#f472b6'; }

                    var sinrEl = document.getElementById('ui-sinr');
                    if (!isNaN(sinr)) {
                        sinrEl.innerText = sinr + ' dB';
                        sinrEl.style.color = sinr >= 20 ? '#4ade80' : (sinr >= 10 ? '#fbbf24' : '#f43f5e');
                    } else { sinrEl.innerText = '--'; sinrEl.style.color = '#38bdf8'; }

                    // Signal Quality %
                    var qRsrp = isNaN(rsrp) ? 0 : Math.max(0, Math.min(100, ((rsrp + 115) / 55) * 100));
                    var qRsrq = isNaN(rsrq) ? 50 : Math.max(0, Math.min(100, ((rsrq + 18) / 9) * 100));
                    var qSinr = isNaN(sinr) ? 0 : Math.max(0, Math.min(100, (sinr / 30) * 100));
                    var sigQuality = Math.round((qRsrp * 0.6) + (qRsrq * 0.2) + (qSinr * 0.2));
                    document.getElementById('ui-sig-pct').innerText = sigQuality + '%';

                    var activeBars = sigQuality >= 80 ? 5 : sigQuality >= 60 ? 4 : sigQuality >= 40 ? 3 : sigQuality >= 20 ? 2 : sigQuality > 0 ? 1 : 0;
                    var barCoords = [{x:2,y:17,h:5},{x:6.5,y:14,h:8},{x:11,y:11,h:11},{x:15.5,y:8,h:14},{x:20,y:5,h:17}];
                    var sigSvg = '<svg viewBox="0 0 24 24" fill="none" width="36" height="36">';
                    for (var i = 0; i < 5; i++) {
                        sigSvg += '<rect x="' + barCoords[i].x + '" y="' + barCoords[i].y + '" width="3" height="' + barCoords[i].h + '" rx="0.5" fill="' + (i < activeBars ? '#38bdf8' : '#334155') + '"/>';
                    }
                    sigSvg += '</svg>';
                    document.getElementById('icon-sig').innerHTML = sigSvg;

                    // Secondary Cell (CA)
                    var caEl = document.getElementById('ui-ca-status');
                    if (data.ca_active === '1') {
                        caEl.innerText = 'Active (' + data.ca_scc_count + ' SCC)';
                        caEl.style.color = '#03dac6';
                    } else {
                        caEl.innerText = 'Inactive';
                        caEl.style.color = '#cf6679';
                    }

                    // RF Antenna & Hardware Diagnostics
                    document.getElementById('ui-trs-rsrp').innerText = (data.trs_rsrp && data.trs_rsrp !== '--') ? (data.trs_rsrp + ' dBm') : '--';
                    document.getElementById('ui-trs-sinr').innerText = (data.trs_sinr && data.trs_sinr !== '--') ? (data.trs_sinr + ' dB') : '--';
                    document.getElementById('ui-ssb-rsrp').innerText = (data.ssb_rsrp && data.ssb_rsrp !== '--') ? (data.ssb_rsrp + ' dBm') : '--';
                    document.getElementById('ui-ssb-sinr').innerText = (data.ssb_sinr && data.ssb_sinr !== '--') ? (data.ssb_sinr + ' dB') : '--';
                    document.getElementById('ui-pointa').innerText = data.point_a_arfcn || '--';

                    function setTemp(id, val) {
                        var el = document.getElementById(id);
                        if (!el) return;
                        el.innerText = (val && val !== '0') ? (val + ' °C') : '--';
                        el.style.color = (val && val !== '0') ? tempColor(val) : '#94a3b8';
                    }
                    setTemp('ui-t-soc', data.temp);
                    setTemp('ui-t-md5g', data.temp_md5g);
                    setTemp('ui-t-nrpa', data.temp_nrpa);
                    var rfEl = document.getElementById('ui-t-rf');
                    if (rfEl) {
                        rfEl.innerText = (data.temp_rf || '--') + ' °C / ' + (data.temp_mdrf || '--') + ' °C';
                        rfEl.style.color = tempColor(data.temp_mdrf);
                    }
                    document.getElementById('ui-fw').innerText = (data.wan_iface || '--') + ' · ' + (data.fw_ver || '--');
                } catch (e) {}
            });
        }, 3);

        return container;
    }
});
