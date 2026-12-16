import { icons } from '../icons.js';
import { openModal, closeModal, showToast } from '../ui.js';

export const meta = {
  title: 'Settings',
  subtitle: 'Manage your profile, active home, and system preferences.'
};

let homeDropdownOpen = false;
let isSignedOut = false;

// Local UI-only state for non-functional preference controls
const uiPrefs = {
  language: 'English (US)',
  appearance: 'Light',
  tempUnit: 'C',
  offlineAlerts: true,
  highEnergyAlerts: true,
  weeklyReport: false,
  autoFirmware: true
};

function getInitials(name) {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || '')
      .join('') || 'U'
  );
}

function openEditProfileModal(account, store) {
  openModal({
    contentHtml: `
      <div style="display:flex;flex-direction:column;gap:16px;padding-right:12px;">
        <div>
          <h2 class="card-title" style="font-size:19px;">Edit Profile</h2>
          <p class="text-muted" style="font-size:12.5px;margin-top:3px;">
            Update your display name and email address.
          </p>
        </div>

        <div class="field">
          <label class="field-label" for="edit-prof-name">Full Name</label>
          <input id="edit-prof-name" class="input" type="text" value="${account.name}" maxlength="40" />
        </div>

        <div class="field">
          <label class="field-label" for="edit-prof-email">Email Address</label>
          <input id="edit-prof-email" class="input" type="email" value="${account.email}" />
        </div>

        <div style="display:grid;grid-template-columns:1fr 1.4fr;gap:12px;margin-top:6px;">
          <button type="button" class="btn btn-outline" data-close-modal>Cancel</button>
          <button type="button" class="btn btn-primary" id="btn-save-profile">Save Changes</button>
        </div>
      </div>
    `,
    onMount(modalEl) {
      modalEl.querySelector('#btn-save-profile').onclick = () => {
        const nextName = modalEl.querySelector('#edit-prof-name').value.trim();
        const nextEmail = modalEl.querySelector('#edit-prof-email').value.trim();
        if (!nextName || !nextEmail) {
          showToast('Please enter both name and email');
          return;
        }
        store.update((s) => {
          const target = s.accounts.find((a) => a.id === account.id);
          if (target) {
            target.name = nextName;
            target.email = nextEmail;
            target.initials = getInitials(nextName);
          }
        });
        closeModal();
        showToast('Profile updated');
      };
    }
  });
}

function openAuthModal(initialMode, store, onDone) {
  let mode = initialMode; // 'login' | 'register'

  const renderModalBody = (modalEl) => {
    const isLogin = mode === 'login';
    const body = modalEl.querySelector('#auth-modal-body');
    body.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:16px;">
        <div>
          <h2 class="card-title" style="font-size:20px;">${isLogin ? 'Log In to Home' : 'Create Account'}</h2>
          <p class="text-muted" style="font-size:12.5px;margin-top:3px;">
            ${
              isLogin
                ? 'Sign in with an existing household account.'
                : 'Register a new profile to create or join a Smart Living home.'
            }
          </p>
        </div>

        <div class="settings-seg" style="width:100%;">
          <button type="button" class="settings-seg-btn ${isLogin ? 'is-active' : ''}" data-auth-tab="login" style="flex:1;">Log In</button>
          <button type="button" class="settings-seg-btn ${!isLogin ? 'is-active' : ''}" data-auth-tab="register" style="flex:1;">Register</button>
        </div>

        ${
          !isLogin
            ? `
          <div class="field">
            <label class="field-label" for="auth-name">Full Name</label>
            <input id="auth-name" class="input" type="text" placeholder="e.g. Jayson" maxlength="40" />
          </div>
        `
            : ''
        }

        <div class="field">
          <label class="field-label" for="auth-email">Email Address</label>
          <input id="auth-email" class="input" type="email" placeholder="name@gmail.com" />
        </div>

        <div class="field">
          <label class="field-label" for="auth-pass">Password</label>
          <input id="auth-pass" class="input" type="password" placeholder="••••••••" />
        </div>

        <div style="display:grid;grid-template-columns:1fr 1.4fr;gap:12px;margin-top:4px;">
          <button type="button" class="btn btn-outline" data-close-modal>Cancel</button>
          <button type="button" class="btn btn-primary" id="btn-auth-submit">
            ${isLogin ? 'Log In' : 'Register'}
          </button>
        </div>
      </div>
    `;

    body.querySelectorAll('[data-auth-tab]').forEach((btn) => {
      btn.onclick = () => {
        mode = btn.dataset.authTab;
        renderModalBody(modalEl);
      };
    });

    body.querySelector('#btn-auth-submit').onclick = () => {
      const email = body.querySelector('#auth-email').value.trim();
      const pass = body.querySelector('#auth-pass').value.trim();
      if (!email || !pass) {
        showToast('Please enter email and password');
        return;
      }

      if (isLogin) {
        const state = store.getState();
        const found = state.accounts.find((a) => a.email.toLowerCase() === email.toLowerCase());
        isSignedOut = false;
        if (found) {
          store.switchAccount(found.id);
          showToast(`Welcome back, ${found.name}!`);
        } else {
          showToast('Signed in to Guardian account');
        }
        closeModal();
        onDone();
      } else {
        const name = body.querySelector('#auth-name').value.trim();
        if (!name) {
          showToast('Please enter your name');
          return;
        }
        const newAcc = {
          id: `acc-${Date.now()}`,
          name,
          email,
          role: 'guardian',
          roleLabel: 'Guardian · Admin',
          initials: getInitials(name)
        };
        isSignedOut = false;
        store.update((s) => {
          s.accounts.push(newAcc);
          s.activeAccountId = newAcc.id;
        });
        closeModal();
        showToast(`Account created for ${name}`);
        onDone();
      }
    };
  };

  openModal({
    contentHtml: `<div id="auth-modal-body" style="padding-right:10px;"></div>`,
    onMount(modalEl) {
      renderModalBody(modalEl);
    }
  });
}

function openAddHomeModal(store) {
  openModal({
    contentHtml: `
      <div style="display:flex;flex-direction:column;gap:16px;padding-right:12px;">
        <div>
          <h2 class="card-title" style="font-size:19px;">Add New Home</h2>
          <p class="text-muted" style="font-size:12.5px;margin-top:3px;">
            Register another property to switch between homes anytime.
          </p>
        </div>

        <div class="field">
          <label class="field-label" for="add-home-name">Home Name</label>
          <input id="add-home-name" class="input" type="text" placeholder="e.g. Apartment Senayan" maxlength="40" />
        </div>

        <div class="field">
          <label class="field-label" for="add-home-address">Location / City</label>
          <input id="add-home-address" class="input" type="text" placeholder="e.g. Jakarta Pusat" maxlength="50" />
        </div>

        <div style="display:grid;grid-template-columns:1fr 1.4fr;gap:12px;margin-top:6px;">
          <button type="button" class="btn btn-outline" data-close-modal>Cancel</button>
          <button type="button" class="btn btn-primary" id="btn-confirm-add-home">Create Home</button>
        </div>
      </div>
    `,
    onMount(modalEl) {
      modalEl.querySelector('#btn-confirm-add-home').onclick = () => {
        const name = modalEl.querySelector('#add-home-name').value.trim();
        const address = modalEl.querySelector('#add-home-address').value.trim() || 'Indonesia';
        if (!name) {
          showToast('Please enter a Home Name');
          return;
        }
        const newHomeId = `home-${Date.now()}`;
        store.update((s) => {
          s.homes = s.homes || [];
          s.homes.push({ id: newHomeId, name, address });
          s.activeHomeId = newHomeId;
        });
        closeModal();
        showToast(`Switched to "${name}"`);
      };
    }
  });
}

export function render(container, store) {
  const state = store.getState();
  const account = store.getActiveAccount();
  const homes = state.homes || [{ id: 'home-utama', name: 'Rumah Utama', address: 'Jakarta Selatan' }];
  const activeHome = homes.find((h) => h.id === state.activeHomeId) || homes[0];

  const roomCount = state.rooms.length;
  const deviceCount = state.devices.length;

  const chevronRight = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>`;

  container.innerHTML = `
    <div class="settings-grid">
      <!-- 1. PROFILE (FUNCTIONAL + LOGIN / REGISTER FOR GUEST) -->
      <section class="card settings-card">
        <h2 class="settings-card-title">Profile</h2>

        ${
          isSignedOut
            ? `
          <div class="profile-row">
            <div class="profile-avatar-lg">?</div>
            <div>
              <div class="profile-name">Not Signed In</div>
              <div class="profile-meta">Log in or register to manage your smart home</div>
            </div>
          </div>

          <div class="profile-actions">
            <button type="button" class="btn btn-primary btn-sm" id="btn-open-login">Log In</button>
            <button type="button" class="btn btn-outline btn-sm" id="btn-open-register">Register</button>
          </div>
        `
            : `
          <div class="profile-row">
            <div class="profile-avatar-lg">${account.initials}</div>
            <div>
              <div class="profile-name">${account.name}</div>
              <div class="profile-meta">${account.email} · ${account.role === 'guardian' ? 'Admin' : 'Member'}</div>
            </div>
          </div>

          <div class="profile-actions">
            <button type="button" class="btn btn-outline btn-sm" id="btn-edit-profile">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4 12.5-12.5Z"/></svg>
              <span>Edit Profile</span>
            </button>
          </div>
        `
        }
      </section>

      <!-- 2. ACTIVE HOME (FUNCTIONAL MULTI-HOME SWITCHER) -->
      <section class="card settings-card">
        <h2 class="settings-card-title">Active Home</h2>
        <p class="settings-card-sub">Switch between registered homes</p>

        <div class="home-switcher-row">
          <div class="home-dropdown-wrap">
            <button
              type="button"
              class="home-select-trigger ${homeDropdownOpen ? 'is-open' : ''}"
              id="btn-home-dropdown"
              aria-expanded="${homeDropdownOpen}"
            >
              <span class="home-trigger-left">
                <span class="home-trigger-icon">${icons.home}</span>
                <span style="min-width:0;">
                  <span class="home-trigger-name" style="display:block;">${activeHome.name}</span>
                  <span class="home-trigger-sub" style="display:block;">
                    ${activeHome.id === 'home-utama' ? `${roomCount} Rooms · ${deviceCount} Devices` : activeHome.address || 'Registered Home'}
                  </span>
                </span>
              </span>
              ${icons.chevronDown}
            </button>

            ${
              homeDropdownOpen
                ? `
              <div class="home-dropdown-menu" role="listbox">
                ${homes
                  .map(
                    (h) => `
                  <button
                    type="button"
                    class="home-dropdown-item ${h.id === activeHome.id ? 'is-selected' : ''}"
                    data-pick-home="${h.id}"
                    role="option"
                    aria-selected="${h.id === activeHome.id}"
                  >
                    <span class="home-trigger-left">
                      <span class="home-trigger-icon">${icons.home}</span>
                      <span>
                        <span class="home-trigger-name" style="display:block;">${h.name}</span>
                        <span class="home-trigger-sub" style="display:block;">${h.address || 'Smart Home'}</span>
                      </span>
                    </span>
                    ${h.id === activeHome.id ? `<span style="color:var(--accent-primary);">${icons.check}</span>` : ''}
                  </button>
                `
                  )
                  .join('')}
              </div>
            `
                : ''
            }
          </div>

          <button type="button" class="btn btn-primary" id="btn-add-home">
            ${icons.plus}
            <span>Add Home</span>
          </button>
        </div>
      </section>

      <!-- 3. APP PREFERENCES (UI-ONLY) -->
      <section class="card settings-card">
        <h2 class="settings-card-title">App Preferences</h2>

        <div class="settings-list">
          <div class="settings-row">
            <span class="settings-row-label">Language</span>
            <select class="settings-inline-select" id="pref-language" aria-label="Language">
              ${['English (US)', 'Bahasa Indonesia', '日本語']
                .map((lang) => `<option value="${lang}" ${uiPrefs.language === lang ? 'selected' : ''}>${lang}</option>`)
                .join('')}
            </select>
          </div>

          <div class="settings-row">
            <span class="settings-row-label">Appearance</span>
            <div class="settings-seg">
              <button type="button" class="settings-seg-btn ${uiPrefs.appearance === 'Light' ? 'is-active' : ''}" data-ui-appearance="Light">Light</button>
              <button type="button" class="settings-seg-btn ${uiPrefs.appearance === 'Dark' ? 'is-active' : ''}" data-ui-appearance="Dark">Dark</button>
            </div>
          </div>

          <div class="settings-row">
            <span class="settings-row-label">Temperature Unit</span>
            <div class="settings-seg">
              <button type="button" class="settings-seg-btn ${uiPrefs.tempUnit === 'C' ? 'is-active' : ''}" data-ui-temp="C">°C</button>
              <button type="button" class="settings-seg-btn ${uiPrefs.tempUnit === 'F' ? 'is-active' : ''}" data-ui-temp="F">°F</button>
            </div>
          </div>
        </div>
      </section>

      <!-- 4. NOTIFICATIONS (UI-ONLY) -->
      <section class="card settings-card">
        <h2 class="settings-card-title">Notifications</h2>

        <div class="settings-list">
          <div class="settings-row">
            <span class="settings-row-label">Device Offline Alerts</span>
            <button type="button" class="toggle ${uiPrefs.offlineAlerts ? 'is-on' : ''}" data-ui-toggle="offlineAlerts" role="switch" aria-checked="${uiPrefs.offlineAlerts}"></button>
          </div>

          <div class="settings-row">
            <span class="settings-row-label">High Energy Usage Alerts</span>
            <button type="button" class="toggle ${uiPrefs.highEnergyAlerts ? 'is-on' : ''}" data-ui-toggle="highEnergyAlerts" role="switch" aria-checked="${uiPrefs.highEnergyAlerts}"></button>
          </div>

          <div class="settings-row">
            <span class="settings-row-label">Weekly Energy Report</span>
            <button type="button" class="toggle ${uiPrefs.weeklyReport ? 'is-on' : ''}" data-ui-toggle="weeklyReport" role="switch" aria-checked="${uiPrefs.weeklyReport}"></button>
          </div>
        </div>
      </section>

      <!-- 5. SECURITY & SYSTEM (UI-ONLY) -->
      <section class="card settings-card">
        <h2 class="settings-card-title">Security &amp; System</h2>

        <div class="settings-list">
          <div class="settings-row">
            <span class="settings-row-label">Auto-Update Firmware</span>
            <button type="button" class="toggle ${uiPrefs.autoFirmware ? 'is-on' : ''}" data-ui-toggle="autoFirmware" role="switch" aria-checked="${uiPrefs.autoFirmware}"></button>
          </div>

          <button type="button" class="settings-row is-clickable" data-ui-info="Change Password">
            <span class="settings-row-label">Change Password</span>
            <span class="settings-row-right">${chevronRight}</span>
          </button>

          <button type="button" class="settings-row is-clickable" data-ui-info="Two-Factor Authentication">
            <span class="settings-row-label">Two-Factor Authentication</span>
            <span class="settings-row-right">
              <span class="settings-enabled-pill">Enabled</span>
              ${chevronRight}
            </span>
          </button>
        </div>
      </section>

      <!-- 6. ABOUT & ACCOUNT -->
      <section class="card settings-card">
        <h2 class="settings-card-title">About &amp; Account</h2>

        <div class="settings-list">
          <div class="settings-row">
            <span class="settings-row-label">App Version</span>
            <span class="settings-row-right">1.2.8</span>
          </div>

          <button type="button" class="settings-row is-clickable" data-ui-info="Terms & Privacy">
            <span class="settings-row-label">Terms &amp; Privacy</span>
            <span class="settings-row-right">${chevronRight}</span>
          </button>

          <button type="button" class="settings-row is-clickable" data-ui-info="Send Feedback">
            <span class="settings-row-label">Send Feedback</span>
            <span class="settings-row-right">${chevronRight}</span>
          </button>
        </div>

        <div class="about-footer-actions">
          <button type="button" class="btn btn-outline btn-sm" id="btn-logout">
            ${isSignedOut ? 'Log In' : 'Log Out'}
          </button>
          <button type="button" class="btn btn-danger-outline btn-sm" id="btn-delete-account">
            Delete Account
          </button>
        </div>
      </section>
    </div>
  `;

  // --- FUNCTIONAL: PROFILE & AUTH ---
  const editProfBtn = container.querySelector('#btn-edit-profile');
  if (editProfBtn) {
    editProfBtn.onclick = () => openEditProfileModal(account, store);
  }

  const loginBtn = container.querySelector('#btn-open-login');
  if (loginBtn) {
    loginBtn.onclick = () => openAuthModal('login', store, () => render(container, store));
  }

  const registerBtn = container.querySelector('#btn-open-register');
  if (registerBtn) {
    registerBtn.onclick = () => openAuthModal('register', store, () => render(container, store));
  }

  container.querySelector('#btn-logout').onclick = () => {
    if (isSignedOut) {
      openAuthModal('login', store, () => render(container, store));
    } else {
      isSignedOut = true;
      showToast('Logged out — you can Log In or Register in Profile');
      render(container, store);
    }
  };

  container.querySelector('#btn-delete-account').onclick = () => {
    showToast('Account deletion is disabled in demo mode');
  };

  // --- FUNCTIONAL: ACTIVE HOME ---
  container.querySelector('#btn-home-dropdown').onclick = (e) => {
    e.stopPropagation();
    homeDropdownOpen = !homeDropdownOpen;
    render(container, store);
  };

  container.querySelectorAll('[data-pick-home]').forEach((btn) => {
    btn.onclick = (e) => {
      e.stopPropagation();
      const homeId = btn.dataset.pickHome;
      const chosen = homes.find((h) => h.id === homeId);
      homeDropdownOpen = false;
      store.update((s) => {
        s.activeHomeId = homeId;
      });
      if (chosen) showToast(`Switched active home to "${chosen.name}"`);
    };
  });

  if (homeDropdownOpen) {
    const closeHomeDropdown = (e) => {
      if (!e.target.closest('.home-dropdown-wrap')) {
        homeDropdownOpen = false;
        document.removeEventListener('click', closeHomeDropdown);
        render(container, store);
      }
    };
    setTimeout(() => document.addEventListener('click', closeHomeDropdown), 0);
  }

  container.querySelector('#btn-add-home').onclick = () => {
    homeDropdownOpen = false;
    openAddHomeModal(store);
  };

  // --- UI-ONLY: PREFERENCES, NOTIFICATIONS, SECURITY ---
  container.querySelector('#pref-language').onchange = (e) => {
    uiPrefs.language = e.target.value;
  };

  container.querySelectorAll('[data-ui-appearance]').forEach((btn) => {
    btn.onclick = () => {
      uiPrefs.appearance = btn.dataset.uiAppearance;
      render(container, store);
    };
  });

  container.querySelectorAll('[data-ui-temp]').forEach((btn) => {
    btn.onclick = () => {
      uiPrefs.tempUnit = btn.dataset.uiTemp;
      render(container, store);
    };
  });

  container.querySelectorAll('[data-ui-toggle]').forEach((btn) => {
    btn.onclick = () => {
      const key = btn.dataset.uiToggle;
      uiPrefs[key] = !uiPrefs[key];
      render(container, store);
    };
  });

  container.querySelectorAll('[data-ui-info]').forEach((btn) => {
    btn.onclick = () => {
      showToast(`${btn.dataset.uiInfo} — preview only`);
    };
  });
}