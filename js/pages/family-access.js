import { icons, getRoomIconSvg } from '../icons.js';
import { openModal, closeModal, showToast } from '../ui.js';
import { navigate } from '../router.js';

export const meta = {
  title: 'Family Access Settings',
  subtitle: 'Control which devices each household member can access.'
};

let selectedMemberId = null;
let dropdownOpen = false;
let draftAllowedSet = null;
let hasUnsavedChanges = false;

function getDeviceRowIcon(category) {
  switch (category) {
    case 'Lighting':
      return `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6"/><path d="M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2Z"/></svg>`;
    case 'Air Conditioner':
      return `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="9" rx="2"/><line x1="7" y1="11" x2="17" y2="11"/><path d="M8 18v2M12 18v2M16 18v2"/></svg>`;
    case 'Humidifier':
      return `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.7l5.6 6.8a7 7 0 1 1-11.2 0L12 2.7Z"/></svg>`;
    case 'Speaker':
      return `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="2" width="14" height="20" rx="3"/><circle cx="12" cy="14" r="3.5"/><circle cx="12" cy="7" r="1" fill="currentColor" stroke="none"/></svg>`;
    case 'Robot Vacuum':
      return `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3.5"/></svg>`;
    case 'Pet Feeder':
      return `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 19h12l-1-6H7l-1 6Z"/><path d="M8 13V6a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v7"/></svg>`;
    default:
      return `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="3"/><line x1="4" y1="10" x2="20" y2="10"/></svg>`;
  }
}

function loadDraftForMember(state, memberId) {
  const savedList = state.permissions?.[memberId];
  if (Array.isArray(savedList)) {
    draftAllowedSet = new Set(savedList);
  } else {
    // Default for guardians or newly added members: all devices enabled
    const acc = state.accounts.find((a) => a.id === memberId);
    draftAllowedSet =
      acc && acc.role === 'guardian'
        ? new Set(state.devices.map((d) => d.id))
        : new Set();
  }
  hasUnsavedChanges = false;
}

function openInviteMemberModal(store) {
  openModal({
    contentHtml: `
      <div style="display:flex;flex-direction:column;gap:16px;padding-right:12px;">
        <div>
          <h2 class="card-title" style="font-size:19px;">Invite Family Member</h2>
          <p class="text-muted" style="font-size:12.5px;margin-top:3px;">
            Send an invitation to join your Smart Living household.
          </p>
        </div>

        <div class="field">
          <label class="field-label" for="invite-name">Name</label>
          <input id="invite-name" class="input" type="text" placeholder="e.g. Auntie Maya" maxlength="40" />
        </div>

        <div class="field">
          <label class="field-label" for="invite-email">Email Address</label>
          <input id="invite-email" class="input" type="email" placeholder="maya@gmail.com" />
        </div>

        <div class="field">
          <label class="field-label" for="invite-role">Role</label>
          <select id="invite-role" class="select">
            <option value="Family Member">Family Member</option>
            <option value="Guardian">Guardian</option>
          </select>
        </div>

        <div style="display:grid;grid-template-columns:1fr 1.4fr;gap:12px;margin-top:6px;">
          <button type="button" class="btn btn-outline" data-close-modal>Cancel</button>
          <button type="button" class="btn btn-primary" id="btn-send-invite">Send Invite</button>
        </div>
      </div>
    `,
    onMount(modalEl) {
      modalEl.querySelector('#btn-send-invite').onclick = () => {
        const name = modalEl.querySelector('#invite-name').value.trim();
        const email = modalEl.querySelector('#invite-email').value.trim();
        const role = modalEl.querySelector('#invite-role').value;
        if (!name || !email) {
          showToast('Please enter both name and email');
          return;
        }
        store.update((s) => {
          s.pendingInvites = s.pendingInvites || [];
          s.pendingInvites.push({
            id: `inv-${Date.now()}`,
            name,
            email,
            role,
            status: 'Pending'
          });
        });
        closeModal();
        showToast(`Invitation sent to ${name}`);
      };
    }
  });
}

export function render(container, store) {
  const state = store.getState();

  // Default to the first Family Member (e.g. Grandma (Oma)) if none selected yet
  const memberAccounts = state.accounts.filter((a) => a.role === 'member');
  if (!selectedMemberId || !state.accounts.some((a) => a.id === selectedMemberId)) {
    selectedMemberId = (memberAccounts[0] || state.accounts[0]).id;
    loadDraftForMember(state, selectedMemberId);
  }
  if (!draftAllowedSet) {
    loadDraftForMember(state, selectedMemberId);
  }

  const activeMember =
    state.accounts.find((a) => a.id === selectedMemberId) || state.accounts[0];

  container.innerHTML = `
    <div class="access-page-bar">
      <button type="button" class="btn btn-primary btn-pill" id="btn-invite-member">
        ${icons.plus}
        <span>Invite Member</span>
      </button>
    </div>

    <!-- TOP MEMBER SELECTOR & SAVE BAR -->
    <section class="card member-selector-card">
      <div class="member-dropdown-wrap">
        <button
          type="button"
          class="member-select-trigger ${dropdownOpen ? 'is-open' : ''}"
          id="btn-member-dropdown"
          aria-expanded="${dropdownOpen}"
        >
          <span class="member-trigger-left">
            <span class="member-avatar-circle">${activeMember.initials}</span>
            <span>
              <span class="member-trigger-name" style="display:block;">${activeMember.name}</span>
              <span class="member-trigger-role" style="display:block;">${activeMember.roleLabel}</span>
            </span>
          </span>
          ${icons.chevronDown}
        </button>

        ${
          dropdownOpen
            ? `
          <div class="member-dropdown-menu" role="listbox">
            ${state.accounts
              .map(
                (acc) => `
              <button
                type="button"
                class="member-dropdown-item ${acc.id === activeMember.id ? 'is-selected' : ''}"
                data-pick-member="${acc.id}"
                role="option"
                aria-selected="${acc.id === activeMember.id}"
              >
                <span class="member-trigger-left">
                  <span class="member-avatar-circle">${acc.initials}</span>
                  <span>
                    <span class="member-trigger-name" style="display:block;">${acc.name}</span>
                    <span class="member-trigger-role" style="display:block;">${acc.roleLabel}</span>
                  </span>
                </span>
                ${acc.id === activeMember.id ? `<span style="color:var(--accent-primary);">${icons.check}</span>` : ''}
              </button>
            `
              )
              .join('')}
          </div>
        `
            : ''
        }
      </div>

      <div class="member-save-group">
        ${hasUnsavedChanges ? `<span class="unsaved-badge">Unsaved changes</span>` : ''}
        <button type="button" class="btn btn-primary" id="btn-save-access">Save Changes</button>
      </div>
    </section>

    <!-- 2-COLUMN ROOM & DEVICE PERMISSIONS GRID -->
    <div class="access-rooms-grid">
      ${state.rooms
        .map((room) => {
          const roomDevices = state.devices.filter((d) => d.roomId === room.id);
          const enabledCount = roomDevices.filter((d) => draftAllowedSet.has(d.id)).length;
          const roomEnabled = roomDevices.length > 0 && enabledCount > 0;

          return `
            <section class="access-room-card ${roomEnabled ? '' : 'is-blocked'}">
              <div class="access-room-header">
                <div class="access-room-title-wrap">
                  <span class="access-room-icon">${getRoomIconSvg(room.icon, 18)}</span>
                  <h2 class="access-room-name">${room.name}</h2>
                </div>
                <button
                  type="button"
                  class="toggle ${roomEnabled ? 'is-on' : ''}"
                  data-toggle-room-access="${room.id}"
                  role="switch"
                  aria-checked="${roomEnabled}"
                  aria-label="Toggle all devices in ${room.name}"
                  ${roomDevices.length === 0 ? 'disabled' : ''}
                ></button>
              </div>

              <div class="access-device-list">
                ${
                  roomDevices.length === 0
                    ? `<div class="access-empty-room">No devices in this room</div>`
                    : roomDevices
                        .map((dev) => {
                          const isAllowed = draftAllowedSet.has(dev.id);
                          return `
                            <div class="access-device-row ${isAllowed ? '' : 'is-disabled'}">
                              <div class="access-device-left">
                                <span class="access-device-icon">${getDeviceRowIcon(dev.category)}</span>
                                <span class="access-device-name">${dev.name}</span>
                              </div>
                              <button
                                type="button"
                                class="toggle ${isAllowed ? 'is-on' : ''}"
                                data-toggle-dev-access="${dev.id}"
                                role="switch"
                                aria-checked="${isAllowed}"
                                aria-label="Toggle access for ${dev.name}"
                              ></button>
                            </div>
                          `;
                        })
                        .join('')
                }
              </div>
            </section>
          `;
        })
        .join('')}
    </div>
  `;

  // + Invite Member modal
  container.querySelector('#btn-invite-member').onclick = () => navigate('invite-member');

  // Member dropdown toggle
  container.querySelector('#btn-member-dropdown').onclick = (e) => {
    e.stopPropagation();
    dropdownOpen = !dropdownOpen;
    render(container, store);
  };

  // Pick a different member
  container.querySelectorAll('[data-pick-member]').forEach((btn) => {
    btn.onclick = (e) => {
      e.stopPropagation();
      selectedMemberId = btn.dataset.pickMember;
      dropdownOpen = false;
      loadDraftForMember(state, selectedMemberId);
      render(container, store);
    };
  });

  // Close dropdown on outside click
  if (dropdownOpen) {
    const closeDropdown = (e) => {
      if (!e.target.closest('.member-dropdown-wrap')) {
        dropdownOpen = false;
        document.removeEventListener('click', closeDropdown);
        render(container, store);
      }
    };
    setTimeout(() => document.addEventListener('click', closeDropdown), 0);
  }

  // Toggle entire room on/off
  container.querySelectorAll('[data-toggle-room-access]').forEach((btn) => {
    btn.onclick = () => {
      const roomId = btn.dataset.toggleRoomAccess;
      const roomDevices = state.devices.filter((d) => d.roomId === roomId);
      const anyEnabled = roomDevices.some((d) => draftAllowedSet.has(d.id));

      if (anyEnabled) {
        roomDevices.forEach((d) => draftAllowedSet.delete(d.id));
      } else {
        roomDevices.forEach((d) => draftAllowedSet.add(d.id));
      }

      hasUnsavedChanges = true;
      render(container, store);
    };
  });

  // Toggle individual device on/off
  container.querySelectorAll('[data-toggle-dev-access]').forEach((btn) => {
    btn.onclick = () => {
      const devId = btn.dataset.toggleDevAccess;
      if (draftAllowedSet.has(devId)) {
        draftAllowedSet.delete(devId);
      } else {
        draftAllowedSet.add(devId);
      }
      hasUnsavedChanges = true;
      render(container, store);
    };
  });

  // Save Changes to store
  container.querySelector('#btn-save-access').onclick = () => {
    const nextList = Array.from(draftAllowedSet);
    hasUnsavedChanges = false;
    store.update((s) => {
      s.permissions = s.permissions || {};
      s.permissions[activeMember.id] = nextList;
    });
    showToast(`Saved access settings for ${activeMember.name}`);
  };
}