import { createBrowserSupabase } from './supabase.js';
import { recoveryRedirect } from './auth-redirect.js';

const login = document.querySelector('#admin-login');
const dashboard = document.querySelector('#admin-dashboard');
const requestReset = document.querySelector('#admin-request-code');
const setPassword = document.querySelector('#admin-set-password');
const setupEmail = document.querySelector('#setup-email');
const status = document.querySelector('#admin-status');
let supabase;
const authFragment = new URLSearchParams(location.hash.slice(1));
let recovery = authFragment.get('type') === 'recovery';
const recoveryError = authFragment.has('error') || authFragment.has('error_code');

function show(form, message = '') {
  for (const element of [login, requestReset, setPassword, dashboard]) element.hidden = element !== form;
  document.querySelector('.admin-container').classList.toggle('admin-container-wide', form === dashboard);
  if (form !== dashboard) document.querySelector('#admin-dashboard-content').replaceChildren();
  status.textContent = message;
}
async function checkAccess(session) {
  if (!session) { show(login); return; }
  let response;
  try {
    response = await fetch('/api/admin/session', { headers: { Authorization: `Bearer ${session.access_token}` }, cache: 'no-store' });
  } catch {
    show(login, 'Signed in, but administrator access could not be checked. Check your connection and reload this page.');
    return;
  }
  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      await supabase.auth.signOut();
      show(login, response.status === 403 ? 'This account does not have administrator access.' : 'Your session has expired. Please sign in again.');
    } else {
      show(login, 'Signed in, but administrator access is unavailable. The administrator database setup may still be required.');
    }
    return;
  }
  show(dashboard);
  const { renderDashboard } = await import('./admin-dashboard.js');
  await renderDashboard(supabase, document.querySelector('#admin-dashboard-content'));
}
document.querySelector('#start-password-setup').addEventListener('click', () => {
  setupEmail.value = document.querySelector('#admin-email').value.trim();
  show(requestReset); setupEmail.focus();
});
document.querySelectorAll('[data-back-to-login]').forEach(button => button.addEventListener('click', async () => {
  setPassword.reset();
  if (recovery && supabase) await supabase.auth.signOut();
  recovery = false; show(login);
}));
requestReset.addEventListener('submit', async event => {
  event.preventDefault(); const button = requestReset.querySelector('[type=submit]'); button.disabled = true;
  status.textContent = 'Sending recovery link…';
  try {
    const { error } = await supabase.auth.resetPasswordForEmail(setupEmail.value.trim(), { redirectTo: recoveryRedirect(location) });
    if (error) throw error;
    status.textContent = 'If the account exists, check your email for a recovery link.';
  } catch { status.textContent = 'Could not send a recovery link. Please try again later.'; }
  finally { button.disabled = false; }
});
setPassword.addEventListener('submit', async event => {
  event.preventDefault(); const password = document.querySelector('#setup-password'), confirmation = document.querySelector('#setup-confirm');
  if (password.value !== confirmation.value) { status.textContent = 'The passwords do not match.'; return; }
  const button = setPassword.querySelector('[type=submit]'); button.disabled = true; status.textContent = 'Saving password…';
  try {
    const { error } = await supabase.auth.updateUser({ password: password.value });
    if (error) throw error;
    setPassword.reset(); await supabase.auth.signOut(); recovery = false;
    show(login, 'Password saved. Please sign in.');
  } catch { status.textContent = 'Could not save the password. The recovery link may have expired.'; }
  finally { button.disabled = false; }
});
login.addEventListener('submit', async event => {
  event.preventDefault(); const button = login.querySelector('[type=submit]'); button.disabled = true; status.textContent = 'Signing in…';
  try {
    const { data, error } = await supabase.auth.signInWithPassword({ email: document.querySelector('#admin-email').value.trim(), password: document.querySelector('#admin-password').value });
    document.querySelector('#admin-password').value = '';
    if (error) { show(login, error.status === 400 ? 'Incorrect email or password, or email not confirmed.' : 'Unable to sign in. Please try again.'); return; }
    await checkAccess(data.session);
  } catch { show(login, 'Could not reach the sign-in service. Please try again.'); }
  finally { button.disabled = false; }
});
document.querySelector('#admin-logout').addEventListener('click', async () => {
  const { error } = await supabase.auth.signOut();
  if (error) status.textContent = 'Unable to sign out. Please try again.';
  else show(login, 'Signed out.');
});
async function initialize() {
  try {
    supabase = await createBrowserSupabase();
    supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') { recovery = true; show(setPassword); }
      if (event === 'SIGNED_OUT' && !recovery) show(login);
    });
    if (recoveryError) {
      history.replaceState(null, '', location.pathname + location.search);
      show(login, 'The recovery link is invalid or expired. Please request a new one.');
      return;
    }
    const { data, error } = await supabase.auth.getSession();
    if (error) throw error;
    if (recovery) { if (data.session) show(setPassword); else show(login, 'The recovery link is invalid or expired.'); return; }
    await checkAccess(data.session);
  } catch { show(null, 'Sign-in is not configured or is unavailable.'); }
}
initialize();
