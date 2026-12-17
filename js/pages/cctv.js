import { showToast } from '../ui.js';
import { navigate } from '../router.js';
import { playEnter } from '../transitions.js';

export const meta = {
  title: 'CCTV Menu',
  subtitle: '',
  backTo: 'dashboard',
  backLabel: 'Back to Dashboard'
};

let cctvClockInterval = null;
let shownScreen = null; // phone layout: menu, live or playback

// Local UI state for the CCTV viewer (persists while interacting on this page)
const viewState = {
  mobileScreen: 'menu', // 'menu' | 'live' | 'playback'
  panX: 0,
  panY: 0,
  zoom: 1,
  muted: false,
  talking: false,
  recording: false,
  playing: true,
  scrubberPct: 48, // 0..100 across 08:00 -> 11:00
  expanded: false // phone full screen
};

// Phone full screen is a CSS class, so it survives redraws (mute, live updates).
// Real fullscreen on the whole page only adds hiding the browser bars.
function setExpanded(on) {
  viewState.expanded = on;
  document.getElementById('cctv-mobile-stage')?.classList.toggle('is-expanded', on);
  if (on) document.documentElement.requestFullscreen?.().catch(() => {});
  else if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
}

// The phone's back button or gesture also closes it
document.addEventListener('fullscreenchange', () => {
  if (!document.fullscreenElement && viewState.expanded) setExpanded(false);
});
window.addEventListener('hashchange', () => {
  if (viewState.expanded) setExpanded(false);
});

const ACTIVITY_LOG = [
  { time: '10:02 AM', desc: 'Motion detected in Living Room' },
  { time: '09:45 AM', desc: 'Front Door unlocked' },
  { time: '09:15 AM', desc: 'Motion detected in Backyard' },
  { time: '08:50 AM', desc: 'Garage Door closed automatically' },
  { time: '08:22 AM', desc: 'Motion detected in Kitchen' },
  { time: '08:05 AM', desc: 'Dining Room camera reconnected' }
];

const ROOM_EVENTS = [
  { time: '10:02 AM', desc: 'Motion detected · 0:24', pct: 68, warn: false },
  { time: '09:20 AM', desc: 'Person detected · 0:45', pct: 44, warn: false },
  { time: '08:45 AM', desc: 'Sound detected · 0:15', pct: 25, warn: true },
  { time: '08:12 AM', desc: 'Motion detected · 0:18', pct: 8, warn: false },
  { time: '08:02 AM', desc: 'Camera online · 0:10', pct: 2, warn: false }
];

// Used by the member dashboard to open a camera straight away (phone layout)
export function openLiveView() {
  Object.assign(viewState, { mobileScreen: 'live', panX: 0, panY: 0, zoom: 1 });
}

function formatClock() {
  return new Date().toTimeString().slice(0, 8);
}

function pctToPlaybackTime(pct) {
  // Maps 0% -> 08:00:00, 100% -> 11:00:00 (180 minutes)
  const totalSeconds = Math.round((pct / 100) * 180 * 60);
  const hrs = 8 + Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function renderRoomFeedArtwork(room) {
  if (room.photo) {
    return `<img src="${room.photo}" alt="${room.name} CCTV feed" />`;
  }

  // Distinct stylized architectural scenes per room until real DB images are loaded
  const palettes = {
    'living-room': { wall: '#EAE5D8', floor: '#D5CEBC', accent: '#5A6B58', sofa: '#9A9482' },
    kitchen: { wall: '#EEEBE3', floor: '#CFCBC0', accent: '#7D9FB2', sofa: '#B2AC9E' },
    garage: { wall: '#323632', floor: '#252825', accent: '#6E736C', sofa: '#484D48' },
    'dining-room': { wall: '#E8E0D0', floor: '#CBBFA9', accent: '#8E7858', sofa: '#A4937A' },
    balcony: { wall: '#DCE6E2', floor: '#C9C4B5', accent: '#5A6B58', sofa: '#8A9A87' }
  };
  const p = palettes[room.id] || palettes['living-room'];

  return `
    <svg viewBox="0 0 640 360" preserveAspectRatio="xMidYMid slice" fill="none">
      <rect width="640" height="360" fill="${p.wall}"/>
      <rect x="0" y="250" width="640" height="110" fill="${p.floor}"/>
      <rect x="210" y="42" width="220" height="132" rx="6" fill="#F7F5EE" stroke="#BEB7A7" stroke-width="4"/>
      <line x1="320" y1="42" x2="320" y2="174" stroke="#BEB7A7" stroke-width="3"/>
      <line x1="210" y1="108" x2="430" y2="108" stroke="#BEB7A7" stroke-width="3"/>
      <rect x="176" y="198" width="288" height="78" rx="18" fill="${p.sofa}"/>
      <rect x="194" y="182" width="252" height="40" rx="12" fill="${p.sofa}" opacity="0.85"/>
      <rect x="34" y="210" width="96" height="82" rx="18" fill="${p.accent}"/>
      <rect x="236" y="294" width="168" height="18" rx="6" fill="#B69F7D"/>
      <rect x="524" y="226" width="46" height="54" rx="8" fill="#C7C0AE"/>
      <circle cx="547" cy="196" r="34" fill="#6E826B"/>
      <circle cx="526" cy="210" r="22" fill="#5A6B58"/>
    </svg>
  `;
}

export function render(container, store) {
  if (cctvClockInterval) {
    clearInterval(cctvClockInterval);
    cctvClockInterval = null;
  }

  const state = store.getState();
  // Members only see cameras in rooms where they have been given a device
  const isMember = store.getActiveAccount().role === 'member';
  const allowedIds = new Set(state.permissions?.[state.activeAccountId] || []);
  const cctvRooms = state.rooms.filter(
    (r) => r.hasCctv && (!isMember || state.devices.some((d) => d.roomId === r.id && allowedIds.has(d.id)))
  );
  if (isMember && !cctvRooms.length) {
    navigate('dashboard');
    return;
  }
  const currentIndex = Math.max(
    0,
    cctvRooms.findIndex((r) => r.id === state.selectedRoomId)
  );
  const selected = cctvRooms[currentIndex] || cctvRooms[0];
  const otherRooms = cctvRooms.filter((r) => r.id !== selected?.id);

  if (window.innerWidth <= 960) {
    renderMobileCctv(container, store, cctvRooms, selected);
    return;
  }

  container.innerHTML = `
    <div class="cctv-grid">
      <!-- LEFT MAIN CCTV PANEL -->
      <section class="card cctv-main-card">
        <div class="cctv-main-header">
          <h2 class="cctv-room-title">${selected ? selected.name : 'Living Room'}</h2>
          <span class="badge badge-sage">Camera ${currentIndex + 1} of ${cctvRooms.length}</span>
        </div>

        <!-- Live Video Stage -->
        <div class="cctv-stage" id="cctv-stage">
          <div
            class="cctv-feed-viewport"
            id="cctv-viewport"
            style="transform: translate(${viewState.panX}px, ${viewState.panY}px) scale(${viewState.zoom});"
          >
            ${selected ? renderRoomFeedArtwork(selected) : ''}
          </div>

          <div class="cctv-flash" id="cctv-flash"></div>

          <!-- Top-Left Live Clock -->
          <div class="cctv-stage-clock">
            <span class="cctv-stage-clock-dot"></span>
            <span id="cctv-live-clock">${formatClock()}</span>
          </div>

          <!-- Top-Right Zoom Readout -->
          <div class="cctv-zoom-pill" id="cctv-zoom-label">${viewState.zoom.toFixed(1)}x</div>

          <!-- Left / Right Camera Switcher Arrows -->
          <button class="cctv-nav-arrow is-prev" id="btn-cam-prev" aria-label="Previous camera">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
          </button>
          <button class="cctv-nav-arrow is-next" id="btn-cam-next" aria-label="Next camera">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
          </button>

          <!-- Bottom-Left PTZ Analog Pad & Zoom -->
          <div class="cctv-ptz-dock">
            <div class="ptz-pad" aria-label="Pan and tilt camera">
              <button class="ptz-dir-btn is-up" data-ptz="up" title="Tilt up">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="18 15 12 9 6 15"/></svg>
              </button>
              <button class="ptz-dir-btn is-down" data-ptz="down" title="Tilt down">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
              </button>
              <button class="ptz-dir-btn is-left" data-ptz="left" title="Pan left">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
              </button>
              <button class="ptz-dir-btn is-right" data-ptz="right" title="Pan right">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
              </button>
              <button class="ptz-center-btn" data-ptz="reset" title="Reset camera angle"></button>
            </div>

            <div class="ptz-zoom-pill">
              <button class="ptz-zoom-btn" id="btn-zoom-out" aria-label="Zoom out">−</button>
              <span class="ptz-zoom-divider"></span>
              <button class="ptz-zoom-btn" id="btn-zoom-in" aria-label="Zoom in">+</button>
            </div>
          </div>

          <!-- Bottom-Right Sound & Fullscreen -->
          <div class="cctv-media-dock">
            <button class="cctv-media-btn ${viewState.muted ? 'is-muted' : ''}" id="btn-cctv-sound" aria-label="Toggle sound" title="${viewState.muted ? 'Unmute' : 'Mute'}">
              ${
                viewState.muted
                  ? `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>`
                  : `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>`
              }
            </button>
            <button class="cctv-media-btn" id="btn-cctv-fullscreen" aria-label="Toggle fullscreen" title="Fullscreen">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><polyline points="21 15 21 21 15 21"/><polyline points="3 9 3 3 9 3"/></svg>
            </button>
          </div>
        </div>

        <!-- Talk / Snapshot / Record Buttons -->
        <div class="cctv-actions-row">
          <button class="cctv-action-pill ${viewState.talking ? 'is-active' : ''}" id="btn-cctv-talk">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>
            <span>${viewState.talking ? 'Talking...' : 'Talk'}</span>
          </button>

          <button class="cctv-action-pill" id="btn-cctv-snapshot">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
            <span>Snapshot</span>
          </button>

          <button class="cctv-action-pill ${viewState.recording ? 'is-recording' : ''}" id="btn-cctv-record">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2" ry="2"/></svg>
            <span>${viewState.recording ? 'Recording...' : 'Record'}</span>
          </button>
        </div>

        <!-- Slideable Playback Timeline -->
        <div class="playback-card">
          <div class="playback-ruler-wrap" id="playback-scrubber" role="slider" aria-label="Playback timeline" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${viewState.scrubberPct}">
            <div class="playback-hours">
              <span>08:00</span>
              <span>09:00</span>
              <span>10:00</span>
              <span>11:00</span>
            </div>
            <div class="playback-ticks">
              ${Array.from({ length: 31 })
                .map((_, i) => `<span class="playback-tick ${i % 10 === 0 ? 'is-major' : ''}"></span>`)
                .join('')}
            </div>
            <div class="playback-track">
              <span class="playback-seg is-motion" style="left:28%;width:18%;"></span>
              <span class="playback-seg is-door" style="left:52%;width:4%;"></span>
              <span class="playback-seg is-alert" style="left:60%;width:14%;"></span>
            </div>
            <div class="playback-playhead" id="playback-playhead" style="left:${viewState.scrubberPct}%;"></div>
          </div>

          <div class="playback-footer">
            <div class="playback-controls">
              <button class="playback-icon-btn" id="btn-playback-toggle" aria-label="Play or pause playback">
                ${
                  viewState.playing
                    ? `<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>`
                    : `<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg>`
                }
              </button>
              <button class="playback-icon-btn" id="btn-playback-rewind">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><polygon points="11 19 2 12 11 5 11 19"/><polygon points="22 19 13 12 22 5 22 19"/></svg>
                <span>Rewind</span>
              </button>
              <span class="playback-time-readout" id="playback-time-readout">${pctToPlaybackTime(viewState.scrubberPct)}</span>
            </div>

            <button class="btn btn-outline btn-sm" id="btn-view-playback">View Playback</button>
          </div>
        </div>
      </section>

      <!-- RIGHT COLUMN: OTHER CAMERAS + RECENT ACTIVITY -->
      <div class="cctv-right-col">
        <section class="card">
          <h3 class="card-title">Other Cameras</h3>
          <div class="other-cameras-list">
            ${otherRooms
              .map(
                (room, idx) => `
              <button class="cam-preview-item" data-switch-cam="${room.id}">
                <div class="cam-thumb">${renderRoomFeedArtwork(room)}</div>
                <div>
                  <div class="cam-item-name">${room.name}</div>
                  <div class="cam-item-status">
                    <span class="cam-live-dot"></span>
                    <span>LIVE</span>
                    ${idx === 0 ? '<span class="motion-note">· Motion Detected</span>' : ''}
                  </div>
                </div>
              </button>
            `
              )
              .join('')}
          </div>
        </section>

        <section class="card">
          <h3 class="card-title">Recent Activity</h3>
          <div class="activity-list">
            ${ACTIVITY_LOG.map(
              (item) => `
              <div class="activity-item">
                <span class="activity-dot-badge"></span>
                <div>
                  <div class="activity-time">${item.time}</div>
                  <div class="activity-desc">${item.desc}</div>
                </div>
              </div>
            `
            ).join('')}
          </div>
        </section>
      </div>
    </div>
  `;

  // Live ticking clock
  const clockEl = container.querySelector('#cctv-live-clock');
  if (clockEl) {
    cctvClockInterval = setInterval(() => {
      if (!document.body.contains(clockEl)) {
        clearInterval(cctvClockInterval);
        cctvClockInterval = null;
        return;
      }
      clockEl.textContent = formatClock();
    }, 1000);
  }

  const viewportEl = container.querySelector('#cctv-viewport');
  const zoomLabelEl = container.querySelector('#cctv-zoom-label');

  const applyTransform = () => {
    if (viewportEl) {
      viewportEl.style.transform = `translate(${viewState.panX}px, ${viewState.panY}px) scale(${viewState.zoom})`;
    }
    if (zoomLabelEl) {
      zoomLabelEl.textContent = `${viewState.zoom.toFixed(1)}x`;
    }
  };

  // Switch camera helper
  const switchCameraByOffset = (offset) => {
    if (!cctvRooms.length) return;
    const nextIdx = (currentIndex + offset + cctvRooms.length) % cctvRooms.length;
    viewState.panX = 0;
    viewState.panY = 0;
    viewState.zoom = 1;
    store.update((s) => {
      s.selectedRoomId = cctvRooms[nextIdx].id;
    });
  };

  container.querySelector('#btn-cam-prev').onclick = () => switchCameraByOffset(-1);
  container.querySelector('#btn-cam-next').onclick = () => switchCameraByOffset(1);

  container.querySelectorAll('[data-switch-cam]').forEach((btn) => {
    btn.onclick = () => {
      viewState.panX = 0;
      viewState.panY = 0;
      viewState.zoom = 1;
      store.update((s) => {
        s.selectedRoomId = btn.dataset.switchCam;
      });
    };
  });

  // PTZ Pan/Tilt controls
  container.querySelectorAll('[data-ptz]').forEach((btn) => {
    btn.onclick = () => {
      const dir = btn.dataset.ptz;
      const step = 24;
      const limit = 72;
      if (dir === 'up') viewState.panY = Math.min(limit, viewState.panY + step);
      if (dir === 'down') viewState.panY = Math.max(-limit, viewState.panY - step);
      if (dir === 'left') viewState.panX = Math.min(limit, viewState.panX + step);
      if (dir === 'right') viewState.panX = Math.max(-limit, viewState.panX - step);
      if (dir === 'reset') {
        viewState.panX = 0;
        viewState.panY = 0;
        viewState.zoom = 1;
      }
      applyTransform();
    };
  });

  // Zoom controls
  container.querySelector('#btn-zoom-in').onclick = () => {
    viewState.zoom = Math.min(2.4, +(viewState.zoom + 0.2).toFixed(1));
    applyTransform();
  };

  container.querySelector('#btn-zoom-out').onclick = () => {
    viewState.zoom = Math.max(1.0, +(viewState.zoom - 0.2).toFixed(1));
    applyTransform();
  };

  // Sound toggle
  container.querySelector('#btn-cctv-sound').onclick = () => {
    viewState.muted = !viewState.muted;
    showToast(viewState.muted ? 'Camera audio muted' : 'Camera audio unmuted');
    render(container, store);
  };

  // Fullscreen toggle
  container.querySelector('#btn-cctv-fullscreen').onclick = () => {
    const stageEl = container.querySelector('#cctv-stage');
    if (!document.fullscreenElement) {
      stageEl.requestFullscreen?.().catch(() => showToast('Fullscreen not supported in this view'));
    } else {
      document.exitFullscreen?.();
    }
  };

  // Talk / Snapshot / Record buttons
  container.querySelector('#btn-cctv-talk').onclick = () => {
    viewState.talking = !viewState.talking;
    showToast(viewState.talking ? `Two-way mic active on ${selected.name}` : 'Microphone muted');
    render(container, store);
  };

  container.querySelector('#btn-cctv-snapshot').onclick = () => {
    const flashEl = container.querySelector('#cctv-flash');
    if (flashEl) {
      flashEl.classList.add('is-flashing');
      setTimeout(() => flashEl.classList.remove('is-flashing'), 180);
    }
    showToast(`Snapshot captured from ${selected.name}`);
  };

  container.querySelector('#btn-cctv-record').onclick = () => {
    viewState.recording = !viewState.recording;
    showToast(viewState.recording ? `Recording ${selected.name} feed...` : 'Recording saved');
    render(container, store);
  };

  // Slideable Playback Timeline Scrubber
  const scrubberEl = container.querySelector('#playback-scrubber');
  const playheadEl = container.querySelector('#playback-playhead');
  const timeReadoutEl = container.querySelector('#playback-time-readout');

  const updateScrubber = (clientX) => {
    const rect = scrubberEl.getBoundingClientRect();
    const pct = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
    viewState.scrubberPct = pct;
    playheadEl.style.left = `${pct}%`;
    timeReadoutEl.textContent = pctToPlaybackTime(pct);
    scrubberEl.setAttribute('aria-valuenow', Math.round(pct));
  };

  scrubberEl.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    scrubberEl.setPointerCapture(e.pointerId);
    updateScrubber(e.clientX);

    const onMove = (ev) => updateScrubber(ev.clientX);
    const onUp = () => {
      scrubberEl.removeEventListener('pointermove', onMove);
      scrubberEl.removeEventListener('pointerup', onUp);
      scrubberEl.removeEventListener('pointercancel', onUp);
    };

    scrubberEl.addEventListener('pointermove', onMove);
    scrubberEl.addEventListener('pointerup', onUp);
    scrubberEl.addEventListener('pointercancel', onUp);
  });

  container.querySelector('#btn-playback-toggle').onclick = () => {
    viewState.playing = !viewState.playing;
    render(container, store);
  };

  container.querySelector('#btn-playback-rewind').onclick = () => {
    viewState.scrubberPct = Math.max(0, viewState.scrubberPct - 10);
    playheadEl.style.left = `${viewState.scrubberPct}%`;
    timeReadoutEl.textContent = pctToPlaybackTime(viewState.scrubberPct);
    showToast(`Rewound to ${pctToPlaybackTime(viewState.scrubberPct)}`);
  };

  container.querySelector('#btn-view-playback').onclick = () => {
    showToast(`Viewing playback at ${pctToPlaybackTime(viewState.scrubberPct)}`);
  };
}

function renderMobileCctv(container, store, cctvRooms, activeRoom) {
  if (!activeRoom) {
    container.innerHTML = `<p class="text-muted" style="text-align:center;margin-top:40px;">No rooms with a camera yet.</p>`;
    return;
  }

  const screen = viewState.mobileScreen || 'menu';
  // Animate only when moving to another screen, not on every redraw
  const isNewScreen = screen !== shownScreen && container.querySelector('.cctv-mobile-wrap');
  shownScreen = screen;
  if (isNewScreen) queueMicrotask(() => playEnter(container.querySelector('.cctv-mobile-wrap')));
  const otherRooms = cctvRooms.filter((r) => r.id !== activeRoom.id);
  const chevronLeft = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>`;
  const speakerIcon = viewState.muted
    ? `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>`
    : `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>`;
  const stageControls = `
    <div class="cctv-mobile-stage-controls">
      <button type="button" class="cctv-mobile-icon-btn" id="btn-cctv-mute" aria-label="Toggle Mute">${speakerIcon}</button>
      <button type="button" class="cctv-mobile-icon-btn" id="btn-cctv-fs" aria-label="Fullscreen">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>
      </button>
    </div>`;

  const show = (nextScreen) => {
    if (viewState.expanded) setExpanded(false);
    viewState.mobileScreen = nextScreen;
    render(container, store);
  };
  const bindStageControls = () => {
    container.querySelector('#btn-cctv-mute').onclick = () => {
      viewState.muted = !viewState.muted;
      render(container, store);
    };
    container.querySelector('#btn-cctv-fs').onclick = () => {
      setExpanded(!viewState.expanded);
    };
  };

  if (screen === 'menu') {
    container.innerHTML = `
      <div class="cctv-mobile-wrap">
        <h2 class="cctv-mobile-section-title">My Cameras</h2>

        <div class="cctv-mobile-hero" data-open-cam="${activeRoom.id}">
          ${renderRoomFeedArtwork(activeRoom)}
        </div>

        <div class="cctv-mobile-cam-list">
          ${otherRooms
            .map(
              (room, idx) => `
            <button type="button" class="cctv-mobile-cam-row" data-open-cam="${room.id}">
              <div class="cctv-mobile-cam-thumb">${renderRoomFeedArtwork(room)}</div>
              <div>
                <div class="cctv-mobile-cam-name">${room.name}</div>
                <div class="cctv-mobile-cam-status">
                  <span class="cctv-live-dot"></span>
                  <span class="cctv-live-text">LIVE</span>
                  ${idx === 0 ? '<span>· Motion Detected</span>' : ''}
                </div>
              </div>
            </button>
          `
            )
            .join('')}
        </div>

        <section class="card cctv-mobile-events-card">
          <h3 class="cctv-mobile-section-title">Recent Activity</h3>
          <div class="cctv-mobile-events-list">
            ${ACTIVITY_LOG.map(
              (item) => `
              <div class="cctv-event-row">
                <span class="cctv-event-dot"></span>
                <div class="cctv-event-meta">
                  <div class="cctv-event-time">${item.time}</div>
                  <div class="cctv-event-desc">${item.desc}</div>
                </div>
              </div>
            `
            ).join('')}
          </div>
        </section>
      </div>
    `;

    container.querySelectorAll('[data-open-cam]').forEach((el) => {
      el.onclick = () => {
        viewState.mobileScreen = 'live';
        viewState.panX = 0;
        viewState.panY = 0;
        viewState.zoom = 1;
        store.update((s) => {
          s.selectedRoomId = el.dataset.openCam;
        });
      };
    });
    return;
  }

  if (screen === 'live') {
    const transform = `translate(${viewState.panX}px, ${viewState.panY}px) scale(${viewState.zoom})`;
    container.innerHTML = `
      <div class="cctv-mobile-wrap">
        <div class="cctv-mobile-subheader">
          <button type="button" class="cctv-mobile-back-btn" id="btn-cctv-back-menu" aria-label="Back to CCTV Menu">${chevronLeft}</button>
          <div class="cctv-mobile-room-title">${activeRoom.name}</div>
          <button type="button" class="cctv-mobile-pill-btn" id="btn-cctv-open-playback">Playback</button>
        </div>

        <div class="cctv-mobile-stage ${viewState.expanded ? 'is-expanded' : ''}" id="cctv-mobile-stage">
          <div class="cctv-mobile-stage-inner" style="transform:${transform};">
            ${renderRoomFeedArtwork(activeRoom)}
          </div>
          <div class="cctv-mobile-clock-pill">
            <span class="rec-dot"></span>
            <span id="cctv-live-clock">${formatClock()}</span>
          </div>
          ${stageControls}
          <!-- Analog pad, shown only in full screen -->
          <div class="cctv-ptz-dock">
            <div class="ptz-pad" aria-label="Pan and tilt camera">
              <button type="button" class="ptz-dir-btn is-up" data-pan="up" aria-label="Tilt up">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="18 15 12 9 6 15"/></svg>
              </button>
              <button type="button" class="ptz-dir-btn is-down" data-pan="down" aria-label="Tilt down">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
              </button>
              <button type="button" class="ptz-dir-btn is-left" data-pan="left" aria-label="Pan left">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
              </button>
              <button type="button" class="ptz-dir-btn is-right" data-pan="right" aria-label="Pan right">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
              </button>
              <button type="button" class="ptz-center-btn" data-pan="reset" aria-label="Reset camera angle"></button>
            </div>
            <div class="ptz-zoom-pill">
              <button type="button" class="ptz-zoom-btn" data-zoom="-0.2" aria-label="Zoom out">−</button>
              <span class="ptz-zoom-divider"></span>
              <button type="button" class="ptz-zoom-btn" data-zoom="0.2" aria-label="Zoom in">+</button>
            </div>
          </div>
        </div>

        <div class="cctv-mobile-actions">
          <button type="button" class="cctv-mobile-action-pill ${viewState.talking ? 'is-active' : ''}" id="btn-cctv-talk">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/></svg>
            Talk
          </button>
          <button type="button" class="cctv-mobile-action-pill" id="btn-cctv-snap">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
            Snapshot
          </button>
          <button type="button" class="cctv-mobile-action-pill ${viewState.recording ? 'is-active' : ''}" id="btn-cctv-rec">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2"/></svg>
            Record
          </button>
        </div>

        <section class="card cctv-mobile-pov-card">
          <h3 class="cctv-mobile-section-title">Camera POV</h3>
          <div class="cctv-mobile-pov-body">
            <div class="mobile-ptz-wheel">
              <button type="button" class="mobile-ptz-dir mobile-ptz-up" data-pan="up" aria-label="Pan Up">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="18 15 12 9 6 15"/></svg>
              </button>
              <button type="button" class="mobile-ptz-dir mobile-ptz-down" data-pan="down" aria-label="Pan Down">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
              </button>
              <button type="button" class="mobile-ptz-dir mobile-ptz-left" data-pan="left" aria-label="Pan Left">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
              </button>
              <button type="button" class="mobile-ptz-dir mobile-ptz-right" data-pan="right" aria-label="Pan Right">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
              </button>
              <button type="button" class="mobile-ptz-center" data-pan="reset" aria-label="Reset View"></button>
            </div>
            <div class="mobile-ptz-zoom-col">
              <button type="button" class="mobile-ptz-zoom-btn" id="btn-zoom-in" aria-label="Zoom In">+</button>
              <span class="mobile-ptz-zoom-label">Zoom</span>
              <button type="button" class="mobile-ptz-zoom-btn" id="btn-zoom-out" aria-label="Zoom Out">−</button>
            </div>
          </div>
        </section>
      </div>
    `;

    const clockEl = container.querySelector('#cctv-live-clock');
    cctvClockInterval = setInterval(() => (clockEl.textContent = formatClock()), 1000);

    bindStageControls();
    container.querySelector('#btn-cctv-back-menu').onclick = () => show('menu');
    container.querySelector('#btn-cctv-open-playback').onclick = () => show('playback');
    container.querySelector('#btn-cctv-talk').onclick = () => {
      viewState.talking = !viewState.talking;
      showToast(viewState.talking ? `Two-way audio active on ${activeRoom.name}` : 'Microphone muted');
      render(container, store);
    };
    container.querySelector('#btn-cctv-snap').onclick = () => showToast(`Snapshot saved from ${activeRoom.name}`);
    container.querySelector('#btn-cctv-rec').onclick = () => {
      viewState.recording = !viewState.recording;
      showToast(viewState.recording ? 'Recording started' : 'Recording saved');
      render(container, store);
    };

    container.querySelectorAll('[data-pan]').forEach((btn) => {
      btn.onclick = () => {
        const dir = btn.dataset.pan;
        if (dir === 'up') viewState.panY = Math.min(24, viewState.panY + 8);
        if (dir === 'down') viewState.panY = Math.max(-24, viewState.panY - 8);
        if (dir === 'left') viewState.panX = Math.min(24, viewState.panX + 8);
        if (dir === 'right') viewState.panX = Math.max(-24, viewState.panX - 8);
        if (dir === 'reset') { viewState.panX = 0; viewState.panY = 0; viewState.zoom = 1; }
        render(container, store);
      };
    });
    container.querySelectorAll('[data-zoom]').forEach((btn) => {
      btn.onclick = () => {
        const next = viewState.zoom + Number(btn.dataset.zoom);
        viewState.zoom = Math.max(1, Math.min(2, +next.toFixed(1)));
        render(container, store);
      };
    });
    container.querySelector('#btn-zoom-in').onclick = () => {
      viewState.zoom = Math.min(2, +(viewState.zoom + 0.2).toFixed(1));
      render(container, store);
    };
    container.querySelector('#btn-zoom-out').onclick = () => {
      viewState.zoom = Math.max(1, +(viewState.zoom - 0.2).toFixed(1));
      render(container, store);
    };
    return;
  }

  // Screen 3: Playback View
  container.innerHTML = `
    <div class="cctv-mobile-wrap">
      <div class="cctv-mobile-subheader">
        <button type="button" class="cctv-mobile-back-btn" id="btn-cctv-back-live" aria-label="Back to Live View">${chevronLeft}</button>
        <div class="cctv-mobile-room-title">${activeRoom.name}</div>
        <button type="button" class="cctv-mobile-pill-btn" id="btn-cctv-today">Today</button>
      </div>

      <div class="cctv-mobile-stage ${viewState.expanded ? 'is-expanded' : ''}" id="cctv-mobile-stage">
        <div class="cctv-mobile-stage-inner">
          ${renderRoomFeedArtwork(activeRoom)}
        </div>
        <button type="button" class="cctv-mobile-center-play" id="btn-cctv-center-play" aria-label="${viewState.playing ? 'Pause' : 'Play'}">
          ${
            viewState.playing
              ? `<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>`
              : `<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg>`
          }
        </button>
        ${stageControls}
      </div>

      <section class="card cctv-mobile-playback-card">
        <h3 class="cctv-mobile-section-title">Playback Timeline</h3>
        <div class="playback-ruler-wrap" id="mobile-playback-scrubber" role="slider" aria-label="Playback timeline" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(viewState.scrubberPct)}">
          <div class="playback-hours">
            <span>08:00</span><span>09:00</span><span>10:00</span><span>11:00</span>
          </div>
          <div class="playback-track">
            <span class="playback-seg is-motion" style="left:38%;width:22%;"></span>
            <span class="playback-seg is-alert" style="left:72%;width:18%;"></span>
          </div>
          <div class="playback-playhead" id="mobile-playback-head" style="left:${viewState.scrubberPct}%;"></div>
        </div>
        <div class="cctv-mobile-playback-controls">
          <button type="button" class="cctv-mobile-ctrl-btn" id="btn-mobile-rewind">◀◀ Rewind</button>
          <button type="button" class="cctv-mobile-ctrl-btn" id="btn-mobile-play">${viewState.playing ? '❚❚ Pause' : '▶ Play'}</button>
          <button type="button" class="cctv-go-live-btn" id="btn-mobile-go-live">
            <span class="cctv-live-dot"></span> GO LIVE
          </button>
        </div>
      </section>

      <section class="card cctv-mobile-events-card">
        <div class="cctv-mobile-events-header">
          <h3 class="cctv-mobile-section-title">${activeRoom.name} Events</h3>
          <span class="text-muted" style="font-size:12px;">${ROOM_EVENTS.length} clips</span>
        </div>
        <div class="cctv-mobile-events-list">
          ${ROOM_EVENTS.map(
            (ev) => `
            <div class="cctv-event-row">
              <span class="cctv-event-dot ${ev.warn ? 'is-warn' : ''}"></span>
              <div class="cctv-event-meta">
                <div class="cctv-event-time">${ev.time}</div>
                <div class="cctv-event-desc">${ev.desc}</div>
              </div>
              <button type="button" class="cctv-event-play-btn" data-seek-pct="${ev.pct}" aria-label="Play clip at ${ev.time}">▶</button>
            </div>
          `
          ).join('')}
        </div>
      </section>
    </div>
  `;

  bindStageControls();
  container.querySelector('#btn-cctv-back-live').onclick = () => show('live');
  container.querySelector('#btn-mobile-go-live').onclick = () => show('live');

  // Drag or tap the timeline, like on desktop
  const scrubber = container.querySelector('#mobile-playback-scrubber');
  const head = container.querySelector('#mobile-playback-head');
  const scrubTo = (clientX) => {
    const rect = scrubber.getBoundingClientRect();
    viewState.scrubberPct = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
    head.style.left = `${viewState.scrubberPct}%`;
    scrubber.setAttribute('aria-valuenow', Math.round(viewState.scrubberPct));
  };
  scrubber.onpointerdown = (e) => {
    e.preventDefault();
    scrubber.setPointerCapture(e.pointerId);
    scrubTo(e.clientX);
  };
  scrubber.onpointermove = (e) => {
    if (scrubber.hasPointerCapture(e.pointerId)) scrubTo(e.clientX);
  };

  const togglePlay = () => {
    viewState.playing = !viewState.playing;
    render(container, store);
  };
  container.querySelector('#btn-cctv-center-play').onclick = togglePlay;
  container.querySelector('#btn-mobile-play').onclick = togglePlay;
  container.querySelector('#btn-mobile-rewind').onclick = () => {
    viewState.scrubberPct = Math.max(0, viewState.scrubberPct - 10);
    showToast(`Rewound to ${pctToPlaybackTime(viewState.scrubberPct)}`);
    render(container, store);
  };
  container.querySelectorAll('[data-seek-pct]').forEach((btn) => {
    btn.onclick = () => {
      viewState.scrubberPct = Number(btn.dataset.seekPct);
      viewState.playing = true;
      showToast(`Playing clip at ${pctToPlaybackTime(viewState.scrubberPct)}`);
      render(container, store);
    };
  });
}
