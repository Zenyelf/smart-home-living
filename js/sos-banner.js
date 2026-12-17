import { store } from './store.js';

// Red bar shown to everyone in the home while an SOS alert is active
const banner = document.createElement('div');
banner.className = 'sos-banner';
banner.setAttribute('role', 'alert');
banner.hidden = true;
banner.innerHTML = `
  <span class="sos-banner-icon" aria-hidden="true">🚨</span>
  <span class="sos-banner-text">
    <strong class="sos-banner-title"></strong>
    <span class="sos-banner-desc"></span>
  </span>
  <button type="button" class="sos-banner-btn"></button>
`;
document.body.prepend(banner);

let shownId = null;

export function renderSosBanner() {
  const state = store.getState();
  const alert = state.isLoggedIn && (state.notifications || []).find((n) => n.active);
  banner.hidden = !alert;
  if (!alert) {
    shownId = null;
    return;
  }

  const isMine = alert.fromId === state.activeAccountId;
  const isGuardian = store.getActiveAccount().role !== 'member';
  banner.querySelector('.sos-banner-title').textContent = isMine
    ? 'Your emergency SOS is active'
    : `EMERGENCY: ${alert.fromName} needs help!`;
  banner.querySelector('.sos-banner-desc').textContent = alert.desc;

  const button = banner.querySelector('.sos-banner-btn');
  button.hidden = !isMine && !isGuardian;
  button.textContent = isMine ? 'Cancel Alert' : 'Mark as Safe';
  button.onclick = () => {
    store.update((s) => {
      s.notifications.forEach((n) => {
        if (n.id === alert.id) Object.assign(n, { active: false, unread: false });
      });
    });
  };

  if (shownId !== alert.id) {
    shownId = alert.id;
    if (navigator.vibrate) navigator.vibrate([300, 100, 300, 100, 300]);
  }
}
