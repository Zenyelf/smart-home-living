import { navigate } from '../router.js';
import { showToast } from '../ui.js';

export const meta = {
  title: 'Lockdown Mode',
  subtitle: 'Configure doors, security actions, and alerts when Lockdown Mode is active.',
  backTo: 'dashboard',
  backLabel: 'Back to Dashboard'
};

function getDoorIcon(name) {
  if (name.toLowerCase().includes('garage')) {
    return `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10L12 4l9 6v10H3V10Z"/><path d="M7 20v-7h10v7"/><line x1="7" y1="16" x2="17" y2="16"/></svg>`;
  }
  return `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="3" width="12" height="18" rx="2"/><circle cx="14.5" cy="12" r="1.2" fill="currentColor" stroke="none"/><path d="M9 8h2M9 11h2"/></svg>`;
}

function getActionIcon(name) {
  const lower = name.toLowerCase();
  if (lower.includes('cctv')) {
    return `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 8l13-3 3 7-11 3-5-7Z"/><path d="M16 12l4-1v4l-3 1"/><path d="M7 15v5h5"/></svg>`;
  }
  if (lower.includes('light') || lower.includes('floodlight')) {
    return `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v3"/><path d="M7 14a5 5 0 0 1 10 0H7Z"/><line x1="9" y1="18" x2="15" y2="18"/><line x1="10" y1="21" x2="14" y2="21"/></svg>`;
  }
  return `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>`;
}

export function render(container, store) {
  const state = store.getState();

  // Local draft copies so Cancel discards unsaved edits
  const draftDoors = state.lockdown.doors.map((d) => ({ ...d }));
  const draftActions = state.lockdown.actions.map((a) => ({ ...a }));

  const paint = () => {
    container.innerHTML = `
      <div class="lockdown-grid">
        <!-- LEFT CARD: DOORS & ENTRY POINTS -->
        <section class="card lockdown-card">
          <div class="lockdown-card-header">
            <h2 class="lockdown-card-title">Doors &amp; Entry Points</h2>
            <p class="lockdown-card-sub">
              All connected door locks are automatically added here. Choose which engage.
            </p>
          </div>

          <div class="lockdown-list">
            ${draftDoors
              .map(
                (door) => `
              <div class="lockdown-row ${door.enabled ? '' : 'is-off'}">
                <div class="lockdown-row-left">
                  <span class="lockdown-icon-box">${getDoorIcon(door.name)}</span>
                  <div style="min-width:0;">
                    <div class="lockdown-row-title">${door.name}</div>
                    <div class="lockdown-row-desc">${door.location}</div>
                  </div>
                </div>
                <button
                  type="button"
                  class="toggle ${door.enabled ? 'is-on' : ''}"
                  data-toggle-door="${door.id}"
                  role="switch"
                  aria-checked="${door.enabled}"
                  aria-label="Toggle ${door.name}"
                ></button>
              </div>
            `
              )
              .join('')}
          </div>
        </section>

        <!-- RIGHT CARD: SECURITY ACTIONS -->
        <section class="card lockdown-card">
          <div class="lockdown-card-header">
            <h2 class="lockdown-card-title">Security Actions</h2>
            <p class="lockdown-card-sub">
              All connected cameras, outdoor lights, and alarms are automatically added here.
            </p>
          </div>

          <div class="lockdown-list">
            ${draftActions
              .map(
                (act) => `
              <div class="lockdown-row ${act.enabled ? '' : 'is-off'}">
                <div class="lockdown-row-left">
                  <span class="lockdown-icon-box">${getActionIcon(act.name)}</span>
                  <div style="min-width:0;">
                    <div class="lockdown-row-title">${act.name}</div>
                    <div class="lockdown-row-desc">${act.desc}</div>
                  </div>
                </div>
                <button
                  type="button"
                  class="toggle ${act.enabled ? 'is-on' : ''}"
                  data-toggle-action="${act.id}"
                  role="switch"
                  aria-checked="${act.enabled}"
                  aria-label="Toggle ${act.name}"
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
        <button type="button" class="btn btn-secondary" id="btn-lockdown-cancel">Cancel</button>
        <button type="button" class="btn btn-primary" id="btn-lockdown-save">Save Changes</button>
      </div>
    `;

    // Toggle door in draft (in-place without snapping scroll)
    container.querySelectorAll('[data-toggle-door]').forEach((btn) => {
      btn.onclick = () => {
        const door = draftDoors.find((d) => d.id === btn.dataset.toggleDoor);
        if (!door) return;
        door.enabled = !door.enabled;
        btn.classList.toggle('is-on', door.enabled);
        btn.setAttribute('aria-checked', String(door.enabled));
        btn.closest('.lockdown-row').classList.toggle('is-off', !door.enabled);
      };
    });

    // Toggle security action in draft (in-place without snapping scroll)
    container.querySelectorAll('[data-toggle-action]').forEach((btn) => {
      btn.onclick = () => {
        const act = draftActions.find((a) => a.id === btn.dataset.toggleAction);
        if (!act) return;
        act.enabled = !act.enabled;
        btn.classList.toggle('is-on', act.enabled);
        btn.setAttribute('aria-checked', String(act.enabled));
        btn.closest('.lockdown-row').classList.toggle('is-off', !act.enabled);
      };
    });

    container.querySelector('#btn-lockdown-cancel').onclick = () => {
      navigate('dashboard');
    };

    container.querySelector('#btn-lockdown-save').onclick = () => {
      store.update((s) => {
        s.lockdown.doors = draftDoors.map((d) => ({ ...d }));
        s.lockdown.actions = draftActions.map((a) => ({ ...a }));
      });
      showToast('Lockdown Mode configuration saved');
      navigate('dashboard');
    };
  };

  paint();
}