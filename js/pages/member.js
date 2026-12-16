import { store } from '../store.js';

export const meta = {
  title: 'My Home',
  subtitle: 'Member quick device controls'
};

export function render(container) {
  const account = store.getActiveAccount();
  container.innerHTML = `
    <div class="scaffold-banner">
      <span class="badge badge-sage" style="width:fit-content;">Member View Preview</span>
      <h2 class="card-title">Hello, ${account.name}</h2>
      <p class="text-muted">
        Sidebar and bottom navigation are automatically hidden for Member accounts.
        Use the top-right Account Switcher to jump back to Guardian (Admin) while we build the Guardian Desktop screens.
      </p>
    </div>
  `;
}
