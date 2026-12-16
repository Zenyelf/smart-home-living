import { icons } from './icons.js';
import { store } from './store.js';

const modalRoot = document.getElementById('modal-root');
const popoverRoot = document.getElementById('popover-root');
const toastRoot = document.getElementById('toast-root');

export function showToast(message) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = message;
  toastRoot.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transition = 'opacity 180ms ease';
    setTimeout(() => el.remove(), 200);
  }, 2400);
}

export function openModal({ contentHtml, variant = 'center', onMount } = {}) {
  modalRoot.className = `overlay-root is-open ${variant === 'sheet' ? 'is-sheet' : ''}`;
  modalRoot.setAttribute('aria-hidden', 'false');
  modalRoot.innerHTML = `
    <div class="modal-card" role="dialog" aria-modal="true">
      ${variant === 'sheet' ? '<div class="sheet-handle"></div>' : ''}
      <button class="modal-close-btn" data-close-modal aria-label="Close">${icons.close}</button>
      ${contentHtml}
    </div>
  `;

  modalRoot.onclick = (e) => {
    if (e.target === modalRoot || e.target.closest('[data-close-modal]')) {
      closeModal();
    }
  };

  if (typeof onMount === 'function') {
    onMount(modalRoot.querySelector('.modal-card'));
  }
}

export function closeModal() {
  modalRoot.className = 'overlay-root';
  modalRoot.setAttribute('aria-hidden', 'true');
  modalRoot.innerHTML = '';
}

export function closePopover() {
  popoverRoot.innerHTML = '';
}

export function openAccountSwitcher(onSwitch) {
  const { accounts, activeAccountId } = store.getState();

  popoverRoot.innerHTML = `
    <div class="popover-backdrop" data-close-popover></div>
    <div class="popover-panel" role="menu">
      <div class="popover-header">
        <div class="popover-title">Switch Account</div>
        <div class="text-muted" style="font-size:11.5px;">Preview Guardian or Member roles live</div>
      </div>
      <div style="display:flex;flex-direction:column;gap:4px;">
        ${accounts
          .map(
            (acc) => `
          <button class="account-option ${acc.id === activeAccountId ? 'is-active' : ''}" data-account-id="${acc.id}">
            <span class="account-avatar">${acc.initials}</span>
            <span style="flex:1;min-width:0;">
              <span style="display:block;font-weight:600;font-size:13px;">${acc.name}</span>
              <span style="display:block;font-size:11px;color:var(--text-muted);">${acc.roleLabel}</span>
            </span>
            ${acc.id === activeAccountId ? `<span style="color:var(--accent-primary);">${icons.check}</span>` : ''}
          </button>
        `
          )
          .join('')}
      </div>
    </div>
  `;

  popoverRoot.onclick = (e) => {
    if (e.target.closest('[data-close-popover]')) {
      closePopover();
      return;
    }
    const btn = e.target.closest('[data-account-id]');
    if (btn) {
      const id = btn.dataset.accountId;
      store.switchAccount(id);
      closePopover();
      const acc = store.getActiveAccount();
      showToast(`Switched to ${acc.name} (${acc.role === 'guardian' ? 'Guardian' : 'Member'})`);
      if (typeof onSwitch === 'function') onSwitch(acc);
    }
  };
}

export function openNotificationsPopover() {
  const { notifications } = store.getState();

  popoverRoot.innerHTML = `
    <div class="popover-backdrop" data-close-popover></div>
    <div class="popover-panel" role="dialog" style="width:320px;">
      <div class="popover-header flex-between">
        <div class="popover-title">Notifications</div>
        <button class="btn-sm" style="color:var(--accent-primary);font-weight:600;" data-mark-read>Mark all read</button>
      </div>
      <div class="scrollable-y" style="max-height:260px;display:flex;flex-direction:column;gap:8px;">
        ${notifications
          .map(
            (n) => `
          <div style="padding:10px;border-radius:10px;background:${n.unread ? 'var(--bg-sage-soft)' : 'var(--bg-canvas)'};">
            <div class="flex-between">
              <strong style="font-size:12.5px;">${n.title}</strong>
              <span style="font-size:11px;color:var(--text-muted);">${n.time}</span>
            </div>
            <p style="font-size:12px;color:var(--text-muted);margin-top:3px;">${n.body}</p>
          </div>
        `
          )
          .join('')}
      </div>
    </div>
  `;

  popoverRoot.onclick = (e) => {
    if (e.target.closest('[data-close-popover]')) {
      closePopover();
      return;
    }
    if (e.target.closest('[data-mark-read]')) {
      store.markNotificationsRead();
      closePopover();
      showToast('All notifications marked as read');
    }
  };
}
