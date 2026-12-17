import { navigate } from '../router.js';
import { showToast } from '../ui.js';

export const meta = {
  title: 'Add New Device',
  subtitle: 'Connect a new smart device to one of your rooms.',
  backTo: 'edit-room',
  backLabel: 'Back to Edit Room'
};

const DEVICE_TYPES = [
  { label: 'Lighting', category: 'Lighting', variant: 'table-lamp', watts: 14 },
  { label: 'Air Conditioner', category: 'Air Conditioner', variant: 'ac', watts: 120 },
  { label: 'Humidifier', category: 'Humidifier', variant: 'humidifier', watts: 30 },
  { label: 'Speaker', category: 'Speaker', variant: 'speaker', watts: 20 },
  { label: 'Robot Vacuum', category: 'Robot Vacuum', variant: 'vacuum', watts: 45 },
  { label: 'Pet Feeder', category: 'Pet Feeder', variant: 'feeder', watts: 12 },
  { label: 'Appliances', category: 'Appliances', variant: 'feeder', watts: 90 }
];

const SIMULATED_SCAN_POOL = [
  { key: 'scan-1', name: 'Smart Fan', brand: 'Samsung', protocol: 'WiFi', category: 'Air Conditioner', variant: 'ac', watts: 45 },
  { key: 'scan-2', name: 'Smart AC', brand: 'Samsung', protocol: 'WiFi', category: 'Air Conditioner', variant: 'ac', watts: 130 },
  { key: 'scan-3', name: 'Smart Lamp', brand: 'Philips', protocol: 'WiFi', category: 'Lighting', variant: 'table-lamp', watts: 12 },
  { key: 'scan-4', name: 'Mist Humidifier', brand: 'Deermis', protocol: 'WiFi', category: 'Humidifier', variant: 'humidifier', watts: 28 },
  { key: 'scan-5', name: 'Mini Speaker', brand: 'Beat', protocol: 'WiFi', category: 'Speaker', variant: 'speaker', watts: 18 }
];

let scanTimers = [];
let mobileAddMode = 'scan'; // 'scan' | 'manual'

function clearScanTimers() {
  scanTimers.forEach((t) => clearTimeout(t));
  scanTimers = [];
}

function getScanIconSvg(category) {
  switch (category) {
    case 'Lighting':
      return `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6"/><path d="M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2Z"/></svg>`;
    case 'Air Conditioner':
      return `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="9" rx="2"/><line x1="7" y1="11" x2="17" y2="11"/><path d="M8 18v2M12 18v2M16 18v2"/></svg>`;
    case 'Humidifier':
      return `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.7l5.6 6.8a7 7 0 1 1-11.2 0L12 2.7Z"/></svg>`;
    case 'Speaker':
      return `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="2" width="14" height="20" rx="3"/><circle cx="12" cy="14" r="3.5"/><circle cx="12" cy="7" r="1" fill="currentColor" stroke="none"/></svg>`;
    default:
      return `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/></svg>`;
  }
}

function createDeviceRecord({ name, brand, category, variant, watts, roomId }) {
  const base = {
    id: `dev-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    roomId,
    name,
    brand: brand || 'Smart Home',
    category,
    variant,
    isOn: true,
    watts: watts || 20,
    intensity: 60,
    unit: '%'
  };

  if (category === 'Air Conditioner') {
    return { ...base, temp: 22, mode: 'Cool', fanSpeed: 'Med', swing: true, timer: false };
  }
  if (category === 'Humidifier') {
    return { ...base, targetHumidity: 55, tankWater: 100, mode: 'Auto', uvSanitize: true, nightLight: false };
  }
  if (category === 'Speaker') {
    return { ...base, track: 'Morning Chill', artist: 'Lo-Fi Radio', playing: false, preset: 'Balanced', multiroom: false };
  }
  if (category === 'Robot Vacuum') {
    return { ...base, status: 'Docked', battery: 100, mode: 'Auto', suction: 'Normal', schedule: 'Daily · 10:00 AM', scheduleOn: true, dustbin: 0, filter: 100 };
  }
  return base;
}

export function render(container, store) {
  clearScanTimers();

  const state = store.getState();
  const defaultRoomId = state.editingRoomId || state.selectedRoomId || state.rooms[0]?.id || '';

  container.innerHTML = `
    <div class="room-form-grid add-device-grid is-mobile-${mobileAddMode}">
      <!-- LEFT CARD: MANUAL DEVICE INFORMATION -->
      <section class="card room-form-card add-device-manual-card">
        <button type="button" class="add-dev-back-scan" id="btn-back-to-scan">← Back to scan</button>

        <div class="add-dev-mobile-banner">
          <span class="add-dev-banner-icon">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>
          </span>
          <div>
            <div class="add-dev-banner-title">Enter Device Manually</div>
            <div class="add-dev-banner-sub">Add device details manually</div>
          </div>
        </div>

        <h2 class="form-section-title">Device Information</h2>

        <div class="field">
          <label class="field-label" for="input-dev-name">
            Device Name <span class="required-mark">*</span>
          </label>
          <input id="input-dev-name" class="input" type="text" placeholder="Enter device name" maxlength="40" />
        </div>

        <div class="field">
          <label class="field-label" for="select-dev-type">
            Device Type <span class="required-mark">*</span>
          </label>
          <select id="select-dev-type" class="select">
            <option value="">Select device type</option>
            ${DEVICE_TYPES.map((t) => `<option value="${t.category}">${t.label}</option>`).join('')}
          </select>
        </div>

        <div class="field">
          <label class="field-label" for="select-dev-room">
            Room <span class="required-mark">*</span>
          </label>
          <select id="select-dev-room" class="select">
            <option value="">Choose a room</option>
            ${state.rooms
              .map(
                (r) => `<option value="${r.id}" ${r.id === defaultRoomId ? 'selected' : ''}>${r.name}</option>`
              )
              .join('')}
          </select>
        </div>

        <div class="field">
          <label class="field-label" for="input-dev-brand">
            Brand / Model <span class="required-mark">*</span>
          </label>
          <input id="input-dev-brand" class="input" type="text" placeholder="Enter brand or model" maxlength="40" />
        </div>

        <div class="field">
          <label class="field-label" for="input-dev-code">
            Pairing Code <span class="required-mark">*</span>
          </label>
          <input id="input-dev-code" class="input" type="text" placeholder="Enter Pairing Code" maxlength="24" />
        </div>

        <div class="form-actions-row">
          <button type="button" class="btn btn-primary" id="btn-connect-device">Connect Device</button>
          <button type="button" class="btn btn-secondary" id="btn-cancel-add-device">Cancel</button>
        </div>
      </section>

      <!-- RIGHT CARD: SCAN NEARBY DEVICE (WI-FI) -->
      <aside class="card room-form-card add-device-scan-card">
        <div class="add-dev-mobile-banner">
          <span class="add-dev-banner-icon">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 12.55a11 11 0 0 1 14.08 0"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><circle cx="12" cy="20" r="1.2" fill="currentColor" stroke="none"/></svg>
          </span>
          <div>
            <div class="add-dev-banner-title">Scan Nearby Devices</div>
            <div class="add-dev-banner-sub">Find available devices automatically</div>
          </div>
        </div>

        <div class="add-dev-desktop-head">
          <h2 class="form-section-title">Scan Nearby Device</h2>
          <p class="text-muted" id="scan-status-text" style="font-size:12px;margin-top:2px;">
            Searching for nearby Wi-Fi devices...
          </p>
        </div>

        <div class="add-dev-manual-trigger-row">
          <button type="button" class="btn btn-primary btn-sm" id="btn-enter-manually">Enter Manually</button>
        </div>

        <!-- Vibrating Radar Stage -->
        <div class="scan-radar-stage is-scanning" id="scan-radar-stage">
          <span class="radar-ring is-outer"></span>
          <span class="radar-ring is-middle"></span>
          <span class="radar-pulse-wave"></span>
          <span class="radar-pulse-wave is-delayed"></span>

          <div class="radar-core" aria-hidden="true">
            <svg width="28" height="28" viewBox="0 3.6 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M5 12.55a11 11 0 0 1 14.08 0"/>
              <path d="M8.53 16.11a6 6 0 0 1 6.95 0"/>
              <circle cx="12" cy="20" r="1.2" fill="currentColor" stroke="none"/>
            </svg>
          </div>

          <div id="radar-blips-layer"></div>
        </div>

        <div>
          <div class="nearby-list-header" id="nearby-count-label">Available Devices (0)</div>
          <div class="nearby-devices-list" id="nearby-devices-list"></div>
        </div>

        <div class="rescan-wrap">
          <button type="button" class="btn btn-secondary btn-sm" id="btn-rescan">RESCAN</button>
        </div>
      </aside>
    </div>
  `;

  const nameInput = container.querySelector('#input-dev-name');
  const typeSelect = container.querySelector('#select-dev-type');
  const roomSelect = container.querySelector('#select-dev-room');
  const brandInput = container.querySelector('#input-dev-brand');
  const codeInput = container.querySelector('#input-dev-code');

  const radarStage = container.querySelector('#scan-radar-stage');
  const scanStatusText = container.querySelector('#scan-status-text');
  const blipsLayer = container.querySelector('#radar-blips-layer');
  const nearbyCountLabel = container.querySelector('#nearby-count-label');
  const nearbyListEl = container.querySelector('#nearby-devices-list');
  const rescanBtn = container.querySelector('#btn-rescan');

  let discovered = [];
  const addedKeys = new Set();

  const renderNearbyList = () => {
    nearbyCountLabel.textContent = `Available Devices (${discovered.length})`;

    // Render up to 4 floating blips on the radar
    blipsLayer.innerHTML = discovered
      .slice(0, 4)
      .map(
        (item, idx) => `
        <span class="radar-blip pos-${idx + 1}" title="${item.name}">
          ${getScanIconSvg(item.category)}
        </span>
      `
      )
      .join('');

    if (discovered.length === 0) {
      nearbyListEl.innerHTML = `
        <div style="padding:18px;text-align:center;color:var(--text-muted);font-size:12.5px;">
          Scanning local Wi-Fi network...
        </div>
      `;
      return;
    }

    nearbyListEl.innerHTML = discovered
      .map((item) => {
        const isAdded = addedKeys.has(item.key);
        return `
          <div class="nearby-device-row">
            <div class="nearby-device-left">
              <div class="nearby-device-icon">${getScanIconSvg(item.category)}</div>
              <div style="min-width:0;">
                <div class="nearby-device-name">${item.name}</div>
                <div class="nearby-device-sub">${item.brand} – ${item.protocol}</div>
              </div>
            </div>
            <button
              type="button"
              class="btn ${isAdded ? 'btn-secondary' : 'btn-primary'} btn-sm"
              data-add-scanned="${item.key}"
              ${isAdded ? 'disabled' : ''}
            >
              ${isAdded ? 'ADDED' : 'ADD'}
            </button>
          </div>
        `;
      })
      .join('');

    nearbyListEl.querySelectorAll('[data-add-scanned]').forEach((btn) => {
      btn.onclick = () => {
        const item = discovered.find((d) => d.key === btn.dataset.addScanned);
        if (!item) return;

        const targetRoomId = roomSelect.value || defaultRoomId;
        if (!targetRoomId) {
          showToast('Please choose a Room on the left first');
          return;
        }

        const roomObj = store.getState().rooms.find((r) => r.id === targetRoomId);
        const newDevice = createDeviceRecord({
          name: item.name,
          brand: item.brand,
          category: item.category,
          variant: item.variant,
          watts: item.watts,
          roomId: targetRoomId
        });

        addedKeys.add(item.key);
        store.update((s) => {
          s.devices.push(newDevice);
        });
        showToast(`Added "${item.name}" to ${roomObj ? roomObj.name : 'room'}`);
      };
    });
  };

  const runFakeWifiScan = () => {
    clearScanTimers();
    discovered = [];
    radarStage.classList.add('is-scanning');
    scanStatusText.textContent = 'Searching for nearby Wi-Fi devices...';
    rescanBtn.disabled = true;
    renderNearbyList();

    // Mobile haptic vibration if supported
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate([45, 70, 45, 70, 45]);
    }

    SIMULATED_SCAN_POOL.forEach((item, idx) => {
      const t = setTimeout(() => {
        if (!document.body.contains(radarStage)) return;
        discovered.push(item);
        renderNearbyList();
      }, 550 * (idx + 1));
      scanTimers.push(t);
    });

    const doneTimer = setTimeout(() => {
      if (!document.body.contains(radarStage)) return;
      radarStage.classList.remove('is-scanning');
      scanStatusText.textContent = `Found ${discovered.length} Wi-Fi devices nearby`;
      rescanBtn.disabled = false;
    }, 550 * SIMULATED_SCAN_POOL.length + 250);
    scanTimers.push(doneTimer);
  };

  // Start initial scan automatically
  runFakeWifiScan();

  rescanBtn.onclick = () => {
    addedKeys.clear();
    runFakeWifiScan();
  };

  // Mobile Scan <-> Manual toggle
  const btnEnterManual = container.querySelector('#btn-enter-manually');
  if (btnEnterManual) {
    btnEnterManual.onclick = () => {
      mobileAddMode = 'manual';
      const grid = container.querySelector('.add-device-grid');
      if (grid) {
        grid.classList.remove('is-mobile-scan');
        grid.classList.add('is-mobile-manual');
      }
      window.scrollTo(0, 0);
    };
  }

  const btnBackScan = container.querySelector('#btn-back-to-scan');
  if (btnBackScan) {
    btnBackScan.onclick = () => {
      mobileAddMode = 'scan';
      const grid = container.querySelector('.add-device-grid');
      if (grid) {
        grid.classList.remove('is-mobile-manual');
        grid.classList.add('is-mobile-scan');
      }
      window.scrollTo(0, 0);
    };
  }

  // Manual Connect Device
  container.querySelector('#btn-connect-device').onclick = () => {
    const name = nameInput.value.trim();
    const category = typeSelect.value;
    const roomId = roomSelect.value;
    const brand = brandInput.value.trim();
    const pairingCode = codeInput.value.trim();

    if (!name || !category || !roomId || !brand || !pairingCode) {
      showToast('Please fill out all required device fields');
      return;
    }

    const typeMeta = DEVICE_TYPES.find((t) => t.category === category) || DEVICE_TYPES[0];
    const newDevice = createDeviceRecord({
      name,
      brand,
      category: typeMeta.category,
      variant: typeMeta.variant,
      watts: typeMeta.watts,
      roomId
    });

    clearScanTimers();
    store.update((s) => {
      s.devices.push(newDevice);
      s.editingRoomId = roomId;
    });

    showToast(`Connected "${name}" successfully!`);
    navigate('edit-room');
  };

  container.querySelector('#btn-cancel-add-device').onclick = () => {
    clearScanTimers();
    navigate('edit-room');
  };
}