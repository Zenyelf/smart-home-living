import { navigate } from '../router.js';
import { showToast } from '../ui.js';
import { renderDeviceArtwork, renderComplexDeviceControls } from './dashboard.js';

export const meta = {
  title: 'Device Control',
  subtitle: '',
  backTo: 'dashboard',
  backLabel: 'Back to Dashboard'
};

export function render(container, store) {
  const state = store.getState();
  const activeRoom = state.rooms.find((r) => r.id === state.selectedRoomId) || state.rooms[0];
  if (!activeRoom) {
    navigate('dashboard'); // a home with no rooms has nothing to control
    return;
  }
  const activeCategory = state.selectedCategory || 'Lighting';
  // Members only see and control the devices they have been given
  const isMember = store.getActiveAccount().role === 'member';
  const allowedIds = new Set(state.permissions?.[state.activeAccountId] || []);
  const categoryDevices = state.devices.filter(
    (d) => d.roomId === activeRoom.id && d.category === activeCategory && (!isMember || allowedIds.has(d.id))
  );

  const panelMasterOn = categoryDevices.some((d) => d.isOn);
  const isComplexCategory = activeCategory !== 'Lighting';
  const headerTitle = activeCategory === 'Lighting' ? 'Light intensity' : activeCategory;

  const compositeKey = `${activeRoom.id}::${activeCategory}`;
  let selectedDevId = state.selectedDeviceIds[compositeKey];
  if (!selectedDevId && categoryDevices.length > 0) {
    selectedDevId = categoryDevices[0].id;
  }
  const selectedDevice = categoryDevices.find((d) => d.id === selectedDevId) || categoryDevices[0];

  container.innerHTML = `
    <div class="mobile-detail-header">
      <button type="button" class="mobile-detail-back" id="btn-mobile-detail-back" aria-label="Back to Dashboard">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
      </button>
      <h1 class="mobile-detail-title">${headerTitle}</h1>
      <button
        type="button"
        class="toggle ${panelMasterOn ? 'is-on' : ''}"
        id="toggle-mobile-cat-master"
        role="switch"
        aria-checked="${panelMasterOn}"
        aria-label="Toggle all ${activeCategory} devices"
      ></button>
    </div>

    <section class="card mobile-detail-card">
      ${
        isComplexCategory && categoryDevices.length > 1
          ? `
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
        <div class="intensity-list" style="max-height:none;">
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
          : `<div style="padding:20px;text-align:center;color:var(--text-muted);">No devices in this category</div>`
      }
    </section>
  `;

  container.querySelector('#btn-mobile-detail-back').onclick = () => navigate('dashboard');

  container.querySelector('#toggle-mobile-cat-master').onclick = () => {
    store.update((s) => {
      const ids = new Set(categoryDevices.map((d) => d.id));
      const targets = s.devices.filter((d) => ids.has(d.id));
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

  // Vertical sliders (Lights, Speaker volume, Humidifier mist)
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

  // AC, Speaker, Humidifier, Vacuum controls
  const btnTempDown = container.querySelector('#btn-temp-down');
  const btnTempUp = container.querySelector('#btn-temp-up');
  if (btnTempDown && btnTempUp) {
    btnTempDown.onclick = () => {
      store.update((s) => {
        const dev = s.devices.find((d) => d.id === btnTempDown.dataset.devId);
        if (dev && dev.temp > 16) dev.temp--;
      });
    };
    btnTempUp.onclick = () => {
      store.update((s) => {
        const dev = s.devices.find((d) => d.id === btnTempUp.dataset.devId);
        if (dev && dev.temp < 30) dev.temp++;
      });
    };
  }

  container.querySelectorAll('[data-ac-mode]').forEach((btn) => {
    btn.onclick = () => store.update((s) => {
      const dev = s.devices.find((d) => d.id === btn.dataset.devId);
      if (dev) dev.mode = btn.dataset.acMode;
    });
  });

  container.querySelectorAll('[data-ac-fan]').forEach((btn) => {
    btn.onclick = () => store.update((s) => {
      const dev = s.devices.find((d) => d.id === btn.dataset.devId);
      if (dev) dev.fanSpeed = btn.dataset.acFan;
    });
  });

  container.querySelectorAll('[data-ac-toggle], [data-speaker-toggle], [data-humidifier-toggle]').forEach((btn) => {
    btn.onclick = () => store.update((s) => {
      const dev = s.devices.find((d) => d.id === btn.dataset.devId);
      const prop = btn.dataset.acToggle || btn.dataset.speakerToggle || btn.dataset.humidifierToggle;
      if (dev && prop) dev[prop] = !dev[prop];
    });
  });

  const btnSpeakerPlay = container.querySelector('#btn-speaker-play');
  if (btnSpeakerPlay) {
    btnSpeakerPlay.onclick = () => store.update((s) => {
      const dev = s.devices.find((d) => d.id === btnSpeakerPlay.dataset.devId);
      if (dev) dev.playing = !dev.playing;
    });
  }

  container.querySelectorAll('[data-speaker-preset]').forEach((btn) => {
    btn.onclick = () => store.update((s) => {
      const dev = s.devices.find((d) => d.id === btn.dataset.devId);
      if (dev) dev.preset = btn.dataset.speakerPreset;
    });
  });

  container.querySelectorAll('[data-humidifier-mode]').forEach((btn) => {
    btn.onclick = () => store.update((s) => {
      const dev = s.devices.find((d) => d.id === btn.dataset.devId);
      if (dev) dev.mode = btn.dataset.humidifierMode;
    });
  });

  const btnVacClean = container.querySelector('#btn-vacuum-clean');
  const btnVacDock = container.querySelector('#btn-vacuum-dock');
  if (btnVacClean && btnVacDock) {
    btnVacClean.onclick = () => {
      store.update((s) => {
        const dev = s.devices.find((d) => d.id === btnVacClean.dataset.devId);
        if (dev) { dev.status = 'Cleaning'; dev.isOn = true; }
      });
      showToast('Robot Vacuum starting floor cleaning');
    };
    btnVacDock.onclick = () => {
      store.update((s) => {
        const dev = s.devices.find((d) => d.id === btnVacDock.dataset.devId);
        if (dev) { dev.status = 'Returning to Dock'; dev.isOn = false; }
      });
      showToast('Robot Vacuum returning to docking station');
    };
  }
}
