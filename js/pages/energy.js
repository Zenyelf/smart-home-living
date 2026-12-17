import { getRoomIconSvg } from '../icons.js';
import { navigate } from '../router.js';

export const meta = {
  title: 'Energy Usage',
  subtitle: 'Monitor electricity consumption, estimated costs, and top devices.'
};

// Database-ready monthly dataset (swap with API/DB fetch later)
const MONTHLY_ENERGY_DATA = [
  { month: 'Jan', kwh: 218.4, cost: 315800, temp: 27 },
  { month: 'Feb', kwh: 192.1, cost: 277800, temp: 28 },
  { month: 'Mar', kwh: 184.5, cost: 266800, temp: 29 },
  { month: 'Apr', kwh: 162.8, cost: 235400, temp: 28 },
  { month: 'May', kwh: 171.0, cost: 247200, temp: 27 },
  { month: 'Jun', kwh: 141.2, cost: 204100, temp: 31 },
  { month: 'Jul', kwh: 157.32, cost: 227500, temp: 28 },
  { month: 'Aug', kwh: 178.9, cost: 258700, temp: 29 },
  { month: 'Sep', kwh: 214.6, cost: 310300, temp: 30 },
  { month: 'Oct', kwh: 226.4, cost: 327400, temp: 28 },
  { month: 'Nov', kwh: 196.2, cost: 283700, temp: 27 },
  { month: 'Dec', kwh: 208.8, cost: 301900, temp: 28 }
];

// Database-ready yearly CO2 footprint dataset (kg CO2 / year)
const CARBON_YEARLY_DATA = [
  { year: 2021, kg: 1420 },
  { year: 2022, kg: 1180 },
  { year: 2023, kg: 960 },
  { year: 2024, kg: 1140 },
  { year: 2025, kg: 930 },
  { year: 2026, kg: 1010 }
];

const ENERGY_PAD_X = 16;
const CARBON_PAD_X = 24;

let selectedMonthIdx = 6; // Default: Jul
let selectedCarbonIdx = 3; // Default: 2024
let mobileEnergyTab = 'overview'; // 'overview' | 'analytics'

function formatRupiah(amount) {
  return 'Rp ' + Math.round(amount).toLocaleString('id-ID');
}

function buildSmoothPath(points) {
  if (points.length < 2) return '';
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i === 0 ? i : i - 1];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2 < points.length ? i + 2 : i + 1];

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

function renderEnergyTempChart(data, activeIdx) {
  const W = 520;
  const H = 200;
  const padTop = 36;
  const padBottom = 26;
  const padX = ENERGY_PAD_X;
  const chartH = H - padTop - padBottom;
  const stepX = (W - padX * 2) / data.length;
  const barW = 18;

  const maxKwh = Math.max(...data.map((d) => d.kwh), 1) * 1.1;
  const minTemp = Math.min(...data.map((d) => d.temp)) - 2;
  const maxTemp = Math.max(...data.map((d) => d.temp)) + 1;

  const tempPoints = data.map((d, i) => {
    const cx = padX + stepX * i + stepX / 2;
    const norm = (d.temp - minTemp) / Math.max(1, maxTemp - minTemp);
    const cy = padTop + chartH - norm * (chartH * 0.85);
    return { x: cx, y: cy };
  });

  const curvePath = buildSmoothPath(tempPoints);
  const active = data[activeIdx];
  const activePt = tempPoints[activeIdx];

  // Keep tooltip pill inside SVG bounds
  // The chart scales down on small screens, so the label needs to be larger there
  const isNarrow = window.innerWidth <= 960;
  const fontSize = isNarrow ? 18 : 14;
  const pillW = isNarrow ? 320 : 254;
  const pillH = isNarrow ? 42 : 34;
  const pillX = Math.max(4, Math.min(W - pillW - 4, activePt.x - pillW / 2));
  const pillY = Math.max(2, activePt.y - pillH - 14);

  return `
    <svg viewBox="0 0 ${W} ${H}" aria-label="Monthly Energy and Temperature Chart">
      <!-- Subtle horizontal grid lines -->
      ${[0.25, 0.5, 0.75, 1]
        .map((ratio) => {
          const y = padTop + chartH * (1 - ratio);
          return `<line x1="${padX}" y1="${y.toFixed(1)}" x2="${W - padX}" y2="${y.toFixed(1)}" stroke="#ECE9DF" stroke-width="1"/>`;
        })
        .join('')}

      <!-- Monthly Energy Bars -->
      ${data
        .map((d, i) => {
          const cx = padX + stepX * i + stepX / 2;
          const barH = Math.max(14, (d.kwh / maxKwh) * chartH);
          const x = cx - barW / 2;
          const y = padTop + chartH - barH;
          const isSel = i === activeIdx;
          return `
            <g class="month-bar-group ${isSel ? 'is-selected' : ''}">
              <rect x="${(cx - stepX / 2).toFixed(1)}" y="${padTop}" width="${stepX.toFixed(1)}" height="${chartH + 22}" fill="transparent"/>
              <rect class="month-bar-rect" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW}" height="${barH.toFixed(1)}" rx="5"/>
              <text class="month-label" x="${cx.toFixed(1)}" y="${H - 6}" text-anchor="middle">${d.month}</text>
            </g>
          `;
        })
        .join('')}

      <!-- Temperature Curve -->
      <path d="${curvePath}" fill="none" stroke="#5A6B58" stroke-width="2" stroke-linecap="round"/>

      <!-- Active Temperature Dot -->
      <circle cx="${activePt.x.toFixed(1)}" cy="${activePt.y.toFixed(1)}" r="5" fill="#5A6B58" stroke="#FCFBF8" stroke-width="2"/>

      <!-- Floating Tooltip Pill -->
      <g transform="translate(${pillX.toFixed(1)}, ${pillY.toFixed(1)})" style="pointer-events:none;">
        <rect width="${pillW}" height="${pillH}" rx="${pillH / 2}" fill="#FFFFFF" stroke="#E3DFD3" stroke-width="1"/>
        <text x="${pillW / 2}" y="${pillH / 2 + fontSize * 0.36}" text-anchor="middle" font-size="${fontSize}" font-weight="700" fill="#2C302B">
          ${active.month} · ${active.kwh} kWh · ${formatRupiah(active.cost)}
        </text>
      </g>
    </svg>
  `;
}

function renderCarbonChart(data, activeIdx) {
  const W = 680;
  const H = 165;
  const padTop = 36;
  const padBottom = 28;
  const padX = CARBON_PAD_X;
  const chartH = H - padTop - padBottom;
  const stepX = (W - padX * 2) / Math.max(1, data.length - 1);

  const minVal = Math.min(...data.map((d) => d.kg)) * 0.78;
  const maxVal = Math.max(...data.map((d) => d.kg)) * 1.12;

  const pts = data.map((d, i) => ({
    x: padX + stepX * i,
    y: padTop + chartH - ((d.kg - minVal) / Math.max(1, maxVal - minVal)) * chartH
  }));

  const linePath = buildSmoothPath(pts);
  const baseY = padTop + chartH;
  const areaPath = `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${baseY} L ${pts[0].x.toFixed(1)} ${baseY} Z`;
  const activePt = pts[activeIdx];

  return `
    <svg viewBox="0 0 ${W} ${H}" aria-label="Yearly Carbon Footprint Chart">
      <defs>
        <linearGradient id="carbonGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#5A6B58" stop-opacity="0.22"/>
          <stop offset="100%" stop-color="#5A6B58" stop-opacity="0.01"/>
        </linearGradient>
      </defs>

      <!-- Grid lines -->
      ${[0, 0.33, 0.66, 1]
        .map((r) => {
          const y = padTop + chartH * r;
          return `<line x1="${padX}" y1="${y.toFixed(1)}" x2="${W - padX}" y2="${y.toFixed(1)}" stroke="#ECE9DF" stroke-width="1"/>`;
        })
        .join('')}

      ${pts
        .map(
          (p) => `<line x1="${p.x.toFixed(1)}" y1="${padTop}" x2="${p.x.toFixed(1)}" y2="${baseY}" stroke="#F1EFE7" stroke-width="1"/>`
        )
        .join('')}

      <!-- Area + Curve -->
      <path d="${areaPath}" fill="url(#carbonGrad)"/>
      <path d="${linePath}" fill="none" stroke="#5A6B58" stroke-width="2.2" stroke-linecap="round"/>

      <!-- Selected Year Dashed Line & Leaf Badge -->
      <line x1="${activePt.x.toFixed(1)}" y1="${padTop - 8}" x2="${activePt.x.toFixed(1)}" y2="${baseY}" stroke="#5A6B58" stroke-width="1.4" stroke-dasharray="4 4"/>
      <circle cx="${activePt.x.toFixed(1)}" cy="${activePt.y.toFixed(1)}" r="5" fill="#5A6B58" stroke="#FCFBF8" stroke-width="2"/>

      <g transform="translate(${(activePt.x - 12).toFixed(1)}, ${padTop - 32})">
        <circle cx="12" cy="12" r="12" fill="#5A6B58"/>
        <path d="M9 15c0-4 3-7 7-7 0 4-3 7-7 7Z" fill="#FCFBF8"/>
        <line x1="8" y1="16" x2="11" y2="13" stroke="#FCFBF8" stroke-width="1.3" stroke-linecap="round"/>
      </g>

      <!-- Interactive Year Hit Targets & Labels -->
      ${data
        .map((d, i) => {
          const p = pts[i];
          const isSel = i === activeIdx;
          return `
            <g>
              <rect x="${(p.x - 28).toFixed(1)}" y="${padTop}" width="56" height="${chartH + 26}" fill="transparent"/>
              <text class="carbon-year-label ${isSel ? 'is-selected' : ''}" x="${p.x.toFixed(1)}" y="${H - 6}" text-anchor="middle">${d.year}</text>
            </g>
          `;
        })
        .join('')}
    </svg>
  `;
}

function formatCarbonReadout({ year, kg }) {
  return `${year} · ${kg.toLocaleString('en-US')} kg CO₂`;
}

// Press or drag across a chart. toIndex turns an SVG x position into a data
// index. onSelect must redraw only inside the page, never replace `wrap`,
// because `wrap` holds the pointer capture.
function setupChartDrag(wrap, toIndex, onSelect) {
  const selectAt = (clientX) => {
    const svg = wrap.querySelector('svg');
    const rect = svg.getBoundingClientRect();
    const { width: W } = svg.viewBox.baseVal;
    onSelect(toIndex(((clientX - rect.left) / rect.width) * W, W));
  };

  wrap.onpointerdown = (e) => {
    if (e.button !== 0) return;
    wrap.setPointerCapture(e.pointerId);
    wrap.classList.add('is-dragging');
    selectAt(e.clientX);
  };
  wrap.onpointermove = (e) => {
    if (wrap.hasPointerCapture(e.pointerId)) selectAt(e.clientX);
  };
  wrap.onlostpointercapture = () => wrap.classList.remove('is-dragging');
}

const clampIndex = (i, data) => Math.max(0, Math.min(data.length - 1, i));

function setupEnergyDrag(container) {
  const wrap = container.querySelector('.energy-svg-wrap');
  // Desktop and mobile show the same three figures, in the same order
  const isMobile = Boolean(container.querySelector('.energy-mobile-wrap'));
  const [kwh, cost, temp] = container.querySelectorAll(isMobile ? '.energy-mobile-summary-val' : '.energy-stat-value');

  setupChartDrag(
    wrap,
    // Each month owns an equal-width column
    (x, W) => {
      const stepX = (W - ENERGY_PAD_X * 2) / MONTHLY_ENERGY_DATA.length;
      return clampIndex(Math.floor((x - ENERGY_PAD_X) / stepX), MONTHLY_ENERGY_DATA);
    },
    (idx) => {
      if (idx === selectedMonthIdx) return;
      selectedMonthIdx = idx;
      const month = MONTHLY_ENERGY_DATA[idx];
      wrap.innerHTML = renderEnergyTempChart(MONTHLY_ENERGY_DATA, idx);
      kwh.textContent = `${month.kwh} kWh${isMobile ? '' : '/month'}`;
      cost.textContent = formatRupiah(month.cost);
      temp.textContent = `${month.temp} °C`;
    }
  );
}

function setupCarbonDrag(container) {
  const wrap = container.querySelector('.carbon-svg-wrap');
  const readout = container.querySelector('.carbon-readout');

  setupChartDrag(
    wrap,
    // Years sit on evenly spaced points, so pick the nearest one
    (x, W) => {
      const stepX = (W - CARBON_PAD_X * 2) / Math.max(1, CARBON_YEARLY_DATA.length - 1);
      return clampIndex(Math.round((x - CARBON_PAD_X) / stepX), CARBON_YEARLY_DATA);
    },
    (idx) => {
      if (idx === selectedCarbonIdx) return;
      selectedCarbonIdx = idx;
      wrap.innerHTML = renderCarbonChart(CARBON_YEARLY_DATA, idx);
      readout.textContent = formatCarbonReadout(CARBON_YEARLY_DATA[idx]);
    }
  );
}

function computeCategoryBreakdown(devices) {
  const buckets = {
    Cooling: { color: '#5A6B58', watts: 0 },
    Lighting: { color: '#D96B5B', watts: 0 },
    Appliances: { color: '#E2A03F', watts: 0 },
    Standby: { color: '#A9B9A6', watts: 0 }
  };

  devices.forEach((d) => {
    if (!d.isOn) {
      buckets.Standby.watts += 4; // subtle standby draw
      return;
    }
    const w = d.watts || 15;
    if (d.category === 'Air Conditioner' || d.category === 'Humidifier') {
      buckets.Cooling.watts += w;
    } else if (d.category === 'Lighting') {
      buckets.Lighting.watts += w;
    } else {
      buckets.Appliances.watts += w;
    }
  });

  const total = Object.values(buckets).reduce((sum, b) => sum + b.watts, 0) || 1;
  return Object.entries(buckets).map(([name, info]) => ({
    name,
    color: info.color,
    watts: info.watts,
    pct: Math.round((info.watts / total) * 100)
  }));
}

function renderDonutSvg(segments) {
  const r = 68;
  const c = 2 * Math.PI * r;
  let offset = 0;

  return `
    <svg viewBox="0 0 176 176" aria-label="Energy Breakdown Donut Chart">
      <circle cx="88" cy="88" r="${r}" fill="none" stroke="#EAE6DC" stroke-width="18"/>
      ${segments
        .map((seg) => {
          const dash = Math.max(0, (seg.pct / 100) * c - 4);
          const el = `
            <circle
              cx="88"
              cy="88"
              r="${r}"
              fill="none"
              stroke="${seg.color}"
              stroke-width="18"
              stroke-dasharray="${dash.toFixed(2)} ${(c - dash).toFixed(2)}"
              stroke-dashoffset="${(-offset).toFixed(2)}"
              stroke-linecap="butt"
            />
          `;
          offset += (seg.pct / 100) * c;
          return el;
        })
        .join('')}
    </svg>
  `;
}

// Mobile Overview / Analytics tabs
function bindEnergyTabs(container, store) {
  container.querySelectorAll('[data-energy-tab]').forEach((btn) => {
    btn.onclick = () => {
      const nextTab = btn.dataset.energyTab;
      if (nextTab === mobileEnergyTab) return;
      mobileEnergyTab = nextTab;
      render(container, store);
      // Only on a tab change, so toggling a room doesn't replay the animation
      container
        .querySelector('.energy-mobile-wrap')
        .classList.add(nextTab === 'overview' ? 'enter-from-left' : 'enter-from-right');
    };
  });
}

export function render(container, store) {
  const state = store.getState();
  const activeMonth = MONTHLY_ENERGY_DATA[selectedMonthIdx] || MONTHLY_ENERGY_DATA[6];
  const activeCarbon = CARBON_YEARLY_DATA[selectedCarbonIdx] || CARBON_YEARLY_DATA[3];

  const runningDevices = state.devices.filter((d) => d.isOn);
  const liveWatts = runningDevices.reduce((sum, d) => sum + (d.watts || 0), 0);
  const breakdown = computeCategoryBreakdown(state.devices);
  const ecoScore = Math.max(45, Math.min(96, Math.round(100 - liveWatts / 18)));

  if (window.innerWidth <= 960) {
    renderMobileEnergy(container, store, {
      state,
      activeMonth,
      activeCarbon,
      runningDevices,
      liveWatts,
      breakdown,
      ecoScore
    });
    return;
  }

  container.innerHTML = `
    <div class="energy-grid">
      <!-- LEFT / MIDDLE COLUMN -->
      <div class="energy-left-col">
        <!-- 1. ENERGY & TEMPERATURE -->
        <section class="card energy-chart-card">
          <h2 class="card-title">Energy &amp; Temperature</h2>

          <div class="energy-chart-body">
            <div class="energy-svg-wrap">
              ${renderEnergyTempChart(MONTHLY_ENERGY_DATA, selectedMonthIdx)}
            </div>

            <div class="energy-stats-col">
              <div class="energy-legend-row">
                <div class="energy-legend-item">
                  <span class="legend-dot" style="background:#5A6B58;"></span>
                  <span>Temperature</span>
                </div>
                <div class="energy-legend-item">
                  <span class="legend-dot" style="background:#D96B5B;"></span>
                  <span>Energy</span>
                </div>
              </div>

              <div class="energy-stat-block">
                <span class="energy-stat-label">Energy consumption</span>
                <span class="energy-stat-value">${activeMonth.kwh} kWh/month</span>
              </div>

              <div class="energy-stat-block">
                <span class="energy-stat-label">Estimated cost</span>
                <span class="energy-stat-value">${formatRupiah(activeMonth.cost)}</span>
              </div>

              <div class="energy-stat-block">
                <span class="energy-stat-label">Average temp</span>
                <span class="energy-stat-value">${activeMonth.temp} °C</span>
              </div>
            </div>
          </div>
        </section>

        <!-- 2. ROOMS (4 VISIBLE, HORIZONTAL SCROLL, NO ADD ROOM BUTTON) -->
        <section class="energy-rooms-section">
          <div class="energy-rooms-header">
            <h2 class="card-title">Rooms</h2>
            <span class="text-muted" style="font-size:12px;">Scroll to view all ${state.rooms.length} rooms</span>
          </div>

          <div class="energy-rooms-strip">
            ${state.rooms
              .map((room) => {
                const roomDevices = state.devices.filter((d) => d.roomId === room.id);
                const activeCount = roomDevices.filter((d) => d.isOn).length;
                const isOn = activeCount > 0;

                return `
                  <article class="energy-room-tile ${isOn ? '' : 'is-off'}" data-energy-open-room="${room.id}">
                    <div class="energy-room-top">
                      <span class="energy-room-state">${isOn ? 'ON' : 'OFF'}</span>
                      <button
                        type="button"
                        class="toggle ${isOn ? 'is-on' : ''}"
                        data-energy-toggle-room="${room.id}"
                        role="switch"
                        aria-checked="${isOn}"
                        aria-label="Toggle all devices in ${room.name}"
                      ></button>
                    </div>

                    <div class="energy-room-icon">
                      ${getRoomIconSvg(room.icon, 22)}
                    </div>

                    <div>
                      <div class="energy-room-name">${room.name}</div>
                      <div class="energy-room-sub">${activeCount} active device${activeCount === 1 ? '' : 's'}</div>
                    </div>
                  </article>
                `;
              })
              .join('')}
          </div>
        </section>

        <!-- 3. CARBON FOOTPRINT CO2 -->
        <section class="card carbon-card">
          <div class="carbon-header">
            <h2 class="card-title">Carbon Footprint CO₂</h2>
            <span class="carbon-readout">${formatCarbonReadout(activeCarbon)}</span>
          </div>
          <div class="carbon-svg-wrap">
            ${renderCarbonChart(CARBON_YEARLY_DATA, selectedCarbonIdx)}
          </div>
        </section>
      </div>

      <!-- RIGHT COLUMN: LIVE POWER DRAW & ENERGY BREAKDOWN -->
      <aside class="card energy-right-card">
        <div>
          <h2 class="card-title">Live Power Draw</h2>
          <div class="live-power-box">
            <div>
              <div class="live-power-watts">${liveWatts} W</div>
              <div class="live-power-delta">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 18 13.5 8.5 8.5 13.5 1 6"/><polyline points="17 18 23 18 23 12"/></svg>
                <span>-12% vs last week</span>
              </div>
              <div class="live-power-sub">${runningDevices.length} device${runningDevices.length === 1 ? '' : 's'} currently running</div>
            </div>

            <svg width="46" height="62" viewBox="0 0 46 62" fill="none" stroke="#5A6B58" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;">
              <polygon points="26 2 4 35 22 35 18 60 42 27 24 27 26 2"/>
            </svg>
          </div>
        </div>

        <div>
          <h2 class="card-title">Energy Breakdown</h2>
          <div class="breakdown-box">
            <div class="donut-wrap">
              ${renderDonutSvg(breakdown)}
              <div class="donut-center">
                <div class="donut-center-val">${ecoScore}%</div>
                <div class="donut-center-lbl">Eco Efficiency</div>
              </div>
            </div>

            <div class="breakdown-legend">
              ${breakdown
                .map(
                  (seg) => `
                <div class="breakdown-legend-item">
                  <span class="legend-dot" style="background:${seg.color};"></span>
                  <span>${seg.name}</span>
                  <span class="breakdown-legend-pct">${seg.pct}%</span>
                </div>
              `
                )
                .join('')}
            </div>
          </div>
        </div>
      </aside>
    </div>
  `;

  // Click or drag on Energy & Temperature -> select that month
  setupEnergyDrag(container);

  // Click or drag on Carbon Footprint -> highlight the nearest year
  setupCarbonDrag(container);

  // Room cards: click card -> Dashboard with that room; click toggle -> toggle room devices
  container.querySelectorAll('[data-energy-open-room]').forEach((card) => {
    card.onclick = (e) => {
      const toggleBtn = e.target.closest('[data-energy-toggle-room]');
      const roomId = card.dataset.energyOpenRoom;

      if (toggleBtn) {
        e.stopPropagation();
        store.update((s) => {
          const targets = s.devices.filter((d) => d.roomId === roomId);
          const nextState = !targets.some((d) => d.isOn);
          targets.forEach((d) => (d.isOn = nextState));
        });
        return;
      }

      store.update((s) => {
        s.selectedRoomId = roomId;
      });
      navigate('dashboard');
    };
  });
}

function renderMobileEnergy(container, store, data) {
  const { state, activeMonth, runningDevices, liveWatts, breakdown, ecoScore } = data;
  const isOverview = mobileEnergyTab === 'overview';

  const tabsHtml = `
    <div class="energy-mobile-tabs">
      <button type="button" class="energy-mobile-tab ${isOverview ? 'is-active' : ''}" data-energy-tab="overview">Overview</button>
      <button type="button" class="energy-mobile-tab ${!isOverview ? 'is-active' : ''}" data-energy-tab="analytics">Analytics</button>
    </div>
  `;

  if (isOverview) {
    container.innerHTML = `
      <div class="energy-mobile-wrap">
        ${tabsHtml}

        <!-- Live Power Draw -->
        <section class="energy-mobile-live-card">
          <div class="energy-mobile-live-top">
            <span class="energy-mobile-live-title">Live Power Draw</span>
            <span class="energy-live-now-pill">
              <span class="energy-live-now-dot"></span>
              LIVE NOW
            </span>
          </div>

          <div class="energy-mobile-live-body">
            <div>
              <div class="energy-mobile-watts-row">
                <span class="energy-mobile-watts">${liveWatts} W</span>
                <span class="energy-live-now-dot" style="width:9px;height:9px;"></span>
              </div>
              <div class="energy-mobile-live-sub">${runningDevices.length} devices currently running</div>
              <div class="energy-mobile-delta-pill">↘ -12% vs last week</div>
            </div>

            <div class="energy-mobile-spark-col">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
              <svg width="96" height="28" viewBox="0 0 96 28" fill="none">
                <path d="M2 22 C 12 20, 16 14, 26 16 C 36 18, 42 24, 52 14 C 60 6, 66 8, 74 18 C 80 24, 88 18, 94 16" stroke="#5A6B58" stroke-width="2" stroke-linecap="round" fill="none"/>
              </svg>
            </div>
          </div>
        </section>

        <!-- Eco Efficiency + Quick Stats -->
        <div class="energy-mobile-mid-grid">
          <section class="card energy-mobile-eco-card">
            <h3 class="card-title" style="font-size:14.5px;">Eco Efficiency</h3>
            <div class="energy-mobile-donut-wrap">
              ${renderDonutSvg(breakdown)}
              <div class="energy-mobile-donut-center">
                <span class="energy-mobile-donut-pct">${ecoScore}%</span>
                <span class="energy-mobile-donut-lbl">Eco Efficiency</span>
              </div>
            </div>
            <div class="energy-mobile-eco-legend">
              <span><i class="legend-dot" style="background:#5A6B58;"></i>Cooling</span>
              <span><i class="legend-dot" style="background:#D96B5B;"></i>Lighting</span>
              <span><i class="legend-dot" style="background:#DF9A40;"></i>Appliances</span>
            </div>
          </section>

          <section class="card energy-mobile-stats-card">
            <h3 class="card-title" style="font-size:14.5px;">Quick Stats</h3>
            <div class="energy-mobile-stat-box">
              <span class="energy-mobile-stat-val">${formatRupiah(activeMonth.cost)}</span>
              <span class="energy-mobile-stat-lbl">Estimated Cost</span>
            </div>
            <div class="energy-mobile-stat-box">
              <span class="energy-mobile-stat-val">${activeMonth.temp} °C</span>
              <span class="energy-mobile-stat-lbl">Avg Temp</span>
            </div>
          </section>
        </div>

        <!-- Active Rooms -->
        <div class="energy-mobile-rooms-head">
          <h3 class="card-title" style="font-size:15.5px;">Active Rooms</h3>
          <button type="button" class="energy-mobile-add-room-btn" data-route="add-room">+ Add Room</button>
        </div>

        <div class="energy-mobile-rooms-grid">
          ${state.rooms
            .map((room) => {
              const roomDevices = state.devices.filter((d) => d.roomId === room.id);
              const activeDevs = roomDevices.filter((d) => d.isOn);
              const roomWatts = activeDevs.reduce((sum, d) => sum + (d.watts || 0), 0);
              const isOn = activeDevs.length > 0;

              return `
                <article class="energy-room-tile ${isOn ? '' : 'is-off'}" data-energy-open-room="${room.id}">
                  <div class="energy-room-top">
                    <span class="energy-room-state">${isOn ? 'ON' : 'OFF'}</span>
                    <button
                      type="button"
                      class="toggle ${isOn ? 'is-on' : ''}"
                      data-energy-toggle-room="${room.id}"
                      role="switch"
                      aria-checked="${isOn}"
                      aria-label="Toggle all devices in ${room.name}"
                    ></button>
                  </div>
                  <div class="energy-room-icon">${getRoomIconSvg(room.icon)}</div>
                  <div class="energy-room-name">${room.name}</div>
                  <div class="energy-room-sub">${activeDevs.length} devices · ${roomWatts}W</div>
                </article>
              `;
            })
            .join('')}
        </div>
      </div>
    `;

    bindEnergyTabs(container, store);

    container.querySelectorAll('[data-energy-toggle-room]').forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const roomId = btn.dataset.energyToggleRoom;
        store.update((s) => {
          const targets = s.devices.filter((d) => d.roomId === roomId);
          const next = !targets.some((d) => d.isOn);
          targets.forEach((d) => (d.isOn = next));
        });
      };
    });

    container.querySelectorAll('[data-energy-open-room]').forEach((card) => {
      card.onclick = (e) => {
        if (e.target.closest('button')) return;
        store.update((s) => {
          s.selectedRoomId = card.dataset.energyOpenRoom;
        });
        navigate('dashboard');
      };
    });
    return;
  }

  // Analytics Tab
  container.innerHTML = `
    <div class="energy-mobile-wrap">
      ${tabsHtml}

      <!-- Energy & Temperature -->
      <section class="card energy-mobile-analytics-card">
        <div class="energy-mobile-card-head">
          <h3 class="card-title" style="font-size:15px;">Energy &amp; Temperature</h3>
          <div class="energy-legend-row" style="gap:10px;font-size:11px;">
            <span class="energy-legend-item"><span class="legend-dot" style="background:#5A6B58;"></span>Temperature</span>
            <span class="energy-legend-item"><span class="legend-dot" style="background:#D96B5B;"></span>Energy</span>
          </div>
        </div>

        <div class="energy-svg-wrap">
          ${renderEnergyTempChart(MONTHLY_ENERGY_DATA, selectedMonthIdx)}
        </div>

        <div class="energy-mobile-summary-strip">
          <div class="energy-mobile-summary-item">
            <span class="energy-mobile-summary-val">${activeMonth.kwh} kWh</span>
            <span class="energy-mobile-summary-lbl">Energy</span>
          </div>
          <div class="energy-mobile-summary-item">
            <span class="energy-mobile-summary-val">${formatRupiah(activeMonth.cost)}</span>
            <span class="energy-mobile-summary-lbl">Cost</span>
          </div>
          <div class="energy-mobile-summary-item">
            <span class="energy-mobile-summary-val">${activeMonth.temp} °C</span>
            <span class="energy-mobile-summary-lbl">Avg Temp</span>
          </div>
        </div>
      </section>

      <!-- Energy Breakdown (2x2 Grid) -->
      <section class="card energy-mobile-analytics-card">
        <h3 class="card-title" style="font-size:15px;">Energy Breakdown</h3>
        <div class="energy-mobile-breakdown-grid">
          ${breakdown
            .map(
              (seg) => `
            <div class="energy-mobile-bd-item">
              <div class="energy-mobile-bd-top">
                <span>${seg.label}</span>
                <span>${seg.pct}%</span>
              </div>
              <div class="energy-mobile-bd-track">
                <div class="energy-mobile-bd-fill" style="width:${seg.pct}%;background:${seg.color};"></div>
              </div>
            </div>
          `
            )
            .join('')}
        </div>
      </section>

      <!-- Carbon Footprint CO2 -->
      <section class="card energy-mobile-analytics-card">
        <div class="energy-mobile-card-head">
          <h3 class="card-title" style="font-size:15px;">Carbon Footprint CO₂</h3>
          <span class="energy-carbon-pill">↘ -8.4% projected vs 2023</span>
        </div>
        <div class="carbon-svg-wrap">
          ${renderCarbonChart(CARBON_YEARLY_DATA, selectedCarbonIdx)}
        </div>
      </section>
    </div>
  `;

  bindEnergyTabs(container, store);

  setupEnergyDrag(container);
  setupCarbonDrag(container);
}