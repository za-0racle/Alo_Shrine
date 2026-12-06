import { createAuthClient } from '@neon/auth';

const login = document.querySelector('#admin-login');
const dashboard = document.querySelector('#admin-dashboard');
const status = document.querySelector('#admin-status');
const submit = login.querySelector('button');
const requestCode = document.querySelector('#admin-request-code');
const setPassword = document.querySelector('#admin-set-password');
const setupEmail = document.querySelector('#setup-email');
let auth;

function showForm(form) {
  for (const element of [login, requestCode, setPassword, dashboard]) element.hidden = element !== form;
  status.textContent = '';
}

document.querySelector('#start-password-setup').addEventListener('click', () => {
  setupEmail.value = document.querySelector('#admin-email').value.trim();
  showForm(requestCode);
  setupEmail.focus();
});
document.querySelectorAll('[data-back-to-login]').forEach((button) => button.addEventListener('click', () => {
  setPassword.reset(); showForm(login);
}));

requestCode.addEventListener('submit', async (event) => {
  event.preventDefault();
  const button = requestCode.querySelector('[type=submit]');
  button.disabled = true; status.textContent = 'Sending code…';
  try {
    const { data, error } = await auth.emailOtp.requestPasswordReset({ email: setupEmail.value.trim() });
    if (error || data?.success !== true) throw error || new Error('Unexpected response');
    showForm(setPassword);
    status.textContent = 'If the account can receive a code, check your email, including your spam folder.';
    document.querySelector('#setup-code').focus();
  } catch { status.textContent = 'Could not send a code. Please try again later.'; }
  finally { button.disabled = false; }
});

setPassword.addEventListener('submit', async (event) => {
  event.preventDefault();
  const password = document.querySelector('#setup-password');
  const confirmation = document.querySelector('#setup-confirm');
  if (password.value !== confirmation.value) { status.textContent = 'The passwords do not match.'; return; }
  const button = setPassword.querySelector('[type=submit]');
  button.disabled = true; status.textContent = 'Saving password…';
  try {
    const { data, error } = await auth.emailOtp.resetPassword({ email: setupEmail.value.trim(), otp: document.querySelector('#setup-code').value.trim(), password: password.value });
    if (error || data?.success !== true) throw error || new Error('Unexpected response');
    document.querySelector('#admin-email').value = setupEmail.value.trim();
    setPassword.reset(); showForm(login);
    status.textContent = 'Password saved. You can now sign in.';
  } catch { status.textContent = 'Could not save the password. Check the code and password, or request a new code.'; }
  finally { button.disabled = false; }
});

async function checkAccess() {
  const { data, error } = await auth.getSession();
  if (error) throw new Error('Unable to check your session.');
  if (!data?.user) { dashboard.hidden = true; login.hidden = false; status.textContent = ''; return; }
  const token = await auth.token();
  if (token.error || !token.data?.token) throw new Error('Unable to verify your session.');
  const response = await fetch('/api/admin/session', { headers: { Authorization: `Bearer ${token.data.token}` }, cache: 'no-store' });
  if (!response.ok) {
    dashboard.hidden = true; login.hidden = true;
    status.textContent = response.status === 403 ? 'This account does not have administrator access.' : 'Administrator access is not available yet.';
    await auth.signOut(); login.hidden = false; return;
  }
  login.hidden = true; dashboard.hidden = false; status.textContent = '';
}

login.addEventListener('submit', async (event) => {
  event.preventDefault(); submit.disabled = true; status.textContent = 'Signing in…';
  try {
    const { error } = await auth.signIn.email({ email: document.querySelector('#admin-email').value.trim(), password: document.querySelector('#admin-password').value });
    document.querySelector('#admin-password').value = '';
    if (error) { status.textContent = error.message || 'Sign-in failed. Please check your details.'; return; }
    await checkAccess();
  } catch (error) {
    if (error?.status === 401 || error?.code === 'INVALID_EMAIL_OR_PASSWORD') {
      status.textContent = 'Incorrect email or password. Please check your details and try again.';
    } else if (error?.status === 403) {
      status.textContent = 'Sign-in was denied. Check whether your email is verified and this site is allowed in Neon Auth.';
    } else {
      status.textContent = 'Could not reach or verify the sign-in service. Check your connection and try again.';
    }
  }
  finally { submit.disabled = false; }
});
document.querySelector('#admin-logout').addEventListener('click', async () => {
  try { await auth.signOut(); dashboard.hidden = true; login.hidden = false; status.textContent = 'Signed out.'; }
  catch { status.textContent = 'Unable to sign out. Please try again.'; }
});

async function initialize() {
 try {
  const response = await fetch('/api/auth-config', { cache: 'no-store' });
  if (!response.ok) throw new Error('Missing configuration');
  const { authUrl } = await response.json();
  auth = createAuthClient(authUrl);
  await checkAccess();
 } catch { status.textContent = 'Sign-in is unavailable. Please try again later.'; }
}
initialize();
