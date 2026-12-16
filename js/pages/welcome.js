import { icons } from '../icons.js';
import { navigate } from '../router.js';
import { showToast } from '../ui.js';

export const meta = {
  title: 'Your Home',
  subtitle: 'Create a home or join one you were invited to.'
};

export function render(container, store) {
  const hasHome = Boolean(store.getState().activeHomeId);
  const card = 'padding:24px;display:flex;flex-direction:column;gap:14px;';

  container.innerHTML = `
    <div style="max-width:440px;margin:24px auto;display:flex;flex-direction:column;gap:16px;">
      <div style="display:flex;align-items:center;gap:12px;">
        <div class="brand-mark">${icons.logoHome}</div>
        <div>
          <h2 class="card-title" style="font-size:20px;">${hasHome ? 'Add or join a home' : 'Welcome! You have no home yet'}</h2>
          <p class="text-muted" style="font-size:12.5px;">Create your own, or enter the code someone sent you.</p>
        </div>
      </div>

      <form class="card" id="form-add-home" style="${card}">
        <h3 class="card-title">Add Home</h3>
        <div class="field">
          <label class="field-label" for="wl-name">Home Name</label>
          <input id="wl-name" class="input" type="text" placeholder="e.g. Apartment Senayan" maxlength="40" required />
        </div>
        <div class="field">
          <label class="field-label" for="wl-address">Location / City</label>
          <input id="wl-address" class="input" type="text" placeholder="e.g. Jakarta Pusat" maxlength="50" />
        </div>
        <button type="submit" class="btn btn-primary">Create Home</button>
      </form>

      <form class="card" id="form-join-home" style="${card}">
        <h3 class="card-title">Join with invite code</h3>
        <div class="field">
          <label class="field-label" for="wl-code">Invite Code</label>
          <input id="wl-code" class="input" type="text" placeholder="HOME - 1234" maxlength="14" required />
          <span class="text-muted" style="font-size:11.5px;">The invite must be for the email you signed in with.</span>
        </div>
        <button type="submit" class="btn btn-primary">Join Home</button>
      </form>

      <button type="button" class="btn btn-outline" id="btn-welcome-exit">${hasHome ? 'Back to my home' : 'Log Out'}</button>
    </div>
  `;

  container.querySelector('#form-add-home').onsubmit = (e) => {
    e.preventDefault();
    const name = container.querySelector('#wl-name').value.trim();
    if (!name) return showToast('Please enter a Home Name');
    store.createHome(name, container.querySelector('#wl-address').value.trim() || 'Indonesia');
    showToast(`Created "${name}"`);
    navigate('dashboard');
  };

  container.querySelector('#form-join-home').onsubmit = (e) => {
    e.preventDefault();
    const home = store.joinHome(container.querySelector('#wl-code').value);
    if (!home) return showToast('No valid invite for your email with that code');
    showToast(`Joined "${home.name}"`);
    navigate('dashboard');
  };

  container.querySelector('#btn-welcome-exit').onclick = () => (hasHome ? navigate('dashboard') : store.logout());
}
