import { navigate } from '../router.js';
import { showToast } from '../ui.js';

export const meta = {
  title: 'Night Mode',
  subtitle: 'Configure lighting, climate, and quiet-hour settings when Night Mode is active.',
  backTo: 'dashboard',
  backLabel: 'Back to Dashboard'
};

const DEFAULT_NIGHT_MODE = {
  lighting: [
    { id: 'nm-l1', name: 'Living Room Lights', desc: 'Dim to 20% · Warm White', icon: 'pendant', enabled: true },
    { id: 'nm-l2', name: 'Dining Room Lights', desc: 'Turn OFF automatically', icon: 'chandelier', enabled: true },
    { id: 'nm-l3', name: 'Bed Room Lights', desc: 'Dim to 15% · Nightlight', icon: 'lamp', enabled: true },
    { id: 'nm-l4', name: 'Bedroom Oma Lights', desc: 'Keep ON at 15% for visibility', icon: 'lamp', enabled: true },
    { id: 'nm-l5', name: 'Kitchen Lights', desc: 'Turn OFF automatically', icon: 'pendant', enabled: true },
    { id: 'nm-l6', name: 'Garage Lights', desc: 'Turn OFF automatically', icon: 'bulb', enabled: true }
  ],
  comfort: [
    { id: 'nm-c1', name: 'Living Room AC', desc: 'Set to 24°C · Sleep Mode', icon: 'ac', enabled: true },
    { id: 'nm-c2', name: 'Bed Room AC', desc: 'Set to 23°C · Quiet Fan', icon: 'ac', enabled: true },
    { id: 'nm-c3', name: 'Bedroom Oma AC', desc: 'Set to 25°C · Gentle Breeze', icon: 'ac', enabled: true },
    { id: 'nm-c4', name: 'Living Room Speaker', desc: 'Lower volume to 20% & mute chimes', icon: 'speaker', enabled: true },
    { id: 'nm-c5', name: 'Living Room Robot Vacuum', desc: 'Pause scheduled cleaning until morning', icon: 'vacuum', enabled: true },
    { id: 'nm-c6', name: 'Kitchen & Dining Appliances', desc: 'Switch to quiet standby mode', icon: 'appliance', enabled: false }
  ]
};

function getNightIcon(type) {
  switch (type) {
    case 'pendant':
      return `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v4"/><path d="M7 14a5 5 0 0 1 10 0H7Z"/><path d="M10 14a2 2 0 0 0 4 0"/></svg>`;
    case 'chandelier':
      return `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><line x1="4" y1="6" x2="20" y2="6"/><path d="M8 6v4l-2 4h4l-2-4Z"/><path d="M16 6v4l-2 4h4l-2-4Z"/></svg>`;
    case 'lamp':
      return `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5h8l2 7H6l2-7Z"/><line x1="12" y1="12" x2="12" y2="19"/><line x1="8" y1="19" x2="16" y2="19"/></svg>`;
    case 'bulb':
      return `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6"/><path d="M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9V16h7v-2.1A6 6 0 0 0 12 3Z"/></svg>`;
    case 'ac':
      return `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="9" rx="2"/><line x1="7" y1="11" x2="17" y2="11"/><path d="M8 18v2M12 18v2M16 18v2"/></svg>`;
    case 'speaker':
      return `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="2" width="14" height="20" rx="3"/><circle cx="12" cy="14" r="3.5"/><circle cx="12" cy="7" r="1" fill="currentColor" stroke="none"/></svg>`;
    case 'vacuum':
      return `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3.5"/><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none"/></svg>`;
    default:
      return `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="3"/><line x1="4" y1="10" x2="20" y2="10"/><circle cx="8" cy="7" r="0.8" fill="currentColor" stroke="none"/><circle cx="11" cy="7" r="0.8" fill="currentColor" stroke="none"/></svg>`;
  }
}

export function render(container, store) {
  const state = store.getState();
  const savedConfig = state.nightModeConfig || DEFAULT_NIGHT_MODE;

  // Local draft copies so Cancel discards unsaved edits
  const draftLighting = savedConfig.lighting.map((item) => ({ ...item }));
  const draftComfort = savedConfig.comfort.map((item) => ({ ...item }));

  container.innerHTML = `
    <div class="lockdown-grid">
      <!-- LEFT CARD: LIGHTING & AMBIENCE -->
      <section class="card lockdown-card">
        <div class="lockdown-card-header">
          <h2 class="lockdown-card-title">Lighting &amp; Ambience</h2>
          <p class="lockdown-card-sub">
            All connected lights are automatically added here. Choose which adjust at night.
          </p>
        </div>

        <div class="lockdown-list">
          ${draftLighting
            .map(
              (item) => `
            <div class="lockdown-row ${item.enabled ? '' : 'is-off'}">
              <div class="lockdown-row-left">
                <span class="lockdown-icon-box">${getNightIcon(item.icon)}</span>
                <div style="min-width:0;">
                  <div class="lockdown-row-title">${item.name}</div>
                  <div class="lockdown-row-desc">${item.desc}</div>
                </div>
              </div>
              <button
                type="button"
                class="toggle ${item.enabled ? 'is-on' : ''}"
                data-toggle-night-light="${item.id}"
                role="switch"
                aria-checked="${item.enabled}"
                aria-label="Toggle ${item.name}"
              ></button>
            </div>
          `
            )
            .join('')}
        </div>
      </section>

      <!-- RIGHT CARD: COMFORT & QUIET HOURS -->
      <section class="card lockdown-card">
        <div class="lockdown-card-header">
          <h2 class="lockdown-card-title">Comfort &amp; Quiet Hours</h2>
          <p class="lockdown-card-sub">
            Automate climate, audio, and appliance behavior during Night Mode.
          </p>
        </div>

        <div class="lockdown-list">
          ${draftComfort
            .map(
              (item) => `
            <div class="lockdown-row ${item.enabled ? '' : 'is-off'}">
              <div class="lockdown-row-left">
                <span class="lockdown-icon-box">${getNightIcon(item.icon)}</span>
                <div style="min-width:0;">
                  <div class="lockdown-row-title">${item.name}</div>
                  <div class="lockdown-row-desc">${item.desc}</div>
                </div>
              </div>
              <button
                type="button"
                class="toggle ${item.enabled ? 'is-on' : ''}"
                data-toggle-night-comfort="${item.id}"
                role="switch"
                aria-checked="${item.enabled}"
                aria-label="Toggle ${item.name}"
              ></button>
            </div>
          `
            )
            .join('')}
        </div>
      </section>
    </div>

    <!-- FOOTER ACTIONS -->
    <div class="lockdown-footer">
      <button type="button" class="btn btn-secondary" id="btn-night-cancel">Cancel</button>
      <button type="button" class="btn btn-primary" id="btn-night-save">Save Changes</button>
    </div>
  `;

  // Toggle lighting item in-place (preserves scroll position)
  container.querySelectorAll('[data-toggle-night-light]').forEach((btn) => {
    btn.onclick = () => {
      const item = draftLighting.find((i) => i.id === btn.dataset.toggleNightLight);
      if (!item) return;
      item.enabled = !item.enabled;
      btn.classList.toggle('is-on', item.enabled);
      btn.setAttribute('aria-checked', String(item.enabled));
      btn.closest('.lockdown-row').classList.toggle('is-off', !item.enabled);
    };
  });

  // Toggle comfort item in-place (preserves scroll position)
  container.querySelectorAll('[data-toggle-night-comfort]').forEach((btn) => {
    btn.onclick = () => {
      const item = draftComfort.find((i) => i.id === btn.dataset.toggleNightComfort);
      if (!item) return;
      item.enabled = !item.enabled;
      btn.classList.toggle('is-on', item.enabled);
      btn.setAttribute('aria-checked', String(item.enabled));
      btn.closest('.lockdown-row').classList.toggle('is-off', !item.enabled);
    };
  });

  container.querySelector('#btn-night-cancel').onclick = () => {
    navigate('dashboard');
  };

  container.querySelector('#btn-night-save').onclick = () => {
    store.update((s) => {
      s.nightModeConfig = {
        lighting: draftLighting.map((i) => ({ ...i })),
        comfort: draftComfort.map((i) => ({ ...i }))
      };
    });
    showToast('Night Mode configuration saved');
    navigate('dashboard');
  };
}