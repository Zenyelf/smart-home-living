import { icons, ROOM_ICONS, getRoomIconSvg } from '../icons.js';
import { navigate } from '../router.js';
import { openModal, closeModal, showToast } from '../ui.js';
import { processImageUpload } from '../image-utils.js';

export const addMeta = {
  title: 'Add New Room',
  subtitle: 'Create a new space in your home and customize its appearance.',
  backTo: 'rooms',
  backLabel: 'Back to Rooms'
};

export const editMeta = {
  title: 'Edit Room',
  subtitle: 'Update room details, photo, and connected devices.',
  backTo: 'rooms',
  backLabel: 'Back to Rooms'
};

const FLOOR_OPTIONS = [
  '1st Floor',
  '2nd Floor',
  '3rd Floor',
  'Basement',
  'Attic',
  'Garage',
  'Outdoor / Garden'
];

const PICKABLE_ICONS = ROOM_ICONS.slice(0, 6);

// "This room has a camera" switch, used on both Add Room and Edit Room
function cctvFieldHtml(hasCctv) {
  return `
    <div class="access-row">
      <div>
        <div class="access-name">CCTV Camera</div>
        <div class="access-role">Turn on if this room has a camera</div>
      </div>
      <button
        type="button"
        class="toggle ${hasCctv ? 'is-on' : ''}"
        id="toggle-room-cctv"
        role="switch"
        aria-checked="${hasCctv}"
        aria-label="This room has a CCTV camera"
      ></button>
    </div>`;
}

function bindCctvField(container, draft) {
  const btn = container.querySelector('#toggle-room-cctv');
  btn.onclick = () => {
    draft.hasCctv = !draft.hasCctv;
    btn.classList.toggle('is-on', draft.hasCctv);
    btn.setAttribute('aria-checked', String(draft.hasCctv));
  };
}

export function renderAdd(container, store) {
  const state = store.getState();

  const draft = {
    name: '',
    floor: '2nd Floor',
    icon: 'study',
    photo: '',
    hasCctv: false,
    access: Object.fromEntries(
      state.accounts.map((acc) => [acc.id, acc.role === 'guardian'])
    )
  };

  container.innerHTML = `
    <div class="room-form-grid">
      <!-- LEFT CARD: ROOM INFORMATION -->
      <section class="card room-form-card">
        <h2 class="form-section-title">Room Information</h2>

        <!-- Room Name (Required) -->
        <div class="field">
          <label class="field-label" for="input-room-name">
            Room Name <span class="required-mark">*</span>
          </label>
          <input
            id="input-room-name"
            class="input"
            type="text"
            placeholder="e.g. Study Room"
            maxlength="40"
            required
          />
        </div>

        <!-- Floor / Zone (Required) -->
        <div class="field">
          <label class="field-label" for="select-room-floor">
            Floor / Zone <span class="required-mark">*</span>
          </label>
          <select id="select-room-floor" class="select">
            ${FLOOR_OPTIONS.map(
              (fl) => `<option value="${fl}" ${fl === draft.floor ? 'selected' : ''}>${fl}</option>`
            ).join('')}
          </select>
        </div>

        <!-- Room Icon (Required) -->
        <div class="field">
          <span class="field-label">Room Icon <span class="required-mark">*</span></span>
          <div class="icon-picker-grid" id="icon-picker">
            ${PICKABLE_ICONS.map(
              (item) => `
              <button
                type="button"
                class="icon-option-btn ${item.id === draft.icon ? 'is-selected' : ''}"
                data-pick-icon="${item.id}"
                title="${item.label}"
                aria-label="${item.label} icon"
              >
                ${getRoomIconSvg(item.id, 24)}
              </button>
            `
            ).join('')}
          </div>
        </div>

        ${cctvFieldHtml(draft.hasCctv)}

        <!-- Room Photo (Optional) -->
        <div class="field">
          <span class="field-label">Room Photo <span class="text-muted" style="font-weight:400;">(Optional)</span></span>
          <label class="photo-dropzone" id="photo-dropzone" for="input-room-photo">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
              <rect x="3" y="3" width="18" height="18" rx="3"/>
              <circle cx="8.5" cy="8.5" r="1.5"/>
              <polyline points="21 15 16 10 5 21"/>
            </svg>
            <div class="photo-dropzone-title" id="dropzone-label">Click to upload or drag a photo here</div>
            <div class="photo-dropzone-sub">PNG or JPG up to 1MB · Shown when CCTV is unavailable</div>
            <input id="input-room-photo" type="file" accept="image/png,image/jpeg,image/webp" hidden />
          </label>
          <div class="photo-dropzone-actions" id="photo-remove-row" style="display:none;">
            <span class="text-muted" style="font-size:12px;">Photo attached</span>
            <button type="button" class="btn btn-outline btn-sm" id="btn-remove-photo">Remove Photo</button>
          </div>
        </div>

        <!-- Actions -->
        <div class="form-actions-row">
          <button type="button" class="btn btn-primary" id="btn-create-room">Create Room</button>
          <button type="button" class="btn btn-secondary" id="btn-cancel-room">Cancel</button>
        </div>
      </section>

      <!-- RIGHT CARD: ROOM PREVIEW & ACCESS -->
      <aside class="card room-form-card">
        <h2 class="form-section-title">Room Preview &amp; Access</h2>

        <div>
          <div class="preview-sub-label">Card Preview</div>
          <div class="room-preview-box">
            <div class="room-preview-top">
              <div>
                <div class="room-preview-name" id="preview-room-name">Study Room</div>
                <div class="room-preview-count">0 devices · <span id="preview-room-floor">${draft.floor}</span></div>
              </div>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="var(--text-muted)">
                <circle cx="5" cy="12" r="2"/>
                <circle cx="12" cy="12" r="2"/>
                <circle cx="19" cy="12" r="2"/>
              </svg>
            </div>

            <div class="room-preview-canvas" id="preview-room-canvas">
              <div class="preview-icon-badge">${getRoomIconSvg(draft.icon, 30)}</div>
              <span class="preview-fallback-text" id="preview-fallback-name" style="font-weight:700;color:var(--text-secondary);">Study Room</span>
            </div>
          </div>
        </div>

        <div class="access-divider"></div>

        <div>
          <div class="preview-sub-label" style="margin-bottom:2px;">Family Access</div>
          <p class="text-muted" style="font-size:12px;margin-bottom:12px;">
            Choose who can access this room. Guardians can be toggled off for privacy and re-enabled anytime.
          </p>

          <div class="access-list">
            ${state.accounts
              .map(
                (acc) => `
              <div class="access-row">
                <div class="access-row-left">
                  <span class="access-avatar">${acc.initials}</span>
                  <div>
                    <div class="access-name">${acc.name}</div>
                    <div class="access-role">${acc.roleLabel}</div>
                  </div>
                </div>
                <button
                  type="button"
                  class="toggle ${draft.access[acc.id] ? 'is-on' : ''}"
                  data-toggle-access="${acc.id}"
                  role="switch"
                  aria-checked="${draft.access[acc.id]}"
                  aria-label="Toggle access for ${acc.name}"
                ></button>
              </div>
            `
              )
              .join('')}
          </div>
        </div>
      </aside>
    </div>
  `;

  const nameInput = container.querySelector('#input-room-name');
  const floorSelect = container.querySelector('#select-room-floor');
  const photoInput = container.querySelector('#input-room-photo');
  const dropzone = container.querySelector('#photo-dropzone');
  const dropzoneLabel = container.querySelector('#dropzone-label');
  const removeRow = container.querySelector('#photo-remove-row');
  const previewName = container.querySelector('#preview-room-name');
  const previewFloor = container.querySelector('#preview-room-floor');
  const previewCanvas = container.querySelector('#preview-room-canvas');

  const updatePreviewMedia = () => {
    const displayName = draft.name || 'Study Room';
    if (draft.photo) {
      previewCanvas.innerHTML = `<img src="${draft.photo}" alt="${displayName} preview" />`;
      removeRow.style.display = 'flex';
    } else {
      previewCanvas.innerHTML = `
        <div class="preview-icon-badge">${getRoomIconSvg(draft.icon, 30)}</div>
        <span class="preview-fallback-text" id="preview-fallback-name" style="font-weight:700;color:var(--text-secondary);">${displayName}</span>
      `;
      removeRow.style.display = 'none';
      dropzoneLabel.textContent = 'Click to upload or drag a photo here';
    }
  };

  nameInput.addEventListener('input', () => {
    draft.name = nameInput.value.trim();
    const displayName = draft.name || 'Study Room';
    previewName.textContent = displayName;
    const fallbackNameEl = container.querySelector('#preview-fallback-name');
    if (fallbackNameEl) fallbackNameEl.textContent = displayName;
  });

  floorSelect.addEventListener('change', () => {
    draft.floor = floorSelect.value;
    previewFloor.textContent = draft.floor;
  });

  container.querySelectorAll('[data-pick-icon]').forEach((btn) => {
    btn.onclick = () => {
      draft.icon = btn.dataset.pickIcon;
      container.querySelectorAll('[data-pick-icon]').forEach((b) =>
        b.classList.toggle('is-selected', b.dataset.pickIcon === draft.icon)
      );
      if (!draft.photo) updatePreviewMedia();
    };
  });

  const handleFile = async (file) => {
    if (!file) return;
    try {
      draft.photo = await processImageUpload(file);
      dropzoneLabel.textContent = file.name;
      updatePreviewMedia();
    } catch (err) {
      photoInput.value = '';
      showToast(err.message);
    }
  };

  photoInput.addEventListener('change', (e) => handleFile(e.target.files[0]));

  dropzone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropzone.classList.add('is-dragover');
  });
  dropzone.addEventListener('dragleave', () => dropzone.classList.remove('is-dragover'));
  dropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropzone.classList.remove('is-dragover');
    handleFile(e.dataTransfer.files[0]);
  });

  container.querySelector('#btn-remove-photo').onclick = () => {
    draft.photo = '';
    photoInput.value = '';
    updatePreviewMedia();
  };

  bindCctvField(container, draft);

  container.querySelectorAll('[data-toggle-access]').forEach((btn) => {
    btn.onclick = () => {
      const accId = btn.dataset.toggleAccess;
      draft.access[accId] = !draft.access[accId];
      btn.classList.toggle('is-on', draft.access[accId]);
      btn.setAttribute('aria-checked', String(draft.access[accId]));
    };
  });

  container.querySelector('#btn-create-room').onclick = () => {
    if (!draft.name) {
      nameInput.focus();
      showToast('Please enter a Room Name');
      return;
    }

    const newId = `room-${Date.now()}`;
    store.update((s) => {
      s.rooms.push({
        id: newId,
        name: draft.name,
        floor: draft.floor,
        icon: draft.icon,
        photo: draft.photo,
        hasCctv: draft.hasCctv,
        active: true,
        access: { ...draft.access }
      });
      s.selectedRoomId = newId;
    });

    showToast(`Room "${draft.name}" created!`);
    navigate('rooms');
  };

  container.querySelector('#btn-cancel-room').onclick = () => navigate('rooms');
}

function getDeviceIconSvg(category) {
  switch (category) {
    case 'Humidifier':
    case 'Air Quality':
      return `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.7l5.6 6.8a7 7 0 1 1-11.2 0L12 2.7Z"/></svg>`;
    case 'Speaker':
    case 'Audio':
      return `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="2" width="14" height="20" rx="3"/><circle cx="12" cy="14" r="3.5"/><circle cx="12" cy="7" r="1" fill="currentColor" stroke="none"/></svg>`;
    case 'Robot Vacuum':
    case 'Cleaning':
      return `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none"/></svg>`;
    case 'Pet Feeder':
    case 'Pet Care':
      return `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 19h12l-1-6H7l-1 6Z"/><path d="M8 13V6a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v7"/></svg>`;
    case 'Lighting':
      return `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v4"/><path d="M7 13a5 5 0 0 1 10 0H7Z"/><path d="M10 13a2 2 0 0 0 4 0"/></svg>`;
    case 'Air Conditioner':
    case 'Cooling':
      return `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="9" rx="2"/><line x1="7" y1="11" x2="17" y2="11"/><path d="M8 18c0 1.5 1 2 1 3M12 18c0 1.5 1 2 1 3M16 18c0 1.5 1 2 1 3"/></svg>`;
    default:
      return `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="4"/><circle cx="12" cy="12" r="3"/></svg>`;
  }
}

function openEditDeviceModal(device, store) {
  const state = store.getState();
  let draftPhoto = device.photo || '';

  openModal({
    contentHtml: `
      <div class="edit-dev-header">
        <div class="connected-device-icon" id="modal-dev-header-icon">
          ${draftPhoto ? `<img src="${draftPhoto}" alt="${device.name}" />` : getDeviceIconSvg(device.category)}
        </div>
        <div>
          <h2 class="card-title" style="font-size:18px;">Edit Device</h2>
          <p class="text-muted" style="font-size:12px;">${device.brand} · ${device.category}</p>
        </div>
      </div>

      <div style="display:flex;flex-direction:column;gap:16px;">
        <div class="field">
          <span class="field-label">Device Photo <span class="text-muted" style="font-weight:400;">(Optional)</span></span>
          <div class="edit-dev-photo-box">
            <div class="edit-dev-photo-left">
              <div class="connected-device-icon" id="modal-dev-photo-thumb">
                ${draftPhoto ? `<img src="${draftPhoto}" alt="${device.name}" />` : getDeviceIconSvg(device.category)}
              </div>
              <div style="min-width:0;">
                <div style="font-size:13px;font-weight:700;color:var(--text-primary);" id="modal-dev-photo-title">
                  ${draftPhoto ? 'Custom product photo' : 'Default product photo'}
                </div>
                <div style="font-size:11.5px;color:var(--text-muted);" id="modal-dev-photo-sub">
                  ${draftPhoto ? 'Uploaded by guardian' : 'Auto-matched from model'}
                </div>
              </div>
            </div>
            <label class="btn btn-outline btn-sm" for="input-edit-dev-photo" style="cursor:pointer;">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
              <span>Upload</span>
              <input id="input-edit-dev-photo" type="file" accept="image/png,image/jpeg,image/webp" hidden />
            </label>
          </div>
        </div>

        <div class="field">
          <label class="field-label" for="input-edit-dev-name">Device Name</label>
          <input id="input-edit-dev-name" class="input" type="text" value="${device.name}" maxlength="40" />
        </div>

        <div class="field">
          <label class="field-label" for="select-edit-dev-room">Assigned Room</label>
          <select id="select-edit-dev-room" class="select">
            ${state.rooms
              .map(
                (r) => `<option value="${r.id}" ${r.id === device.roomId ? 'selected' : ''}>${r.name}</option>`
              )
              .join('')}
          </select>
        </div>
      </div>

      <div class="edit-dev-modal-actions">
        <button type="button" class="btn btn-outline" data-close-modal>Cancel</button>
        <button type="button" class="btn btn-primary" id="btn-save-edit-device">Save Changes</button>
      </div>
    `,
    onMount(modalEl) {
      const photoInput = modalEl.querySelector('#input-edit-dev-photo');
      const thumbEl = modalEl.querySelector('#modal-dev-photo-thumb');
      const headerIconEl = modalEl.querySelector('#modal-dev-header-icon');
      const titleEl = modalEl.querySelector('#modal-dev-photo-title');
      const subEl = modalEl.querySelector('#modal-dev-photo-sub');

      photoInput.addEventListener('change', async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        try {
          draftPhoto = await processImageUpload(file, { maxWidth: 400, quality: 0.72 });
          const imgHtml = `<img src="${draftPhoto}" alt="${device.name}" />`;
          thumbEl.innerHTML = imgHtml;
          headerIconEl.innerHTML = imgHtml;
          titleEl.textContent = 'Custom product photo';
          subEl.textContent = file.name;
        } catch (err) {
          photoInput.value = '';
          showToast(err.message);
        }
      });

      modalEl.querySelector('#btn-save-edit-device').onclick = () => {
        const nextName = modalEl.querySelector('#input-edit-dev-name').value.trim();
        const nextRoomId = modalEl.querySelector('#select-edit-dev-room').value;
        if (!nextName) {
          showToast('Please enter a Device Name');
          return;
        }
        store.update((s) => {
          const target = s.devices.find((d) => d.id === device.id);
          if (target) {
            target.name = nextName;
            target.roomId = nextRoomId;
            target.photo = draftPhoto;
          }
        });
        closeModal();
        showToast(`Updated "${nextName}"`);
      };
    }
  });
}

function openRemoveDeviceModal(device, room, store) {
  openModal({
    contentHtml: `
      <div class="remove-dev-body">
        <div class="remove-dev-icon">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="3 6 5 6 21 6"/>
            <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
            <path d="M10 11v6"/><path d="M14 11v6"/>
            <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
          </svg>
        </div>

        <h2 class="card-title" style="font-size:19px;">Remove ${device.name}?</h2>
        <p class="text-muted" style="font-size:13px;line-height:1.5;">
          This will disconnect ${device.name} from ${room.name} and remove it from all family members’ access lists.
        </p>

        <div class="remove-dev-actions">
          <button type="button" class="btn btn-outline" data-close-modal>Cancel</button>
          <button type="button" class="btn btn-danger" id="btn-confirm-remove-dev">Remove Device</button>
        </div>
      </div>
    `,
    onMount(modalEl) {
      modalEl.querySelector('#btn-confirm-remove-dev').onclick = () => {
        store.update((s) => {
          s.devices = s.devices.filter((d) => d.id !== device.id);
          Object.keys(s.permissions || {}).forEach((accId) => {
            s.permissions[accId] = s.permissions[accId].filter((id) => id !== device.id);
          });
        });
        closeModal();
        showToast(`Removed "${device.name}" from ${room.name}`);
      };
    }
  });
}

function openDeleteRoomConfirmModal(room, deviceCount, store) {
  openModal({
    contentHtml: `
      <div class="remove-dev-body">
        <div class="remove-dev-icon">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="3 6 5 6 21 6"/>
            <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
            <path d="M10 11v6"/><path d="M14 11v6"/>
            <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
          </svg>
        </div>

        <h2 class="card-title" style="font-size:19px;">Delete ${room.name}?</h2>
        <p class="text-muted" style="font-size:13px;line-height:1.5;">
          Are you sure you want to delete <strong>${room.name}</strong> and its <strong>${deviceCount} connected device${deviceCount === 1 ? '' : 's'}</strong>?
        </p>

        <div class="remove-dev-actions">
          <button type="button" class="btn btn-outline" data-close-modal>Cancel</button>
          <button type="button" class="btn btn-danger" id="btn-confirm-delete-this-room">Delete Room</button>
        </div>
      </div>
    `,
    onMount(modalEl) {
      modalEl.querySelector('#btn-confirm-delete-this-room').onclick = () => {
        store.update((s) => {
          s.rooms = s.rooms.filter((r) => r.id !== room.id);
          s.devices = s.devices.filter((d) => d.roomId !== room.id);
          if (s.selectedRoomId === room.id && s.rooms.length > 0) {
            s.selectedRoomId = s.rooms[0].id;
          }
        });
        closeModal();
        showToast(`Deleted "${room.name}"`);
        navigate('rooms');
      };
    }
  });
}

export function renderEdit(container, store) {
  const state = store.getState();
  const room = state.rooms.find((r) => r.id === state.editingRoomId) || state.rooms[0];

  if (!room) {
    navigate('rooms');
    return;
  }

  const roomDevices = state.devices.filter((d) => d.roomId === room.id);

  const draft = {
    name: room.name,
    floor: room.floor || '1st Floor',
    photo: room.photo || '',
    hasCctv: Boolean(room.hasCctv)
  };

  container.innerHTML = `
    <div class="room-form-grid">
      <!-- LEFT CARD: ROOM INFORMATION -->
      <section class="card room-form-card">
        <h2 class="form-section-title">Room Information</h2>

        <div class="field">
          <label class="field-label" for="edit-room-name">Room Name</label>
          <input id="edit-room-name" class="input" type="text" value="${draft.name}" maxlength="40" />
        </div>

        <div class="field">
          <label class="field-label" for="edit-room-floor">Floor / Zone</label>
          <select id="edit-room-floor" class="select">
            ${FLOOR_OPTIONS.map(
              (fl) => `<option value="${fl}" ${fl === draft.floor ? 'selected' : ''}>${fl}</option>`
            ).join('')}
          </select>
        </div>

        ${cctvFieldHtml(draft.hasCctv)}

        <div class="field">
          <span class="field-label">Room Photo</span>
          <div class="edit-photo-preview" id="edit-photo-preview">
            ${
              draft.photo
                ? `<img src="${draft.photo}" alt="${draft.name}" />`
                : `
                  <div class="preview-icon-badge">${getRoomIconSvg(room.icon, 30)}</div>
                  <span class="preview-fallback-text" id="edit-fallback-name" style="font-weight:700;color:var(--text-secondary);">${draft.name}</span>
                `
            }
          </div>

          <label class="change-photo-btn" for="input-change-room-photo" style="margin-top:8px;">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
            <span>Change Photo</span>
            <input id="input-change-room-photo" type="file" accept="image/png,image/jpeg,image/webp" hidden />
          </label>
        </div>

        <div class="form-actions-row">
          <button type="button" class="btn btn-primary" id="btn-save-room-changes">Save Changes</button>
          <button type="button" class="btn btn-danger-outline" id="btn-delete-room-page">Delete Room</button>
        </div>
      </section>

      <!-- RIGHT CARD: CONNECTED DEVICES -->
      <aside class="card room-form-card">
        <div class="flex-between">
          <h2 class="form-section-title">Connected Devices (${roomDevices.length})</h2>
          <button type="button" class="btn btn-primary btn-sm" id="btn-add-device">
            ${icons.plus}
            <span>Add Device</span>
          </button>
        </div>

        <div class="connected-devices-list">
          ${
            roomDevices.length === 0
              ? `<div style="padding:28px;text-align:center;color:var(--text-muted);font-size:13px;">No devices connected to this room yet.</div>`
              : roomDevices
                  .map(
                    (dev) => `
                  <div class="connected-device-row" data-edit-device="${dev.id}">
                    <div class="connected-device-left">
                      <div class="connected-device-icon">
                        ${dev.photo ? `<img src="${dev.photo}" alt="${dev.name}" />` : getDeviceIconSvg(dev.category)}
                      </div>
                      <div style="min-width:0;">
                        <div class="connected-device-name">${dev.name}</div>
                        <div class="connected-device-sub">${dev.brand} · ${dev.category}</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      class="device-trash-btn"
                      data-remove-device="${dev.id}"
                      aria-label="Remove ${dev.name}"
                      title="Remove device"
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
                        <polyline points="3 6 5 6 21 6"/>
                        <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
                        <path d="M10 11v6"/><path d="M14 11v6"/>
                        <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
                      </svg>
                    </button>
                  </div>
                `
                  )
                  .join('')
          }
        </div>
      </aside>
    </div>
  `;

  const nameInput = container.querySelector('#edit-room-name');
  const floorSelect = container.querySelector('#edit-room-floor');
  const photoInput = container.querySelector('#input-change-room-photo');
  const previewEl = container.querySelector('#edit-photo-preview');

  nameInput.addEventListener('input', () => {
    draft.name = nameInput.value.trim();
    const fallbackEl = container.querySelector('#edit-fallback-name');
    if (fallbackEl) fallbackEl.textContent = draft.name || room.name;
  });

  floorSelect.addEventListener('change', () => {
    draft.floor = floorSelect.value;
  });

  bindCctvField(container, draft);

  photoInput.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      draft.photo = await processImageUpload(file);
      previewEl.innerHTML = `<img src="${draft.photo}" alt="${draft.name}" />`;
    } catch (err) {
      photoInput.value = '';
      showToast(err.message);
    }
  });

  container.querySelector('#btn-save-room-changes').onclick = () => {
    if (!draft.name) {
      nameInput.focus();
      showToast('Room Name cannot be empty');
      return;
    }
    store.update((s) => {
      const target = s.rooms.find((r) => r.id === room.id);
      if (target) {
        target.name = draft.name;
        target.floor = draft.floor;
        target.photo = draft.photo;
        target.hasCctv = draft.hasCctv;
      }
    });
    showToast(`Saved changes to "${draft.name}"`);
  };

  container.querySelector('#btn-delete-room-page').onclick = () => {
    openDeleteRoomConfirmModal(room, roomDevices.length, store);
  };

  container.querySelector('#btn-add-device').onclick = () => {
    store.update((s) => {
      s.editingRoomId = room.id;
    });
    navigate('add-device');
  };

  // Click device row -> Edit Device overlay
  container.querySelectorAll('[data-edit-device]').forEach((row) => {
    row.onclick = (e) => {
      if (e.target.closest('[data-remove-device]')) return;
      const dev = roomDevices.find((d) => d.id === row.dataset.editDevice);
      if (dev) openEditDeviceModal(dev, store);
    };
  });

  // Click trash icon -> Remove Device overlay
  container.querySelectorAll('[data-remove-device]').forEach((btn) => {
    btn.onclick = (e) => {
      e.stopPropagation();
      const dev = roomDevices.find((d) => d.id === btn.dataset.removeDevice);
      if (dev) openRemoveDeviceModal(dev, room, store);
    };
  });
}