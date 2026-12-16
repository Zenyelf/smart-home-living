import { icons } from '../icons.js';
import { navigate } from '../router.js';
import { openModal, closeModal, showToast } from '../ui.js';    

export const meta = {
  title: 'Invite Member',
  subtitle: 'Add a new family member or co-guardian to your home.',
  backTo: 'family-access',
  backLabel: 'Back to Family Access'
};

// Holds the most recently generated invite so the QR stays visible after re-render
let activeInvite = null;

function generateInviteCode() {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `HOME - ${num}`;
}

function getInitials(name) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('') || 'FM';
}

/**
 * Generates a deterministic, crisp SVG QR pattern from any invite code string.
 */
function renderQrSvg(seedStr) {
  let hash = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    hash ^= seedStr.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  const size = 21;
  const cells = [];

  const isFinder = (r, c) =>
    (r < 7 && c < 7) || (r < 7 && c >= size - 7) || (r >= size - 7 && c < 7);

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (isFinder(r, c)) continue;
      hash = (hash * 1664525 + 1013904223) >>> 0;
      if ((hash >>> 24) % 2 === 0) {
        cells.push(`<rect x="${c}" y="${r}" width="1" height="1" fill="#1E201E"/>`);
      }
    }
  }

  const finder = (x, y) => `
    <rect x="${x}" y="${y}" width="7" height="7" fill="#1E201E"/>
    <rect x="${x + 1}" y="${y + 1}" width="5" height="5" fill="#FFFFFF"/>
    <rect x="${x + 2}" y="${y + 2}" width="3" height="3" fill="#1E201E"/>
  `;

  return `
    <svg viewBox="0 0 ${size} ${size}" width="100%" height="100%" shape-rendering="crispEdges" aria-label="Invitation QR Code">
      <rect width="${size}" height="${size}" fill="#FFFFFF"/>
      ${finder(0, 0)}
      ${finder(size - 7, 0)}
      ${finder(0, size - 7)}
      ${cells.join('')}
    </svg>
  `;
}

function openInviteSentModal(invite) {
  openModal({
    contentHtml: `
      <div class="invite-sent-body">
        <div class="invite-sent-icon-wrap">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <rect x="2" y="4" width="20" height="16" rx="3"/>
            <polyline points="22 6 12 13 2 6"/>
          </svg>
          <span class="invite-sent-check">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="20 6 9 17 4 12"/>
            </svg>
          </span>
        </div>

        <h2 class="card-title" style="font-size:21px;">Invite Sent!</h2>
        <p class="invite-sent-desc">
          Send code <strong>${invite.code}</strong> to <strong>${invite.email}</strong>
          to join your home as a <strong>${invite.role}</strong>.
        </p>

        <div class="invite-sent-actions">
          <button type="button" class="btn btn-secondary" id="btn-invite-another">Invite Another</button>
          <button type="button" class="btn btn-primary" id="btn-invite-done">Done</button>
        </div>
      </div>
    `,
    onMount(modalEl) {
      modalEl.querySelector('#btn-invite-another').onclick = () => {
        closeModal();
        const nameEl = document.getElementById('invite-member-name');
        if (nameEl) nameEl.focus();
      };
      modalEl.querySelector('#btn-invite-done').onclick = () => {
        closeModal();
        navigate('family-access');
      };
    }
  });
}

export function render(container, store) {
  const state = store.getState();
  const pendingInvites = state.pendingInvites || [];
  // Forget a QR code that was used, cancelled, or belongs to another home
  if (!pendingInvites.some((i) => i.id === activeInvite?.id)) activeInvite = null;

  let selectedRole = 'Guardian';

  container.innerHTML = `
    <div class="invite-grid">
      <!-- LEFT CARD: MEMBER INFORMATION -->
      <section class="card invite-card">
        <h2 class="form-section-title">Member Information</h2>

        <div class="field">
          <label class="field-label" for="invite-member-name">Member Name</label>
          <input
            id="invite-member-name"
            class="input"
            type="text"
            placeholder="e.g. Budi (Dad)"
            maxlength="40"
          />
        </div>

        <div class="field">
          <label class="field-label" for="invite-member-email">Email Address</label>
          <input
            id="invite-member-email"
            class="input"
            type="email"
            placeholder="e.g. budi.santoso@gmail.com"
          />
        </div>

        <div class="field">
          <span class="field-label">Assign Role</span>
          <div class="role-radio-group" role="radiogroup" aria-label="Assign Role">
            <button
              type="button"
              class="role-radio-card is-selected"
              data-pick-role="Guardian"
              role="radio"
              aria-checked="true"
            >
              <span class="role-radio-left">
                <span class="role-radio-icon">
                  <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l7 3v5c0 4.8-3 8.8-7 10-4-1.2-7-5.2-7-10V6l7-3Z"/><circle cx="12" cy="10" r="2"/><path d="M8.5 16a4 4 0 0 1 7 0"/></svg>
                </span>
                <span>
                  <span class="role-radio-title" style="display:block;">Guardian (Admin)</span>
                  <span class="role-radio-desc" style="display:block;">Full access to all rooms, devices, and member management.</span>
                </span>
              </span>
              <span class="radio-dot"></span>
            </button>

            <button
              type="button"
              class="role-radio-card"
              data-pick-role="Family Member"
              role="radio"
              aria-checked="false"
            >
              <span class="role-radio-left">
                <span class="role-radio-icon">
                  <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
                </span>
                <span>
                  <span class="role-radio-title" style="display:block;">Family Member</span>
                  <span class="role-radio-desc" style="display:block;">Custom access to specific rooms and devices only.</span>
                </span>
              </span>
              <span class="radio-dot"></span>
            </button>
          </div>
        </div>

        <div class="form-actions-row">
          <button type="button" class="btn btn-primary" id="btn-submit-invite">Send Invite</button>
          <button type="button" class="btn btn-secondary" id="btn-cancel-invite">Cancel</button>
        </div>
      </section>

      <!-- RIGHT CARD: QUICK INVITE & PENDING -->
      <aside class="card invite-card">
        <h2 class="form-section-title">Quick Invite &amp; Pending</h2>

        <div class="qr-section">
          <div>
            <div style="font-size:13.5px;font-weight:700;color:var(--text-primary);">
              ${activeInvite ? `Invite Ready for ${activeInvite.name}` : 'Invite via QR Code'}
            </div>
            <div style="font-size:12px;color:var(--text-muted);margin-top:2px;">
              ${
                activeInvite
                  ? 'Scan in-person in the Home app, or share the code for remote setup.'
                  : 'Fill out member details and click Send Invite to generate a personal QR & code.'
              }
            </div>
          </div>

          <div class="qr-frame ${activeInvite ? '' : 'is-locked'}">
            <div class="qr-frame-inner">
              ${
                activeInvite
                  ? renderQrSvg(`${activeInvite.code}-${activeInvite.email}`)
                  : `
                    <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
                      <rect x="3" y="3" width="7" height="7" rx="1"/>
                      <rect x="14" y="3" width="7" height="7" rx="1"/>
                      <rect x="3" y="14" width="7" height="7" rx="1"/>
                      <path d="M14 14h3v3h-3zM18 18h3v3h-3zM14 20h2"/>
                    </svg>
                    <span style="font-size:11.5px;font-weight:600;">Awaiting Invite</span>
                  `
              }
            </div>
          </div>

          ${
            activeInvite
              ? `
            <div class="qr-code-pill">
              <span class="qr-code-text" id="invite-code-text">${activeInvite.code}</span>
              <button type="button" class="btn btn-outline btn-sm" id="btn-copy-code">Copy</button>
            </div>
            ${
              activeInvite.role === 'Guardian'
                ? `<span class="qr-security-pill">Guardian verification required · Expires in 24h</span>`
                : `<span class="qr-meta-note">Send this code to ${activeInvite.email} yourself · Expires in 24 hours</span>`
            }
          `
              : `<span class="qr-meta-note">Codes expire automatically after 24 hours for security.</span>`
          }
        </div>

        <div class="access-divider"></div>

        <div>
          <div class="preview-sub-label">Pending Invitations (${pendingInvites.length})</div>
          <div class="pending-list">
            ${
              pendingInvites.length === 0
                ? `<div style="padding:16px;text-align:center;color:var(--text-muted);font-size:12.5px;">No pending invitations.</div>`
                : pendingInvites
                    .map(
                      (inv) => `
                    <div class="pending-row">
                      <div class="pending-row-left">
                        <span class="member-avatar-circle">${getInitials(inv.name)}</span>
                        <div style="min-width:0;">
                          <div class="access-name">${inv.name}</div>
                          <div class="access-role">${inv.role}${inv.code ? ` · ${inv.code}` : ''}</div>
                        </div>
                      </div>
                      <div class="pending-row-right">
                        <span class="pending-status-pill">${inv.status || 'Pending'}</span>
                        <button
                          type="button"
                          class="pending-cancel-btn"
                          data-revoke-invite="${inv.id}"
                          aria-label="Cancel invitation for ${inv.name}"
                          title="Cancel invitation"
                        >
                          ${icons.close}
                        </button>
                      </div>
                    </div>
                  `
                    )
                    .join('')
            }
          </div>
        </div>
      </aside>
    </div>
  `;

  const nameInput = container.querySelector('#invite-member-name');
  const emailInput = container.querySelector('#invite-member-email');

  // Role selection
  container.querySelectorAll('[data-pick-role]').forEach((btn) => {
    btn.onclick = () => {
      selectedRole = btn.dataset.pickRole;
      container.querySelectorAll('[data-pick-role]').forEach((b) => {
        const isSel = b.dataset.pickRole === selectedRole;
        b.classList.toggle('is-selected', isSel);
        b.setAttribute('aria-checked', String(isSel));
      });
    };
  });

  // Send Invite -> generates fresh QR + code and adds to Pending Invitations
  container.querySelector('#btn-submit-invite').onclick = () => {
    const name = nameInput.value.trim();
    const email = emailInput.value.trim();

    if (!name || !email) {
      showToast('Please enter both Member Name and Email Address');
      return;
    }

    const code = generateInviteCode();
    const newInvite = {
      id: `inv-${Date.now()}`,
      name,
      email,
      role: selectedRole,
      code,
      status: 'Pending',
      expiresAt: Date.now() + 24 * 60 * 60 * 1000
    };

    activeInvite = newInvite;
    store.update((s) => {
      s.pendingInvites = s.pendingInvites || [];
      s.pendingInvites.unshift(newInvite);
    });

    openInviteSentModal(newInvite);
  };

  // Copy invite code
  const copyBtn = container.querySelector('#btn-copy-code');
  if (copyBtn && activeInvite) {
    copyBtn.onclick = () => {
      navigator.clipboard?.writeText(activeInvite.code).catch(() => {});
      showToast(`Copied "${activeInvite.code}" to clipboard`);
    };
  }

  // Cancel / revoke pending invite
  container.querySelectorAll('[data-revoke-invite]').forEach((btn) => {
    btn.onclick = () => {
      const id = btn.dataset.revokeInvite;
      if (activeInvite && activeInvite.id === id) {
        activeInvite = null;
      }
      store.update((s) => {
        s.pendingInvites = (s.pendingInvites || []).filter((i) => i.id !== id);
      });
      showToast('Invitation cancelled');
    };
  });

  // Cancel button -> back to Family Access
  container.querySelector('#btn-cancel-invite').onclick = () => navigate('family-access');
}