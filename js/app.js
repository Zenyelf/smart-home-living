import './drag-scroll.js';
import { playEnter, keepChangesSmooth } from './transitions.js';
import { renderSosBanner } from './sos-banner.js';
import { icons } from './icons.js';
import { store } from './store.js';
import { getCurrentRoute, navigate } from './router.js';
import { openMemberMenu, openNotificationsPopover } from './ui.js';

import * as loginPage from './pages/login.js';
import * as welcomePage from './pages/welcome.js';
import * as deviceControlPage from './pages/device-control.js';
import * as addDevicePage from './pages/add-device.js';
import * as roomFormPage from './pages/room-form.js';
import * as dashboardPage from './pages/dashboard.js';
import * as roomsPage from './pages/rooms.js';
import * as familyAccessPage from './pages/family-access.js';
import * as energyPage from './pages/energy.js';
import * as settingsPage from './pages/settings.js';
import * as lockdownPage from './pages/lockdown.js';
import * as cctvPage from './pages/cctv.js';
import * as helpPage from './pages/help.js';
import * as memberPage from './pages/member.js';
import * as inviteMemberPage from './pages/invite-member.js';
import * as nightModePage from './pages/night-mode.js';

const ROUTES = {
  'login': loginPage,
  welcome: welcomePage,
  'device-control': deviceControlPage,
  'night-mode': nightModePage,
  'invite-member': inviteMemberPage,
  'add-device': addDevicePage,
  dashboard: dashboardPage,
  rooms: roomsPage,
  'family-access': familyAccessPage,
  energy: energyPage,
  settings: settingsPage,
  lockdown: lockdownPage,
  cctv: cctvPage,
  help: helpPage,
  member: memberPage,
  'add-room': { meta: roomFormPage.addMeta, render: roomFormPage.renderAdd },
  'edit-room': { meta: roomFormPage.editMeta, render: roomFormPage.renderEdit },
};

const appEl = document.getElementById('app');
const sidebarEl = document.getElementById('sidebar');
const topbarEl = document.getElementById('topbar');
const contentEl = document.getElementById('page-content');
const bottomNavEl = document.getElementById('bottom-nav');

let lastRoute = null;
keepChangesSmooth(contentEl);

/**
 * Capture scrollTop & scrollLeft of any scrolled container inside `root`
 * so re-renders never snap scrollbars back to the top/left.
 */
function captureScrollPositions(root) {
  const saved = {
    windowX: window.scrollX,
    windowY: window.scrollY,
    elements: []
  };

  const counts = new Map();
  root.querySelectorAll('*').forEach((el) => {
    const key = el.id ? `#${el.id}` : `${el.tagName}.${el.className}`;
    const idx = counts.get(key) || 0;
    counts.set(key, idx + 1);

    if (el.scrollTop > 0 || el.scrollLeft > 0) {
      saved.elements.push({
        key,
        idx,
        top: el.scrollTop,
        left: el.scrollLeft
      });
    }
  });

  return saved;
}

function restoreScrollPositions(root, saved) {
  if (!saved) return;

  const counts = new Map();
  const lookup = new Map();
  saved.elements.forEach((item) => {
    lookup.set(`${item.key}::${item.idx}`, item);
  });

  root.querySelectorAll('*').forEach((el) => {
    const key = el.id ? `#${el.id}` : `${el.tagName}.${el.className}`;
    const idx = counts.get(key) || 0;
    counts.set(key, idx + 1);

    const match = lookup.get(`${key}::${idx}`);
    if (match) {
      el.scrollTop = match.top;
      el.scrollLeft = match.left;
    }
  });

  window.scrollTo(saved.windowX, saved.windowY);
}

function renderSidebar(activeRoute) {
  const mainNav = [
    { id: 'dashboard', label: 'Dashboard', icon: icons.dashboard },
    { id: 'rooms', label: 'Rooms', icon: icons.rooms },
    { id: 'family-access', label: 'Family Access', icon: icons.access },
    { id: 'energy', label: 'Energy Usage', icon: icons.energy }
  ];

  const prefNav = [
    { id: 'settings', label: 'Settings', icon: icons.settings },
    { id: 'help', label: 'Help Center', icon: icons.help }
  ];

  const activeKey =
    activeRoute === 'lockdown' || activeRoute === 'night-mode' || activeRoute === 'cctv' || activeRoute === 'device-control'
      ? 'dashboard'
      : activeRoute === 'add-room' || activeRoute === 'edit-room' || activeRoute === 'add-device'
      ? 'rooms'
      : activeRoute === 'invite-member'
      ? 'family-access'
      : activeRoute === 'login'
      ? 'settings'
      : activeRoute;

  sidebarEl.innerHTML = `
    <div class="sidebar-brand">
      <div class="brand-mark">${icons.logoHome}</div>
      <div>
        <div class="brand-title">Luma</div>
        <div class="brand-subtitle">Smart Living System</div>
      </div>
    </div>

    <div class="nav-section-label">Menu</div>
    <nav class="nav-list">
      ${mainNav
        .map(
          (item) => `
        <button class="nav-item ${activeKey === item.id ? 'is-active' : ''}" data-route="${item.id}">
          ${item.icon}
          <span>${item.label}</span>
        </button>
      `
        )
        .join('')}
    </nav>

    <div class="sidebar-footer">
      <div class="nav-section-label">Preferences</div>
      <nav class="nav-list">
        ${prefNav
          .map(
            (item) => `
          <button class="nav-item ${activeKey === item.id ? 'is-active' : ''}" data-route="${item.id}">
            ${item.icon}
            <span>${item.label}</span>
          </button>
        `
          )
          .join('')}
      </nav>
    </div>
  `;
}

function renderBottomNav(activeRoute) {
  const tabs = [
    { id: 'dashboard', label: 'Home', icon: icons.home },
    { id: 'rooms', label: 'Rooms', icon: icons.dashboard },
    { id: 'family-access', label: 'Access', icon: icons.access },
    { id: 'energy', label: 'Energy', icon: icons.energy },
    { id: 'settings', label: 'Settings', icon: icons.settings }
  ];

  const activeKey =
    activeRoute === 'lockdown' || activeRoute === 'night-mode' || activeRoute === 'cctv' || activeRoute === 'device-control'
      ? 'dashboard'
      : activeRoute === 'add-room' || activeRoute === 'edit-room' || activeRoute === 'add-device'
      ? 'rooms'
      : activeRoute === 'invite-member'
      ? 'family-access'
      : activeRoute === 'login'
      ? 'settings'
      : activeRoute;

  bottomNavEl.innerHTML = tabs
    .map(
      (t) => `
    <button class="bottom-nav-item ${activeKey === t.id ? 'is-active' : ''}" data-route="${t.id}">
      <span class="bottom-nav-pill">${t.icon}</span>
      <span>${t.label}</span>
    </button>
  `
    )
    .join('');
}

function renderTopbar(pageMeta) {
  const account = store.getActiveAccount();
  const hasUnread = store.getState().notifications.some((n) => n.unread);
  const isLoggedIn = store.getState().isLoggedIn !== false;

  topbarEl.innerHTML = `
    <div class="topbar-left">
      ${
        pageMeta.backTo
          ? `<button class="topbar-back" data-route="${pageMeta.backTo}">${icons.arrowLeft} ${pageMeta.backLabel || 'Back'}</button>`
          : ''
      }
      <h1 class="topbar-title">${pageMeta.title}</h1>
      ${pageMeta.subtitle ? `<p class="topbar-subtitle">${pageMeta.subtitle}</p>` : ''}
    </div>

    <div class="topbar-actions">
      <button class="icon-circle-btn" id="btn-notifications" aria-label="Notifications">
        ${icons.bell}
        ${hasUnread ? '<span class="notif-dot"></span>' : ''}
      </button>

      <button class="account-pill-btn" id="btn-profile-nav" aria-label="${isLoggedIn && account.role === 'member' ? 'Account menu' : 'Account Settings'}">
        <span class="account-avatar">${isLoggedIn ? account.initials : '?'}</span>
        <span class="account-meta">
          <span class="account-name" style="display:block;">${isLoggedIn ? account.name : 'Not Signed In'}</span>
          <span class="account-role" style="display:block;">${isLoggedIn ? account.roleLabel : 'Log In'}</span>
        </span>
      </button>
    </div>
  `;

  topbarEl.querySelector('#btn-notifications').onclick = () => openNotificationsPopover();
  topbarEl.querySelector('#btn-profile-nav').onclick = () => {
    // Members can't open Settings, so the pill gives them a small menu instead
    if (isLoggedIn && account.role === 'member') {
      openMemberMenu();
      return;
    }
    navigate(isLoggedIn ? 'settings' : 'login');
  };
}

function renderApp() {
  const state = store.getState();
  const account = store.getActiveAccount();

  document.documentElement.dataset.theme = state.settings.appearance === 'dark' ? 'dark' : 'light';
  appEl.classList.toggle('is-member', account.role === 'member');

  // No menus until there is a signed-in user with a home
  appEl.classList.toggle('is-signed-out', !state.isLoggedIn || !state.activeHomeId);

  // Wait for Firebase before deciding, so a refresh keeps the current page
  if (!store.sessionReady) {
    contentEl.innerHTML = '<p class="text-muted" style="text-align:center;margin-top:80px;">Connecting…</p>';
    return;
  }

  renderSosBanner();

  let route = getCurrentRoute();
  if (!state.isLoggedIn) {
    route = 'login'; // signed out: every address leads here
  } else if (!state.activeHomeId) {
    route = 'welcome'; // no home yet: add one or join one
  } else if (route === 'welcome') {
    // allowed: adding or joining another home
  } else if (account.role === 'member') {
    // Members get their own dashboard, plus device control, cameras and settings
    if (!['dashboard', 'device-control', 'settings', 'cctv'].includes(route)) route = 'dashboard';
  } else if (!ROUTES[route] || route === 'member' || route === 'login') {
    route = 'dashboard';
  }

  // Keep the address bar in step with the page actually shown
  if (route !== getCurrentRoute()) {
    history.replaceState(null, '', `#/${route}`);
  }
  // Don't redraw these forms while someone is typing in them
  if ((route === 'login' || route === 'welcome') && route === lastRoute) return;

  appEl.classList.toggle('is-sidebar-compact', route === 'cctv');
  appEl.classList.toggle('is-mobile-detail', route === 'device-control');
  // The member screens have no sidebar or top bar (Settings keeps the top bar to get back)
  const isMember = state.isLoggedIn && account.role === 'member';
  document.body.classList.toggle('is-member-role', isMember && ['dashboard', 'device-control'].includes(route));

  const isSameRoute = route === lastRoute;
  const savedScroll = isSameRoute ? captureScrollPositions(contentEl) : null;

  const pageModule = ROUTES[route] || dashboardPage;
  renderSidebar(route);
  renderBottomNav(route);
  renderTopbar(isMember && ['settings', 'cctv'].includes(route) ? { ...pageModule.meta, backTo: 'dashboard' } : pageModule.meta);
  pageModule.render(contentEl, store);

  if (isSameRoute) {
    restoreScrollPositions(contentEl, savedScroll);
  } else {
    window.scrollTo(0, 0);
    playEnter(contentEl);
  }

  lastRoute = route;
}

document.addEventListener('click', (e) => {
  const navBtn = e.target.closest('[data-route]');
  if (navBtn) {
    navigate(navBtn.dataset.route);
  }
});

window.addEventListener('hashchange', renderApp);
store.subscribe(renderApp);
renderApp();