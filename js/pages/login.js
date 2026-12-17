import { playEnter } from '../transitions.js';
import { icons } from '../icons.js';
import { navigate } from '../router.js';
import { showToast } from '../ui.js';

export const meta = {
  title: 'Sign In',
  subtitle: 'Log in or register to access your Smart Living home.'
};

let authMode = 'login'; // 'login' | 'register'

const AUTH_ERRORS = {
  'auth/invalid-credential': 'Wrong email or password',
  'auth/email-already-in-use': 'That email is already registered. Log in instead',
  'auth/weak-password': 'Password needs at least 6 characters',
  'auth/invalid-email': 'That email address is not valid',
  'auth/operation-not-allowed': 'Email login is not enabled in Firebase yet',
  'auth/too-many-requests': 'Too many attempts. Try again later',
  'auth/network-request-failed': 'No connection. Check your internet'
};

export function setAuthMode(mode) {
  authMode = mode;
}

export function render(container, store) {
  const isLogin = authMode === 'login';

  container.innerHTML = `
    <div style="max-width:440px;margin:24px auto;">
      <section class="card" style="padding:28px;display:flex;flex-direction:column;gap:18px;">
        <div style="display:flex;align-items:center;gap:12px;">
          <div class="brand-mark">${icons.logoHome}</div>
          <div>
            <h2 class="card-title" style="font-size:20px;">${isLogin ? 'Welcome Back' : 'Create Account'}</h2>
            <p class="text-muted" style="font-size:12.5px;margin-top:2px;">
              ${isLogin ? 'Sign in with your household email.' : 'Register a new Smart Living profile.'}
            </p>
          </div>
        </div>

        <div class="settings-seg" style="width:100%;">
          <button type="button" class="settings-seg-btn ${isLogin ? 'is-active' : ''}" data-auth-mode="login" style="flex:1;">Log In</button>
          <button type="button" class="settings-seg-btn ${!isLogin ? 'is-active' : ''}" data-auth-mode="register" style="flex:1;">Register</button>
        </div>

        <form id="login-page-form" style="display:flex;flex-direction:column;gap:14px;">
          ${
            !isLogin
              ? `
            <div class="field">
              <label class="field-label" for="lp-name">Full Name</label>
              <input id="lp-name" class="input" type="text" placeholder="e.g. Jayson" maxlength="40" required />
            </div>
          `
              : ''
          }

          <div class="field">
            <label class="field-label" for="lp-email">Email Address</label>
            <input id="lp-email" class="input" type="email" placeholder="name@gmail.com" required />
          </div>

          <div class="field">
            <label class="field-label" for="lp-password">Password</label>
            <input id="lp-password" class="input" type="password" placeholder="••••••••" minlength="6" required />
            <span class="text-muted" style="font-size:11.5px;">At least 6 characters. Stored securely by Firebase Authentication.</span>
          </div>

          <button type="submit" class="btn btn-primary" style="width:100%;margin-top:4px;">
            ${isLogin ? 'Log In' : 'Create Account'}
          </button>
        </form>
      </section>
    </div>
  `;

  container.querySelectorAll('[data-auth-mode]').forEach((btn) => {
    btn.onclick = () => {
      authMode = btn.dataset.authMode;
      render(container, store);
      playEnter(container);
    };
  });

  container.querySelector('#login-page-form').onsubmit = async (e) => {
    e.preventDefault();
    const email = container.querySelector('#lp-email').value.trim();
    const password = container.querySelector('#lp-password').value;
    const name = isLogin ? '' : container.querySelector('#lp-name').value.trim();

    if (!email || !password || (!isLogin && !name)) {
      showToast('Please fill in every field');
      return;
    }

    const button = e.target.querySelector('[type="submit"]');
    button.disabled = true;
    try {
      await (isLogin ? store.login(email, password) : store.register(name, email, password));
      showToast(isLogin ? 'Signed in' : `Welcome, ${name}!`);
      navigate('dashboard');
    } catch (err) {
      button.disabled = false;
      showToast(AUTH_ERRORS[err.code] || 'Something went wrong. Please try again');
    }
  };
}
