import { icons, getRoomIconSvg } from '../icons.js';
import { navigate } from '../router.js';
import { openModal, closeModal, showToast } from '../ui.js';

export const meta = {
  title: 'Rooms',
  subtitle: 'Manage your home spaces and connected devices.'
};

let roomsClockInterval = null;
let openMenuRoomId = null;

function formatClock() {
  return new Date().toTimeString().slice(0, 8);
}

function openDeleteRoomModal(room, deviceCount, store) {
  openModal({
    contentHtml: `
      <div class="delete-modal-body">
        <div class="delete-modal-icon">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="3 6 5 6 21 6"/>
            <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
            <path d="M10 11v6"/><path d="M14 11v6"/>
            <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
          </svg>
        </div>

        <h2 class="card-title" style="font-size:19px;">Delete ${room.name}?</h2>
        <p class="text-muted" style="font-size:13px;max-width:340px;">
          Are you sure you want to delete <strong>${room.name}</strong>? This will also permanently remove
          <strong>${deviceCount} connected device${deviceCount === 1 ? '' : 's'}</strong> inside it.
        </p>

        <div class="delete-modal-actions">
          <button class="btn btn-outline" data-close-modal>Cancel</button>
          <button class="btn btn-danger" id="btn-confirm-delete-room">Delete Room</button>
        </div>
      </div>
    `,
    onMount(modalEl) {
      modalEl.querySelector('#btn-confirm-delete-room').onclick = () => {
        store.update((s) => {
          s.rooms = s.rooms.filter((r) => r.id !== room.id);
          s.devices = s.devices.filter((d) => d.roomId !== room.id);
          if (s.selectedRoomId === room.id && s.rooms.length > 0) {
            s.selectedRoomId = s.rooms[0].id;
          }
        });
        closeModal();
        showToast(`Deleted "${room.name}" and ${deviceCount} device${deviceCount === 1 ? '' : 's'}`);
      };
    }
  });
}

// Only ever keep one "click outside" listener; old ones would redraw this page over other pages
let outsideClickListener = null;

export function render(container, store) {
  document.removeEventListener('click', outsideClickListener);

  if (roomsClockInterval) {
    clearInterval(roomsClockInterval);
    roomsClockInterval = null;
  }

  const state = store.getState();

  container.innerHTML = `
    <div class="rooms-page-bar">
      <div class="rooms-mobile-heading">
        <h2 class="rooms-mobile-title">Rooms</h2>
        <p class="rooms-mobile-sub">Manage your home spaces and connected devices.</p>
      </div>
      <button class="btn btn-primary btn-pill" id="btn-add-new-room">
        ${icons.plus} Add New Room
      </button>
    </div>

    <div class="rooms-grid">
      ${state.rooms
        .map((room) => {
          const count = state.devices.filter((d) => d.roomId === room.id).length;
          const isMenuOpen = openMenuRoomId === room.id;

          return `
            <article class="room-card" data-open-room="${room.id}">
              <div class="room-card-header">
                <h2 class="room-card-name">${room.name}</h2>
                <div class="room-card-right">
                  <span class="room-card-count">${count} device${count === 1 ? '' : 's'}</span>
                  <div class="room-menu-wrap">
                    <button
                      class="room-dots-btn ${isMenuOpen ? 'is-open' : ''}"
                      data-room-menu-btn="${room.id}"
                      aria-label="Room options for ${room.name}"
                      aria-expanded="${isMenuOpen}"
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                        <circle cx="5" cy="12" r="2"/>
                        <circle cx="12" cy="12" r="2"/>
                        <circle cx="19" cy="12" r="2"/>
                      </svg>
                    </button>

                    ${
                      isMenuOpen
                        ? `
                      <div class="room-dropdown" role="menu">
                        <button class="room-dropdown-item" data-edit-room="${room.id}" role="menuitem">
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4 12.5-12.5Z"/></svg>
                          <span>Edit</span>
                        </button>
                        <button class="room-dropdown-item is-danger" data-delete-room="${room.id}" role="menuitem">
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>
                          <span>Delete</span>
                        </button>
                      </div>
                    `
                        : ''
                    }
                  </div>
                </div>
              </div>

              <div class="room-card-media">
                ${
                  room.photo
                    ? `<img src="${room.photo}" alt="${room.name}" />`
                    : `
                      <div class="room-fallback-box">
                        <div class="room-fallback-icon">${getRoomIconSvg(room.icon, 28)}</div>
                        <span class="room-fallback-name">${room.name}</span>
                      </div>
                    `
                }
                ${
                  room.hasCctv
                    ? `
                  <span class="room-live-pill">
                    <span class="room-live-dot"></span>
                    <span class="rooms-clock-text">${formatClock()}</span>
                  </span>
                `
                    : ''
                }
              </div>
            </article>
          `;
        })
        .join('')}
    </div>
  `;

  // Live ticking clock on all CCTV room cards
  const clocks = container.querySelectorAll('.rooms-clock-text');
  if (clocks.length > 0) {
    roomsClockInterval = setInterval(() => {
      if (!document.body.contains(clocks[0])) {
        clearInterval(roomsClockInterval);
        roomsClockInterval = null;
        return;
      }
      const nowStr = formatClock();
      clocks.forEach((el) => (el.textContent = nowStr));
    }, 1000);
  }

  container.querySelector('#btn-add-new-room').onclick = () => {
    openMenuRoomId = null;
    navigate('add-room');
  };

  container.querySelectorAll('[data-open-room]').forEach((card) => {
    card.onclick = (e) => {
      if (e.target.closest('.room-menu-wrap')) return;
      const roomId = card.dataset.openRoom;
      openMenuRoomId = null;
      store.update((s) => {
        s.selectedRoomId = roomId;
      });
      navigate('dashboard');
    };
  });

  container.querySelectorAll('[data-room-menu-btn]').forEach((btn) => {
    btn.onclick = (e) => {
      e.stopPropagation();
      const id = btn.dataset.roomMenuBtn;
      openMenuRoomId = openMenuRoomId === id ? null : id;
      render(container, store);
    };
  });

  container.querySelectorAll('[data-edit-room]').forEach((btn) => {
    btn.onclick = (e) => {
      e.stopPropagation();
      const roomId = btn.dataset.editRoom;
      openMenuRoomId = null;
      store.update((s) => {
        s.editingRoomId = roomId;
      });
      navigate('edit-room');
    };
  });

  container.querySelectorAll('[data-delete-room]').forEach((btn) => {
    btn.onclick = (e) => {
      e.stopPropagation();
      const roomId = btn.dataset.deleteRoom;
      const room = state.rooms.find((r) => r.id === roomId);
      const count = state.devices.filter((d) => d.roomId === roomId).length;
      openMenuRoomId = null;
      render(container, store);
      if (room) openDeleteRoomModal(room, count, store);
    };
  });

  if (openMenuRoomId) {
    const closeOnOutsideClick = (e) => {
      if (e.target.closest('.room-menu-wrap')) return;
      openMenuRoomId = null;
      document.removeEventListener('click', closeOnOutsideClick);
      // Redraw only if this page is still on screen
      if (container.querySelector('.room-menu-wrap')) render(container, store);
    };
    outsideClickListener = closeOnOutsideClick;
    setTimeout(() => {
      if (outsideClickListener === closeOnOutsideClick) document.addEventListener('click', closeOnOutsideClick);
    }, 0);
  }
}