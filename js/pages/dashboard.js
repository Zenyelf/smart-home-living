import { openLiveView } from './cctv.js';
import { icons, getRoomIconSvg } from '../icons.js';
import { navigate } from '../router.js';
import { openModal, closeModal, showToast } from '../ui.js';

export const meta = {
  title: 'Good Morning! 👋',
  subtitle: ''
};

let clockInterval = null;

function formatClock() {
  const now = new Date();
  return now.toTimeString().slice(0, 8);
}

export function renderDeviceArtwork(variant, isOn) {
  const glow = isOn ? 'opacity="1"' : 'opacity="0.22"';
  switch (variant) {
    case 'table-lamp':
      return `
        <svg width="68" height="78" viewBox="0 0 68 78" fill="none">
          <ellipse cx="34" cy="46" rx="22" ry="12" fill="#F5D996" ${glow}/>
          <path d="M22 10H46L56 38H12L22 10Z" fill="#DFC9A8" stroke="#BFA582" stroke-width="1.4"/>
          <rect x="26" y="38" width="16" height="6" rx="2" fill="#C49B54"/>
          <rect x="21" y="44" width="26" height="26" rx="4" fill="#2A2B29"/>
          <rect x="18" y="68" width="32" height="4" rx="2" fill="#1E1F1D"/>
        </svg>`;
    case 'pendant-lamp':
      return `
        <svg width="68" height="78" viewBox="0 0 68 78" fill="none">
          <line x1="34" y1="2" x2="34" y2="20" stroke="#2C302B" stroke-width="2.5"/>
          <rect x="29" y="18" width="10" height="7" rx="2" fill="#B57A42"/>
          <ellipse cx="34" cy="54" rx="21" ry="10" fill="#F7D57E" ${glow}/>
          <path d="M12 52C12 34 21 24 34 24C47 24 56 34 56 52H12Z" fill="#1E201E"/>
          <ellipse cx="34" cy="52" rx="22" ry="5" fill="#E3B963" ${glow}/>
        </svg>`;
    case 'floor-lamp':
      return `
        <svg width="68" height="78" viewBox="0 0 68 78" fill="none">
          <ellipse cx="34" cy="24" rx="16" ry="10" fill="#F5D996" ${glow}/>
          <rect x="21" y="8" width="26" height="18" rx="3" fill="#D5B278" stroke="#B59156" stroke-width="1.2"/>
          <line x1="34" y1="26" x2="34" y2="70" stroke="#8F7A52" stroke-width="3"/>
          <ellipse cx="34" cy="71" rx="14" ry="3.5" fill="#6F5E3F"/>
        </svg>`;
    case 'desk-lamp':
      return `
        <svg width="68" height="78" viewBox="0 0 68 78" fill="none">
          <path d="M22 68L36 42L24 22" stroke="#2C302B" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M20 20L38 14L44 26L26 30L20 20Z" fill="#2C302B"/>
          <circle cx="41" cy="24" r="7" fill="#F5D996" ${glow}/>
          <rect x="14" y="66" width="24" height="5" rx="2.5" fill="#2C302B"/>
        </svg>`;
    case 'humidifier':
      return `
        <svg width="52" height="58" viewBox="0 0 52 58" fill="none">
          <rect x="11" y="8" width="30" height="44" rx="8" fill="#F2F1EC" stroke="#D2CFC4" stroke-width="1.5"/>
          <line x1="26" y1="16" x2="26" y2="34" stroke="#5A6B58" stroke-width="2" stroke-linecap="round"/>
          <circle cx="26" cy="43" r="4" fill="${isOn ? '#7D9FB2' : '#C8C4B8'}"/>
        </svg>`;
    case 'speaker':
      return `
        <svg width="58" height="44" viewBox="0 0 58 44" fill="none">
          <rect x="4" y="10" width="50" height="24" rx="12" fill="#E8E7E1" stroke="#CBC8BD" stroke-width="1.5"/>
          <circle cx="19" cy="22" r="5" fill="#D5D2C7"/>
          <circle cx="39" cy="22" r="5" fill="#D5D2C7"/>
          <circle cx="29" cy="15" r="2" fill="${isOn ? '#5A6B58' : '#A6A39A'}"/>
        </svg>`;
    case 'vacuum':
      return `
        <svg width="54" height="54" viewBox="0 0 54 54" fill="none">
          <circle cx="27" cy="27" r="21" fill="#373B38" stroke="#222523" stroke-width="1.5"/>
          <circle cx="27" cy="27" r="13" fill="#4B504C"/>
          <circle cx="27" cy="27" r="4.5" fill="${isOn ? '#7AE582' : '#8A8E87'}"/>
        </svg>`;
    case 'feeder':
      return `
        <svg width="52" height="58" viewBox="0 0 52 58" fill="none">
          <rect x="13" y="8" width="26" height="34" rx="6" fill="#EAE7DE" stroke="#CBC7BC" stroke-width="1.4"/>
          <rect x="18" y="14" width="16" height="12" rx="3" fill="#3B3E3B"/>
          <circle cx="26" cy="20" r="2.2" fill="${isOn ? '#7AE582' : '#9A9E96'}"/>
          <path d="M9 42H43L40 50H12L9 42Z" fill="#D6D2C5"/>
        </svg>`;
    case 'ac':
      return `
        <svg width="58" height="44" viewBox="0 0 58 44" fill="none">
          <rect x="4" y="8" width="50" height="20" rx="5" fill="#F2F1EC" stroke="#CBC7BC" stroke-width="1.4"/>
          <line x1="10" y1="22" x2="48" y2="22" stroke="#5A6B58" stroke-width="1.8" stroke-linecap="round"/>
          <path d="M16 32C16 35 18 36 18 39M29 32C29 35 31 36 31 39M42 32C42 35 44 36 44 39" stroke="${isOn ? '#7D9FB2' : '#CFCBC0'}" stroke-width="1.8" stroke-linecap="round"/>
        </svg>`;
    default:
      return `
        <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
          <rect x="8" y="8" width="32" height="32" rx="10" fill="#DDE4D9"/>
          <circle cx="24" cy="24" r="7" fill="#5A6B58"/>
        </svg>`;
  }
}

function renderMobileCategoryIcon(category) {
  switch (category) {
    case 'Lighting':
      return `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5h8l2 7H6l2-7Z"/><line x1="12" y1="12" x2="12" y2="19"/><line x1="8" y1="19" x2="16" y2="19"/></svg>`;
    case 'Humidifier':
      return `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="4" width="12" height="16" rx="3"/><line x1="12" y1="9" x2="12" y2="13"/><circle cx="12" cy="16.5" r="1" fill="currentColor" stroke="none"/></svg>`;
    case 'Speaker':
      return `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="3" width="12" height="18" rx="3"/><circle cx="12" cy="14" r="3"/><circle cx="12" cy="7.5" r="1" fill="currentColor" stroke="none"/></svg>`;
    case 'Robot Vacuum':
      return `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="0.8" fill="currentColor" stroke="none"/></svg>`;
    case 'Air Conditioner':
      return `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="18" height="8" rx="2"/><line x1="7" y1="11" x2="17" y2="11"/><path d="M8 17v2M12 17v2M16 17v2"/></svg>`;
    default:
      return `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="5" width="14" height="14" rx="3"/><circle cx="12" cy="12" r="3"/></svg>`;
  }
}

function renderWeatherSvg() {
  return `
    <svg width="88" height="72" viewBox="0 0 88 72" fill="none">
      <circle cx="54" cy="26" r="14" fill="#F4B740"/>
      <g stroke="#F4B740" stroke-width="3" stroke-linecap="round">
        <line x1="54" y1="4" x2="54" y2="8"/>
        <line x1="72" y1="26" x2="76" y2="26"/>
        <line x1="67" y1="13" x2="70" y2="10"/>
        <line x1="41" y1="13" x2="38" y2="10"/>
        <line x1="67" y1="39" x2="70" y2="42"/>
      </g>
      <path d="M22 56H60C67.18 56 73 50.4 73 43.5C73 37.2 68.1 32 61.8 31.2C59.4 23.5 52.1 18 43.5 18C33.2 18 24.8 26 24.2 36.1C17.3 36.9 12 42.6 12 49.5C12 53.1 16.5 56 22 56Z" fill="#9BC3DC" stroke="#76A1BC" stroke-width="1.8"/>
    </svg>
  `;
}

function renderRoomIllustration(room) {
  if (room.photo) {
    return `<img src="${room.photo}" alt="${room.name}" />`;
  }
  if (room.hasCctv) {
    return `
      <svg width="100%" height="100%" viewBox="0 0 420 260" preserveAspectRatio="xMidYMid slice" fill="none">
        <rect width="420" height="260" fill="#E6E1D3"/>
        <rect x="0" y="180" width="420" height="80" fill="#D5CEBC"/>
        <rect x="148" y="34" width="124" height="96" rx="4" fill="#F5F3EC" stroke="#B7B1A2" stroke-width="3"/>
        <line x1="210" y1="34" x2="210" y2="130" stroke="#B7B1A2" stroke-width="2.5"/>
        <line x1="148" y1="82" x2="272" y2="82" stroke="#B7B1A2" stroke-width="2.5"/>
        <rect x="112" y="144" width="196" height="58" rx="14" fill="#9A9482"/>
        <rect x="124" y="132" width="172" height="32" rx="10" fill="#ACA694"/>
        <rect x="104" y="160" width="24" height="44" rx="8" fill="#85806F"/>
        <rect x="292" y="160" width="24" height="44" rx="8" fill="#85806F"/>
        <rect x="18" y="156" width="68" height="62" rx="14" fill="#5A6B58"/>
        <rect x="150" y="212" width="120" height="14" rx="5" fill="#B69F7D"/>
        <rect x="348" y="170" width="32" height="38" rx="6" fill="#C7C0AE"/>
        <circle cx="364" cy="148" r="24" fill="#6E826B"/>
        <circle cx="350" cy="158" r="16" fill="#5A6B58"/>
      </svg>
    `;
  }
  return `
    <div class="room-no-cctv-placeholder">
      <div class="room-no-cctv-icon">${getRoomIconSvg(room.icon, 32)}</div>
      <div style="font-weight:700;color:var(--text-primary);font-size:14.5px;">${room.name}</div>
    </div>
  `;
}

function getRoomCategories(devices, roomId) {
  const roomDevices = devices.filter((d) => d.roomId === roomId);
  const map = new Map();
  roomDevices.forEach((d) => {
    if (!map.has(d.category)) {
      map.set(d.category, { category: d.category, devices: [] });
    }
    map.get(d.category).devices.push(d);
  });
  return Array.from(map.values()).map((entry) => {
    const anyOn = entry.devices.some((d) => d.isOn);
    const first = entry.devices[0];
    return {
      category: entry.category,
      brand: first.brand,
      variant: first.variant,
      count: entry.devices.length,
      anyOn,
      devices: entry.devices
    };
  });
}

/**
 * Render complex device controls for the right panel
 */
export function renderComplexDeviceControls(dev) {
  if (dev.category === 'Air Conditioner') {
    const modes = ['Cool', 'Eco', 'Dry', 'Sleep'];
    const speeds = ['Low', 'Med', 'High', 'Auto'];
    return `
      <div class="rich-control-container">
        <!-- Hero Row -->
        <div class="device-hero-row">
          <div class="flex-align" style="gap:10px;">
            <button class="power-btn ${dev.isOn ? '' : 'is-off'}" data-toggle-device="${dev.id}">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M18.36 6.64a9 9 0 1 1-12.73 0"/><line x1="12" y1="2" x2="12" y2="12"/></svg>
            </button>
            <div>
              <div style="font-size:13.5px;font-weight:700;color:var(--text-primary);">${dev.name}</div>
              <div style="font-size:11px;color:var(--text-muted);">${dev.brand} · ${dev.isOn ? 'Active' : 'Off'}</div>
            </div>
          </div>
          <div style="width:54px;height:42px;">${renderDeviceArtwork(dev.variant, dev.isOn)}</div>
        </div>

        <!-- Temperature Dial -->
        <div class="dial-container">
          <div class="dial-lbl">Set Temperature</div>
          <div class="dial-wrap">
            <button class="dial-btn" id="btn-temp-down" data-dev-id="${dev.id}">−</button>
            <div class="dial-circle">
              <div class="dial-progress-arc" style="transform: rotate(${(dev.temp - 16) * 15}deg);"></div>
              <div class="dial-val">${dev.temp || 22}°c</div>
            </div>
            <button class="dial-btn" id="btn-temp-up" data-dev-id="${dev.id}">+</button>
          </div>
        </div>

        <!-- Mode Segmented Control -->
        <div>
          <div style="font-size:11.5px;font-weight:700;color:var(--text-secondary);margin-bottom:6px;">Operation Mode</div>
          <div class="segmented-control">
            ${modes
              .map(
                (m) => `
              <button class="segment-btn ${dev.mode === m ? 'is-active' : ''}" data-ac-mode="${m}" data-dev-id="${dev.id}">
                ${m}
              </button>
            `
              )
              .join('')}
          </div>
        </div>

        <!-- Fan Speed -->
        <div>
          <div style="font-size:11.5px;font-weight:700;color:var(--text-secondary);margin-bottom:6px;">Fan Speed</div>
          <div class="segmented-control">
            ${speeds
              .map(
                (s) => `
              <button class="segment-btn ${dev.fanSpeed === s ? 'is-active' : ''}" data-ac-fan="${s}" data-dev-id="${dev.id}">
                ${s}
              </button>
            `
              )
              .join('')}
          </div>
        </div>

        <!-- Feature Toggles -->
        <div class="card" style="padding:10px 14px;display:flex;flex-direction:column;gap:4px;background:var(--bg-input);">
          <div class="settings-toggle-row">
            <div class="row-icon-title">
              <span>💨</span>
              <span style="font-size:12.5px;font-weight:600;">Auto Swing</span>
            </div>
            <button class="toggle ${dev.swing ? 'is-on' : ''}" data-ac-toggle="swing" data-dev-id="${dev.id}"></button>
          </div>
          <div class="settings-toggle-row">
            <div class="row-icon-title">
              <span>⏱️</span>
              <span style="font-size:12.5px;font-weight:600;">Timer (2h)</span>
            </div>
            <button class="toggle ${dev.timer ? 'is-on' : ''}" data-ac-toggle="timer" data-dev-id="${dev.id}"></button>
          </div>
        </div>
      </div>
    `;
  }

  if (dev.category === 'Speaker') {
    const presets = ['Balanced', 'Bass Boost', 'Vocal'];
    return `
      <div class="rich-control-container">
        <!-- Hero Volume Section -->
        <div class="device-hero-row">
          <div class="flex-align" style="gap:10px;">
            <button class="power-btn ${dev.isOn ? '' : 'is-off'}" data-toggle-device="${dev.id}">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M18.36 6.64a9 9 0 1 1-12.73 0"/><line x1="12" y1="2" x2="12" y2="12"/></svg>
            </button>
            <div>
              <div style="font-size:13.5px;font-weight:700;color:var(--text-primary);">${dev.name}</div>
              <div style="font-size:11px;color:var(--text-muted);">${dev.brand} · ${dev.isOn ? 'Active' : 'Off'}</div>
            </div>
          </div>
          <div class="vslider-wrap">
            <div class="vslider" data-vslider="${dev.id}" style="height:92px;width:60px;">
              <div class="vslider-fill" style="height:${dev.isOn ? dev.intensity : 0}%;"></div>
            </div>
            <span class="vslider-value" data-vslider-label="${dev.id}" style="font-size:11px;">${dev.isOn ? `${dev.intensity}%` : 'Off'}</span>
          </div>
        </div>

        <!-- Now Playing Card -->
        <div class="nested-media-card">
          <div class="media-info-row">
            <div class="media-art">🎵</div>
            <div class="media-meta">
              <div class="media-track">${dev.track || 'Morning Chill'}</div>
              <div class="media-artist">${dev.artist || 'Lo-Fi Radio'}</div>
            </div>
          </div>
          <div class="media-timeline">
            <div class="media-timeline-fill" style="width: ${dev.playing ? '42%' : '15%'};"></div>
          </div>
          <div class="media-controls-row">
            <button class="media-btn" style="font-size:16px;">⏮</button>
            <button class="media-btn media-btn-play" id="btn-speaker-play" data-dev-id="${dev.id}">
              ${dev.playing ? '⏸' : '▶'}
            </button>
            <button class="media-btn" style="font-size:16px;">⏭</button>
          </div>
        </div>

        <!-- Equalizer Presets -->
        <div>
          <div style="font-size:11.5px;font-weight:700;color:var(--text-secondary);margin-bottom:6px;">Equalizer Preset</div>
          <div class="segmented-control">
            ${presets
              .map(
                (p) => `
              <button class="segment-btn ${dev.preset === p ? 'is-active' : ''}" data-speaker-preset="${p}" data-dev-id="${dev.id}">
                ${p}
              </button>
            `
              )
              .join('')}
          </div>
        </div>

        <!-- Audio Settings -->
        <div class="card" style="padding:10px 14px;background:var(--bg-input);">
          <div class="settings-toggle-row">
            <div>
              <div style="font-size:12.5px;font-weight:600;color:var(--text-primary);">Multi-Room Audio</div>
              <div style="font-size:10.5px;color:var(--text-muted);">Sync with other speakers</div>
            </div>
            <button class="toggle ${dev.multiroom ? 'is-on' : ''}" data-speaker-toggle="multiroom" data-dev-id="${dev.id}"></button>
          </div>
        </div>
      </div>
    `;
  }

  if (dev.category === 'Humidifier') {
    const modes = ['Auto', 'Sleep', 'Max'];
    const currentMode = dev.mode || 'Auto';
    const tankWater = dev.tankWater ?? 80;
    return `
      <div class="rich-control-container">
        <!-- Hero Mist Level Section -->
        <div class="device-hero-row">
          <div class="flex-align" style="gap:10px;">
            <button class="power-btn ${dev.isOn ? '' : 'is-off'}" data-toggle-device="${dev.id}">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M18.36 6.64a9 9 0 1 1-12.73 0"/><line x1="12" y1="2" x2="12" y2="12"/></svg>
            </button>
            <div>
              <div style="font-size:13.5px;font-weight:700;color:var(--text-primary);">${dev.name}</div>
              <div style="font-size:11px;color:var(--text-muted);">${dev.brand} · ${dev.isOn ? 'Active' : 'Off'}</div>
            </div>
          </div>
          <div class="vslider-wrap">
            <span style="font-size:10px;color:var(--text-muted);font-weight:600;">Mist</span>
            <div class="vslider" data-vslider="${dev.id}" style="height:84px;width:58px;">
              <div class="vslider-fill" style="height:${dev.isOn ? dev.intensity : 0}%;"></div>
            </div>
            <span class="vslider-value" data-vslider-label="${dev.id}" style="font-size:11px;">${dev.isOn ? `${dev.intensity}%` : 'Off'}</span>
          </div>
        </div>

        <!-- Humidity & Read-Only Water Tank Status -->
        <div class="status-grid-2col">
          <div class="status-box">
            <div class="status-box-lbl">Humidity Target</div>
            <div class="status-box-val">${dev.targetHumidity ?? 55}% RH</div>
          </div>
          <div class="status-box is-readonly">
            <div class="status-box-lbl">Water Tank</div>
            <div class="status-box-val" style="color:#7D9FB2;">${tankWater}%</div>
            <div class="water-level-track" role="progressbar" aria-valuenow="${tankWater}" aria-valuemin="0" aria-valuemax="100" aria-label="Water tank level">
              <div class="water-level-fill" style="width:${tankWater}%;"></div>
            </div>
          </div>
        </div>

        <!-- Mode Select (Defaults to Auto) -->
        <div>
          <div style="font-size:11.5px;font-weight:700;color:var(--text-secondary);margin-bottom:6px;">Operation Mode</div>
          <div class="segmented-control">
            ${modes
              .map(
                (m) => `
              <button class="segment-btn ${currentMode === m ? 'is-active' : ''}" data-humidifier-mode="${m}" data-dev-id="${dev.id}">
                ${m}
              </button>
            `
              )
              .join('')}
          </div>
        </div>

        <!-- Features -->
        <div class="card" style="padding:10px 14px;display:flex;flex-direction:column;gap:4px;background:var(--bg-input);">
          <div class="settings-toggle-row">
            <div>
              <div style="font-size:12.5px;font-weight:600;color:var(--text-primary);">UV Sanitization</div>
              <div style="font-size:10.5px;color:var(--text-muted);">Sterilize mist reservoir</div>
            </div>
            <button class="toggle ${dev.uvSanitize ? 'is-on' : ''}" data-humidifier-toggle="uvSanitize" data-dev-id="${dev.id}"></button>
          </div>
          <div class="settings-toggle-row">
            <div>
              <div style="font-size:12.5px;font-weight:600;color:var(--text-primary);">Night Light</div>
              <div style="font-size:10.5px;color:var(--text-muted);">Soft ambient base glow</div>
            </div>
            <button class="toggle ${dev.nightLight ? 'is-on' : ''}" data-humidifier-toggle="nightLight" data-dev-id="${dev.id}"></button>
          </div>
        </div>
      </div>
    `;
  }

  if (dev.category === 'Robot Vacuum') {
    return `
      <div class="rich-control-container">
        <!-- Hero Row -->
        <div class="device-hero-row" style="flex-direction:column;align-items:stretch;gap:12px;">
          <div class="flex-between">
            <div class="flex-align" style="gap:10px;">
              <div style="font-size:13.5px;font-weight:700;color:var(--text-primary);">${dev.name}</div>
              <span class="badge badge-sage">Docked · ${dev.battery}%</span>
            </div>
            <div style="width:42px;height:36px;">${renderDeviceArtwork(dev.variant, dev.isOn)}</div>
          </div>
          <div style="font-size:11px;color:var(--text-muted);">Last cleaned: Yesterday · 48 m² · 38 min</div>
        </div>

        <!-- Primary Actions -->
        <button class="btn-sage-full is-primary" id="btn-vacuum-clean" data-dev-id="${dev.id}">
          <span>▶ Start Cleaning</span>
        </button>
        <button class="btn-sage-full is-outline" id="btn-vacuum-dock" data-dev-id="${dev.id}">
          <span>🏠 Return to Dock</span>
        </button>

        <!-- Mode Select -->
        <div>
          <div style="font-size:11.5px;font-weight:700;color:var(--text-secondary);margin-bottom:6px;">Cleaning Mode</div>
          <div class="segmented-control">
            <button class="segment-btn is-active">Auto</button>
            <button class="segment-btn">Spot</button>
            <button class="segment-btn">Edge</button>
          </div>
        </div>

        <!-- Suction Power -->
        <div>
          <div style="font-size:11.5px;font-weight:700;color:var(--text-secondary);margin-bottom:6px;">Suction Power</div>
          <div class="segmented-control">
            <button class="segment-btn">Quiet</button>
            <button class="segment-btn is-active">Normal</button>
            <button class="segment-btn">Turbo</button>
          </div>
        </div>

        <!-- Schedule & Maintenance -->
        <div class="nested-schedule-card">
          <div>
            <div style="font-size:12.5px;font-weight:700;">Daily · 10:00 AM</div>
            <div style="font-size:10.5px;color:var(--text-muted);">Whole floor clean</div>
          </div>
          <button class="toggle is-on"></button>
        </div>
      </div>
    `;
  }

  // Fallback default rich panel
  return `
    <div class="rich-control-container">
      <div class="device-hero-row">
        <div class="flex-align" style="gap:10px;">
          <button class="power-btn ${dev.isOn ? '' : 'is-off'}" data-toggle-device="${dev.id}">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M18.36 6.64a9 9 0 1 1-12.73 0"/><line x1="12" y1="2" x2="12" y2="12"/></svg>
          </button>
          <div>
            <div style="font-size:13.5px;font-weight:700;color:var(--text-primary);">${dev.name}</div>
            <div style="font-size:11px;color:var(--text-muted);">${dev.brand} · ${dev.isOn ? 'On' : 'Off'}</div>
          </div>
        </div>
        <div style="width:48px;height:42px;">${renderDeviceArtwork(dev.variant, dev.isOn)}</div>
      </div>

      <div class="card" style="padding:16px;background:var(--bg-input);display:flex;flex-direction:column;gap:12px;">
        <div style="font-size:12.5px;font-weight:600;">Status: Ready</div>
        <div class="vslider-wrap">
          <div style="font-size:11px;color:var(--text-muted);margin-bottom:4px;">Device Intensity</div>
          <div class="vslider" data-vslider="${dev.id}" style="height:92px;width:60px;">
            <div class="vslider-fill" style="height:${dev.isOn ? dev.intensity : 0}%;"></div>
          </div>
          <span class="vslider-value" data-vslider-label="${dev.id}">${dev.isOn ? `${dev.intensity}%` : 'Off'}</span>
        </div>
      </div>
    </div>
  `;
}

export function render(container, store) {
  
  if (clockInterval) {
    clearInterval(clockInterval);
    clockInterval = null;
  }

  const state = store.getState();
  const activeAccount =
    state.accounts.find((a) => a.id === state.activeAccountId) || state.accounts[0];
  const isMember = activeAccount?.role === 'member';

  document.body.classList.toggle('is-member-role', isMember);

  if (isMember) {
    renderMemberDashboard(container, store, activeAccount);
    return;
  }

  const activeRoom = state.rooms.find((r) => r.id === state.selectedRoomId) || state.rooms[0];
  if (!activeRoom) {
    container.innerHTML = `
      <section class="card" style="max-width:440px;margin:32px auto;padding:28px;text-align:center;">
        <h2 class="card-title">No rooms yet</h2>
        <p class="text-muted" style="margin:8px 0 16px;">Add a room to start controlling devices.</p>
        <button type="button" class="btn btn-primary" data-route="add-room">Add Room</button>
      </section>
    `;
    return;
  }
  const categories = getRoomCategories(state.devices, activeRoom.id);

  let activeCategory = state.selectedCategory;
  if (!categories.some((c) => c.category === activeCategory) && categories.length > 0) {
    activeCategory = categories[0].category;
  }

  const categoryDevices = state.devices.filter(
    (d) => d.roomId === activeRoom.id && d.category === activeCategory
  );
  const panelMasterOn = categoryDevices.some((d) => d.isOn);

  // Setup selected device ID for complex multi-unit category (Option 3)
  const isComplexCategory = activeCategory !== 'Lighting';
  const compositeKey = `${activeRoom.id}::${activeCategory}`;
  let selectedDevId = state.selectedDeviceIds[compositeKey];
  if (!selectedDevId && categoryDevices.length > 0) {
    selectedDevId = categoryDevices[0].id;
  }
  const selectedDevice = categoryDevices.find((d) => d.id === selectedDevId) || categoryDevices[0];

  container.innerHTML = `
    <div class="dash-grid">
      <!-- LEFT MAIN AREA -->
      <div class="dash-left">
        <!-- TOP ROW: REMINDER + WEATHER/MODES -->
        <div class="dash-top-row">
          <section class="card reminder-card ${state.remindersEnabled ? '' : 'is-muted'}">
            <div class="flex-between">
              <h2 class="card-title">Reminder</h2>
              <button
                class="toggle ${state.remindersEnabled ? 'is-on' : ''}"
                id="toggle-reminders"
                role="switch"
                aria-checked="${state.remindersEnabled}"
                aria-label="Toggle reminders"
              ></button>
            </div>

            <div class="reminder-list">
              ${state.reminders
                .map(
                  (rem) => `
                <div class="reminder-item ${rem.done ? 'is-done' : ''}" data-reminder-id="${rem.id}">
                  <button class="reminder-check" data-toggle-reminder="${rem.id}" aria-label="Mark ${rem.title} resolved">
                    ${rem.done ? icons.check : ''}
                  </button>
                  <div class="reminder-body">
                    <div class="reminder-title">${rem.title}</div>
                    <div class="reminder-desc">${rem.desc}</div>
                  </div>
                  <span class="reminder-pill ${rem.done ? 'is-resolved' : 'is-alert'}">
                    ${rem.done ? 'Done' : rem.severity}
                  </span>
                </div>
              `
                )
                .join('')}
            </div>
          </section>

          <div class="weather-modes-col">
            <section class="card weather-card">
              <div class="weather-graphic">${renderWeatherSvg()}</div>
              <div class="weather-info">
                <div class="weather-city">Jakarta</div>
                <div class="weather-temp">28°c</div>
                <div class="weather-label">Outdoor Temperature</div>
              </div>
            </section>

            <div class="modes-row">
              <section class="card mode-card ${state.lockdownActive ? 'is-lockdown-active' : ''}">
                <div class="mode-card-header">
                  <div class="mode-card-title">Lockdown Mode</div>
                  <div class="mode-card-sub">${state.lockdownActive ? 'Active · Doors locked' : 'Lock all doors'}</div>
                </div>
                <div class="mode-card-footer">
                  <button class="mode-config-link" data-route="lockdown">Configure</button>
                  <button class="mode-card-mobile-icon" data-route="lockdown" aria-label="Configure Lockdown Mode">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>
                  </button>
                  <button
                    class="toggle ${state.lockdownActive ? 'is-on' : ''}"
                    id="toggle-lockdown"
                    role="switch"
                    aria-checked="${state.lockdownActive}"
                    aria-label="Toggle Lockdown Mode"
                  ></button>
                </div>
              </section>

              <section class="card mode-card ${state.nightModeActive ? 'is-active' : ''}">
                <div class="mode-card-header">
                  <div class="mode-card-title">Night Mode</div>
                  <div class="mode-card-sub">${state.nightModeActive ? 'Active · Lights on' : 'Turn on all lights'}</div>
                </div>
                <div class="mode-card-footer">
                  <button class="mode-config-link" data-route="night-mode">Configure</button>
                  <button class="mode-card-mobile-icon" data-route="night-mode" aria-label="Configure Night Mode">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
                  </button>
                  <button
                    class="toggle ${state.nightModeActive ? 'is-on' : ''}"
                    id="toggle-night"
                    role="switch"
                    aria-checked="${state.nightModeActive}"
                    aria-label="Toggle Night Mode"
                  ></button>
                </div>
              </section>
            </div>
          </div>
        </div>

        <!-- BOTTOM ROW: MY ROOMS -->
        <section class="card rooms-panel">
          <div class="rooms-panel-header">
            <h2 class="card-title">My Rooms</h2>
            <button class="btn btn-secondary btn-sm" id="btn-edit-rooms">
              <span>Edit</span>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4 12.5-12.5Z"/></svg>
            </button>
          </div>

          <div class="room-tabs-strip" role="tablist" aria-label="Rooms">
            ${state.rooms
              .map(
                (room) => `
              <button
                class="room-tab ${room.id === activeRoom.id ? 'is-active' : ''}"
                role="tab"
                aria-selected="${room.id === activeRoom.id}"
                data-select-room="${room.id}"
              >
                ${room.name}
              </button>
            `
              )
              .join('')}
          </div>

          <div class="rooms-lower-split">
            <button class="room-preview-card" id="btn-open-cctv" aria-label="Open ${activeRoom.name} view">
              <div class="room-preview-header">
                <span class="room-preview-title">${activeRoom.name}</span>
                <span class="badge ${activeRoom.hasCctv ? 'badge-sage' : 'badge-neutral'}">
                  ${activeRoom.hasCctv ? 'Live CCTV' : 'Room Photo'}
                </span>
              </div>
              <div class="room-preview-media">
                ${renderRoomIllustration(activeRoom)}
                ${
                  activeRoom.hasCctv
                    ? `
                  <span class="cctv-live-badge">
                    <span class="cctv-live-dot"></span>
                    <span id="cctv-clock">${formatClock()}</span>
                  </span>
                  <span class="cctv-overlay-hint">Click to view CCTV</span>
                `
                    : ''
                }
              </div>
            </button>

            <div class="room-devices-grid">
              ${categories
                .map(
                  (cat) => `
                <div
                  class="device-tile ${cat.anyOn ? '' : 'is-off'} ${cat.category === activeCategory ? 'is-selected' : ''}"
                  data-select-category="${cat.category}"
                >
                  <div class="device-tile-top">
                    <span class="mobile-cat-icon">${renderMobileCategoryIcon(cat.category)}</span>
                    <div class="device-tile-visual">
                      ${renderDeviceArtwork(cat.variant, cat.anyOn)}
                    </div>
                    <div class="device-tile-controls">
                      <button
                        class="toggle ${cat.anyOn ? 'is-on' : ''}"
                        data-toggle-category="${cat.category}"
                        role="switch"
                        aria-checked="${cat.anyOn}"
                        aria-label="Toggle ${cat.category}"
                      ></button>
                      <span class="wifi-badge" title="Connected">
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 12.55a11 11 0 0 1 14.08 0"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><circle cx="12" cy="20" r="1" fill="currentColor" stroke="none"/></svg>
                      </span>
                    </div>
                  </div>
                  <div class="device-tile-meta">
                    <div class="device-tile-name">${cat.category}</div>
                    <div class="device-tile-brand">${cat.brand}${cat.count > 1 ? ` · ${cat.count} units` : ''}</div>
                  </div>
                </div>
              `
                )
                .join('')}
            </div>
          </div>
        </section>
      </div>

      <!-- RIGHT PANEL: HYBRID CATEGORY CONTROLS (OPTION 3) -->
      <aside class="card intensity-panel">
        <div class="flex-between">
          <div>
            <h2 class="card-title">${activeCategory}</h2>
            <p class="card-subtitle">${activeRoom.name} · ${categoryDevices.length} unit${categoryDevices.length === 1 ? '' : 's'}</p>
          </div>
          <button
            class="toggle ${panelMasterOn ? 'is-on' : ''}"
            id="toggle-category-master"
            role="switch"
            aria-checked="${panelMasterOn}"
            aria-label="Toggle all ${activeCategory} devices"
          ></button>
        </div>

        ${
          isComplexCategory && categoryDevices.length > 1
            ? `
          <!-- Option 3 Device Switcher Pills for complex multi-unit categories -->
          <div class="device-pills-strip">
            ${categoryDevices
              .map(
                (d) => `
              <button
                class="device-pill ${d.id === selectedDevice.id ? 'is-active' : ''}"
                data-switch-device-id="${d.id}"
              >
                ${d.name}
              </button>
            `
              )
              .join('')}
          </div>
        `
            : ''
        }

        ${
          !isComplexCategory
            ? `
          <!-- SIMPLE CATEGORY: Stacked vertical list of sliders (at-a-glance lighting control) -->
          <div class="intensity-list">
            ${categoryDevices
              .map(
                (dev) => `
              <div class="intensity-item ${dev.isOn ? '' : 'is-off'}" data-device-id="${dev.id}">
                <button
                  class="power-btn"
                  data-toggle-device="${dev.id}"
                  aria-label="Toggle ${dev.name}"
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M18.36 6.64a9 9 0 1 1-12.73 0"/><line x1="12" y1="2" x2="12" y2="12"/></svg>
                </button>

                <div class="intensity-device-figure">
                  ${renderDeviceArtwork(dev.variant, dev.isOn)}
                  <div class="intensity-device-name">${dev.name}</div>
                  <div class="intensity-device-sub">${dev.brand}</div>
                </div>

                <div class="vslider-wrap">
                  <div
                    class="vslider"
                    data-vslider="${dev.id}"
                    role="slider"
                    aria-label="${dev.name} intensity"
                    aria-valuemin="0"
                    aria-valuemax="100"
                    aria-valuenow="${dev.intensity}"
                  >
                    <div class="vslider-fill" style="height: ${dev.isOn ? dev.intensity : 0}%;"></div>
                    <div class="vslider-ticks">
                      ${Array.from({ length: 7 })
                        .map(
                          (_, i) => `
                        <div class="vslider-tick">
                          ${i >= 3 ? '<span class="vslider-tick-line"></span>' : ''}
                          <span class="vslider-tick-dot"></span>
                        </div>
                      `
                        )
                        .join('')}
                    </div>
                  </div>
                  <span class="vslider-value" data-vslider-label="${dev.id}">${dev.isOn ? `${dev.intensity}%` : 'Off'}</span>
                </div>
              </div>
            `
              )
              .join('')}
          </div>
        `
            : selectedDevice
            ? renderComplexDeviceControls(selectedDevice)
            : `<div style="padding:20px;text-align:center;color:var(--text-muted);">No device selected</div>`
        }
      </aside>
    </div>
  `;

  const clockEl = container.querySelector('#cctv-clock');
  if (clockEl) {
    clockInterval = setInterval(() => {
      if (!document.body.contains(clockEl)) {
        clearInterval(clockInterval);
        clockInterval = null;
        return;
      }
      clockEl.textContent = formatClock();
    }, 1000);
  }

  container.querySelector('#toggle-reminders').onclick = () => {
    store.update((s) => {
      s.remindersEnabled = !s.remindersEnabled;
    });
    showToast(store.getState().remindersEnabled ? 'Reminders enabled' : 'Reminders muted');
  };

  container.querySelectorAll('[data-toggle-reminder]').forEach((btn) => {
    btn.onclick = () => {
      const id = btn.dataset.toggleReminder;
      store.update((s) => {
        const item = s.reminders.find((r) => r.id === id);
        if (item) item.done = !item.done;
      });
    };
  });

  container.querySelector('#toggle-lockdown').onclick = () => {
    const active = store.toggleLockdownMode();
    showToast(
      active
        ? 'Lockdown Mode ON — Doors locked & security active'
        : 'Lockdown Mode OFF — Restored previous device states'
    );
  };

  container.querySelector('#toggle-night').onclick = () => {
    const active = store.toggleNightMode();
    showToast(
      active
        ? 'Night Mode ON — All lights turned on'
        : 'Night Mode OFF — Restored previous device states'
    );
  };

  container.querySelector('#btn-edit-rooms').onclick = () => {
    store.update((s) => {
      s.editingRoomId = activeRoom.id;
    });
    navigate('edit-room');
  };

  container.querySelector('#btn-open-cctv').onclick = () => {
    if (activeRoom.hasCctv) {
      navigate('cctv');
    } else {
      showToast(`${activeRoom.name} has no CCTV camera — manage photo in Rooms`);
    }
  };

  container.querySelectorAll('[data-select-room]').forEach((btn) => {
    btn.onclick = () => {
      const roomId = btn.dataset.selectRoom;
      store.update((s) => {
        s.selectedRoomId = roomId;
        const cats = getRoomCategories(s.devices, roomId);
        if (cats.length > 0 && !cats.some((c) => c.category === s.selectedCategory)) {
          s.selectedCategory = cats[0].category;
        }
      });
    };
  });

  container.querySelectorAll('[data-select-category]').forEach((tile) => {
    tile.onclick = (e) => {
      const toggleBtn = e.target.closest('[data-toggle-category]');
      const category = tile.dataset.selectCategory;
      if (toggleBtn) {
        e.stopPropagation();
        store.update((s) => {
          const targets = s.devices.filter(
            (d) => d.roomId === activeRoom.id && d.category === category
          );
          const nextState = !targets.some((d) => d.isOn);
          targets.forEach((d) => (d.isOn = nextState));
        });
        return;
      }
      store.update((s) => {
        s.selectedCategory = category;
      });
      if (window.innerWidth <= 768) {
        navigate('device-control');
      }
    };
  });

  container.querySelector('#toggle-category-master').onclick = () => {
    store.update((s) => {
      const targets = s.devices.filter(
        (d) => d.roomId === activeRoom.id && d.category === activeCategory
      );
      const nextState = !targets.some((d) => d.isOn);
      targets.forEach((d) => (d.isOn = nextState));
    });
  };

  container.querySelectorAll('[data-toggle-device]').forEach((btn) => {
    btn.onclick = () => {
      const id = btn.dataset.toggleDevice;
      store.update((s) => {
        const dev = s.devices.find((d) => d.id === id);
        if (dev) dev.isOn = !dev.isOn;
      });
    };
  });

  container.querySelectorAll('[data-switch-device-id]').forEach((btn) => {
    btn.onclick = () => {
      const devId = btn.dataset.switchDeviceId;
      store.update((s) => {
        s.selectedDeviceIds[compositeKey] = devId;
      });
    };
  });

  // AC specific listeners
  const btnTempDown = container.querySelector('#btn-temp-down');
  const btnTempUp = container.querySelector('#btn-temp-up');
  if (btnTempDown && btnTempUp) {
    btnTempDown.onclick = () => {
      const devId = btnTempDown.dataset.devId;
      store.update((s) => {
        const dev = s.devices.find((d) => d.id === devId);
        if (dev && dev.temp > 16) dev.temp--;
      });
    };
    btnTempUp.onclick = () => {
      const devId = btnTempUp.dataset.devId;
      store.update((s) => {
        const dev = s.devices.find((d) => d.id === devId);
        if (dev && dev.temp < 30) dev.temp++;
      });
    };
  }

  container.querySelectorAll('[data-ac-mode]').forEach((btn) => {
    btn.onclick = () => {
      const devId = btn.dataset.devId;
      const mode = btn.dataset.acMode;
      store.update((s) => {
        const dev = s.devices.find((d) => d.id === devId);
        if (dev) dev.mode = mode;
      });
    };
  });

  container.querySelectorAll('[data-ac-fan]').forEach((btn) => {
    btn.onclick = () => {
      const devId = btn.dataset.devId;
      const fan = btn.dataset.acFan;
      store.update((s) => {
        const dev = s.devices.find((d) => d.id === devId);
        if (dev) dev.fanSpeed = fan;
      });
    };
  });

  container.querySelectorAll('[data-ac-toggle]').forEach((btn) => {
    btn.onclick = () => {
      const devId = btn.dataset.devId;
      const prop = btn.dataset.acToggle;
      store.update((s) => {
        const dev = s.devices.find((d) => d.id === devId);
        if (dev) dev[prop] = !dev[prop];
      });
    };
  });

  // Speaker specific listeners
  const btnSpeakerPlay = container.querySelector('#btn-speaker-play');
  if (btnSpeakerPlay) {
    btnSpeakerPlay.onclick = () => {
      const devId = btnSpeakerPlay.dataset.devId;
      store.update((s) => {
        const dev = s.devices.find((d) => d.id === devId);
        if (dev) dev.playing = !dev.playing;
      });
    };
  }

  container.querySelectorAll('[data-speaker-preset]').forEach((btn) => {
    btn.onclick = () => {
      const devId = btn.dataset.devId;
      const p = btn.dataset.speakerPreset;
      store.update((s) => {
        const dev = s.devices.find((d) => d.id === devId);
        if (dev) dev.preset = p;
      });
    };
  });

  container.querySelectorAll('[data-speaker-toggle]').forEach((btn) => {
    btn.onclick = () => {
      const devId = btn.dataset.devId;
      const prop = btn.dataset.speakerToggle;
      store.update((s) => {
        const dev = s.devices.find((d) => d.id === devId);
        if (dev) dev[prop] = !dev[prop];
      });
    };
  });

  // Humidifier specific listeners
  container.querySelectorAll('[data-humidifier-mode]').forEach((btn) => {
    btn.onclick = () => {
      const devId = btn.dataset.devId;
      const m = btn.dataset.humidifierMode;
      store.update((s) => {
        const dev = s.devices.find((d) => d.id === devId);
        if (dev) dev.mode = m;
      });
    };
  });

  container.querySelectorAll('[data-humidifier-toggle]').forEach((btn) => {
    btn.onclick = () => {
      const devId = btn.dataset.devId;
      const prop = btn.dataset.humidifierToggle;
      store.update((s) => {
        const dev = s.devices.find((d) => d.id === devId);
        if (dev) dev[prop] = !dev[prop];
      });
    };
  });

  // Vacuum specific listeners
  const btnVacClean = container.querySelector('#btn-vacuum-clean');
  const btnVacDock = container.querySelector('#btn-vacuum-dock');
  if (btnVacClean && btnVacDock) {
    btnVacClean.onclick = () => {
      store.update((s) => {
        const dev = s.devices.find((d) => d.id === btnVacClean.dataset.devId);
        if (dev) {
          dev.status = 'Cleaning';
          dev.isOn = true;
        }
      });
      showToast('Robot Vacuum starting floor cleaning');
    };
    btnVacDock.onclick = () => {
      store.update((s) => {
        const dev = s.devices.find((d) => d.id === btnVacDock.dataset.devId);
        if (dev) {
          dev.status = 'Returning to Dock';
          dev.isOn = false;
        }
      });
      showToast('Robot Vacuum returning to docking station');
    };
  }

  // Universal Slider Listener (for simple items and speaker/humidifier volume)
  container.querySelectorAll('[data-vslider]').forEach((sliderEl) => {
    const devId = sliderEl.dataset.vslider;
    const fillEl = sliderEl.querySelector('.vslider-fill');
    const labelEl = container.querySelector(`[data-vslider-label="${devId}"]`);

    const calcPct = (clientY) => {
      const rect = sliderEl.getBoundingClientRect();
      const raw = ((rect.bottom - clientY) / rect.height) * 100;
      return Math.max(0, Math.min(100, Math.round(raw / 5) * 5));
    };

    const previewPct = (pct) => {
      fillEl.style.height = `${pct}%`;
      if (labelEl) labelEl.textContent = pct === 0 ? 'Off' : `${pct}%`;
    };

    const commitPct = (pct) => {
      store.update((s) => {
        const dev = s.devices.find((d) => d.id === devId);
        if (dev) {
          dev.intensity = pct;
          dev.isOn = pct > 0;
        }
      });
    };

    sliderEl.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      sliderEl.setPointerCapture(e.pointerId);
      let currentPct = calcPct(e.clientY);
      previewPct(currentPct);

      const onMove = (moveEvent) => {
        currentPct = calcPct(moveEvent.clientY);
        previewPct(currentPct);
      };

      const onUp = () => {
        sliderEl.removeEventListener('pointermove', onMove);
        sliderEl.removeEventListener('pointerup', onUp);
        sliderEl.removeEventListener('pointercancel', onUp);
        commitPct(currentPct);
      };

      sliderEl.addEventListener('pointermove', onMove);
      sliderEl.addEventListener('pointerup', onUp);
      sliderEl.addEventListener('pointercancel', onUp);
    });
  });
}

function renderMemberDashboard(container, store, activeAccount) {
  const state = store.getState();
  const activeHome =
    state.homes.find((h) => h.id === state.activeHomeId) || state.homes[0];

  // Only devices explicitly assigned to this member
  const allowedIds = new Set(state.permissions?.[activeAccount.id] || []);
  const allowedDevices = state.devices.filter((d) => allowedIds.has(d.id));

  // Only rooms that contain at least one assigned device
  const accessibleRooms = state.rooms.filter((r) =>
    allowedDevices.some((d) => d.roomId === r.id)
  );

  const activeRoom =
    accessibleRooms.find((r) => r.id === state.selectedRoomId) ||
    accessibleRooms[0] ||
    null;

  const roomDevices = activeRoom
    ? allowedDevices.filter((d) => d.roomId === activeRoom.id)
    : [];

  container.innerHTML = `
    <div class="member-dash">
      <!-- Top Profile Bar -->
      <header class="member-profile-bar">
        <div class="member-profile-left" id="btn-member-profile" title="Open Settings">
          <div class="member-avatar-ring">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M5 20a7 7 0 0 1 14 0"/></svg>
          </div>
          <div class="member-profile-name">${activeAccount.name}</div>
        </div>
        <button type="button" class="btn btn-outline btn-sm" id="btn-member-settings">Settings</button>
      </header>

      <!-- Active Home Name -->
      <h2 class="member-home-title">${activeHome ? activeHome.name : 'My Home'}</h2>

      <!-- Accessible Rooms Carousel -->
      ${
        accessibleRooms.length === 0
          ? `<div class="card" style="padding:24px;text-align:center;color:var(--text-muted);font-size:13.5px;">
               No rooms or devices have been assigned to your account yet. Ask a Guardian to grant access.
             </div>`
          : `
            <div class="member-rooms-carousel" id="member-rooms-carousel">
              ${accessibleRooms
                .map((room) => {
                  const isActive = activeRoom && room.id === activeRoom.id;
                  return `
                    <article
                      class="member-room-slide ${isActive ? 'is-active' : 'is-dimmed'}"
                      data-member-room="${room.id}"
                    >
                      <div class="member-room-slide-name">${room.name}</div>
                      <div class="member-room-slide-media">
                        ${renderRoomIllustration(room)}
                      </div>
                      ${
                        room.hasCctv
                          ? `<button type="button" class="btn btn-primary btn-sm member-cctv-btn" data-member-cctv="${room.id}">View CCTV</button>`
                          : ''
                      }
                    </article>
                  `;
                })
                .join('')}
            </div>

            <!-- Assigned Devices in Selected Room -->
            <section class="member-devices-box">
              <div class="member-devices-grid">
                ${roomDevices
                  .map(
                    (dev) => `
                  <article class="member-device-card" data-member-open-dev="${dev.id}" data-member-cat="${dev.category}">
                    <div class="member-device-top">
                      <div class="member-device-art">
                        ${
                          dev.photo
                            ? `<img src="${dev.photo}" alt="${dev.name}" />`
                            : `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/></svg>`
                        }
                      </div>
                      <div class="member-device-controls">
                        <button
                          type="button"
                          class="toggle ${dev.isOn ? 'is-on' : ''}"
                          data-member-toggle-dev="${dev.id}"
                          role="switch"
                          aria-checked="${dev.isOn}"
                          aria-label="Toggle ${dev.name}"
                        ></button>
                        <span class="member-wifi-badge" aria-hidden="true">
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 12.55a11 11 0 0 1 14.08 0"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><circle cx="12" cy="20" r="1.2" fill="currentColor" stroke="none"/></svg>
                        </span>
                      </div>
                    </div>
                    <div>
                      <div class="member-device-name">${dev.name}</div>
                      <div class="member-device-brand">${dev.brand || dev.category}</div>
                    </div>
                  </article>
                `
                  )
                  .join('')}
              </div>
            </section>
          `
      }
    </div>

    <!-- Emergency SOS Bar at the end of the page (Hold 2s) -->
    <div class="member-sos-dock">
      <button type="button" class="member-sos-btn" id="btn-member-sos">
        <span class="member-sos-progress" id="sos-progress-bar"></span>
        <span class="member-sos-left">
          <span class="member-sos-icon">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 18v-6a5 5 0 1 1 10 0v6"/><path d="M5 21h14"/><path d="M12 2v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>
          </span>
          <span>
            <span class="member-sos-title" style="display:block;">Emergency SOS</span>
            <span class="member-sos-sub" style="display:block;">Alert all Guardians &amp; unlock doors</span>
          </span>
        </span>
        <span class="member-sos-pill" id="sos-pill-label">Hold 2s</span>
      </button>
    </div>
  `;

  // Profile / Settings navigation
  container.querySelector('#btn-member-profile').onclick = () => navigate('settings');
  container.querySelector('#btn-member-settings').onclick = () => navigate('settings');

  // Switch active room on tap
  container.querySelectorAll('[data-member-room]').forEach((slide) => {
    slide.onclick = () => {
      const roomId = slide.dataset.memberRoom;
      store.update((s) => {
        s.selectedRoomId = roomId;
      });
    };
  });

  // Watch the room's camera
  container.querySelectorAll('[data-member-cctv]').forEach((btn) => {
    btn.onclick = (e) => {
      e.stopPropagation();
      store.update((s) => {
        s.selectedRoomId = btn.dataset.memberCctv;
      });
      openLiveView();
      navigate('cctv');
    };
  });

  // Toggle individual device
  container.querySelectorAll('[data-member-toggle-dev]').forEach((btn) => {
    btn.onclick = (e) => {
      e.stopPropagation();
      const devId = btn.dataset.memberToggleDev;
      store.update((s) => {
        const d = s.devices.find((x) => x.id === devId);
        if (d) d.isOn = !d.isOn;
      });
    };
  });

  // Open device control page (reuses Guardian mobile device-control view)
  container.querySelectorAll('[data-member-open-dev]').forEach((card) => {
    card.onclick = (e) => {
      if (e.target.closest('button')) return;
      const devId = card.dataset.memberOpenDev;
      const category = card.dataset.memberCat;
      const roomId = activeRoom?.id;
      store.update((s) => {
        s.selectedRoomId = roomId;
        s.selectedCategory = category;
        s.selectedDeviceIds = s.selectedDeviceIds || {};
        s.selectedDeviceIds[`${roomId}::${category}`] = devId;
      });
      navigate('device-control');
    };
  });

  // Hold 2 seconds for Emergency SOS -> Confirmation Modal -> Broadcast Alert
  const sosBtn = container.querySelector('#btn-member-sos');
  const sosPill = container.querySelector('#sos-pill-label');
  let holdTimer = null;

  const cancelHold = () => {
    if (holdTimer) {
      clearTimeout(holdTimer);
      holdTimer = null;
    }
    sosBtn.classList.remove('is-holding');
    sosPill.textContent = 'Hold 2s';
  };

  const startHold = (e) => {
    e.preventDefault();
    if (holdTimer) return;
    sosBtn.classList.add('is-holding');
    sosPill.textContent = 'Holding...';
    if (navigator.vibrate) navigator.vibrate(40);

    holdTimer = setTimeout(() => {
      cancelHold();
      openSosConfirmModal(store, activeAccount);
    }, 2000);
  };

  sosBtn.addEventListener('pointerdown', startHold);
  sosBtn.addEventListener('pointerup', cancelHold);
  sosBtn.addEventListener('pointerleave', cancelHold);
  sosBtn.addEventListener('pointercancel', cancelHold);
}

function openSosConfirmModal(store, activeAccount) {
  openModal({
    contentHtml: `
      <div class="sos-modal-body">
        <div class="sos-modal-icon">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 18v-6a5 5 0 1 1 10 0v6"/><path d="M5 21h14"/><path d="M12 2v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>
        </div>
        <h2 class="card-title" style="font-size:19px;">Send Emergency SOS?</h2>
        <p class="text-muted" style="font-size:13px;line-height:1.5;max-width:300px;">
          This will immediately notify everyone in this home and unlock exterior doors for quick access.
        </p>
        <div class="sos-modal-actions">
          <button type="button" class="btn btn-outline" data-close-modal>Cancel</button>
          <button type="button" class="btn btn-danger" id="btn-confirm-sos">Confirm SOS</button>
        </div>
      </div>
    `,
    onMount(modalEl) {
      modalEl.querySelector('#btn-confirm-sos').onclick = () => {
        const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const alertId = `sos-${Date.now()}`;

        // Broadcast to Firestore so every user in this home gets notified
        store.update((s) => {
          s.lockdownActive = false;
          s.notifications = s.notifications || [];
          s.notifications.unshift({
            id: alertId,
            active: true, // shows the red banner until cancelled or marked safe
            fromId: activeAccount.id,
            fromName: activeAccount.name,
            title: `🚨 Emergency SOS from ${activeAccount.name}`,
            desc: `Triggered at ${nowTime}. Doors unlocked and all household members alerted.`,
            time: 'Just now',
            unread: true,
            severity: 'Alert'
          });
        });

        closeModal();
        openSosSentModal(store, alertId);
      };
    }
  });
}

function openSosSentModal(store, alertId) {
  const state = store.getState();
  const notifiedNames = state.accounts
    .filter((a) => a.id !== state.activeAccountId)
    .map((a) => a.name)
    .join(', ') || 'All Guardians';

  openModal({
    contentHtml: `
      <div class="sos-modal-body">
        <div class="sos-modal-icon">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 18v-6a5 5 0 1 1 10 0v6"/><path d="M5 21h14"/><path d="M12 2v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>
          <span class="sos-modal-badge">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
          </span>
        </div>
        <h2 class="card-title" style="font-size:20px;">Emergency Alert Sent!</h2>
        <p class="text-muted" style="font-size:13px;line-height:1.45;">
          All Guardians have been notified and doors have been unlocked.
        </p>
        <div class="sos-notified-pill">Notified: ${notifiedNames}</div>
        <div class="sos-modal-actions">
          <button type="button" class="btn btn-outline" id="btn-cancel-sos-alert">Cancel Alert</button>
        </div>
      </div>
    `,
    onMount(modalEl) {
      modalEl.querySelector('#btn-cancel-sos-alert').onclick = () => {
        store.update((s) => {
          s.notifications = (s.notifications || []).filter((n) => n.id !== alertId);
        });
        closeModal();
        showToast('Emergency alert cancelled');
      };
    }
  });
}