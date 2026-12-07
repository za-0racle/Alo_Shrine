const form = document.querySelector('#review-form');
const status = document.querySelector('#review-form-status');
const submit = form.querySelector('[type=submit]');
const photo = document.querySelector('#review-photo');
const preview = document.querySelector('#review-photo-preview');
const remove = document.querySelector('#remove-review-photo');
let previewUrl, captchaToken = '';
function clearPhoto() { photo.value = ''; if (previewUrl) URL.revokeObjectURL(previewUrl); previewUrl = null; preview.hidden = true; preview.removeAttribute('src'); remove.hidden = true; }
remove.addEventListener('click', clearPhoto);
photo.addEventListener('change', () => {
  const file = photo.files[0];
  if (!file) return clearPhoto();
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 2 * 1024 * 1024) { clearPhoto(); status.textContent = 'Choose a JPEG, PNG or WebP image under 2 MB.'; return; }
  if (previewUrl) URL.revokeObjectURL(previewUrl);
  previewUrl = URL.createObjectURL(file); preview.src = previewUrl; preview.hidden = false; remove.hidden = false;
});
form.elements.relationship.addEventListener('change', () => { const other = document.querySelector('#other-field'); other.hidden = form.elements.relationship.value !== 'Other'; document.querySelector('#review-other').required = !other.hidden; });
async function initializeCaptcha() { try {
  const response = await fetch('/api/review-submit', { cache: 'no-store' });
  const config = await response.json();
  if (!response.ok || !config.siteKey) throw new Error();
  const script = document.createElement('script'); script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'; script.async = true;
  script.onload = () => window.turnstile.render('#review-captcha', { sitekey: config.siteKey, action: 'review_submit', callback: token => { captchaToken = token; submit.disabled = false; status.textContent = ''; }, 'expired-callback': () => { captchaToken = ''; submit.disabled = true; status.textContent = 'Please complete the verification again.'; }, 'error-callback': () => { captchaToken = ''; submit.disabled = true; status.textContent = 'Verification is unavailable. Please try again later.'; } });
  script.onerror = () => { status.textContent = 'Verification is unavailable. Please try again later.'; };
  document.head.append(script); status.textContent = 'Complete the verification to submit.';
} catch { status.textContent = 'Review submissions are temporarily unavailable. Please try again later.'; } }
initializeCaptcha();
form.addEventListener('submit', async event => {
  event.preventDefault(); if (!captchaToken) return;
  submit.disabled = true; status.textContent = 'Submitting your review…';
  try {
    const fields = new FormData(form), file = photo.files[0];
    let image = null;
    if (file) image = await new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result).split(',')[1]); reader.onerror = reject; reader.readAsDataURL(file); });
    const body = { name: fields.get('name'), email: fields.get('email'), designation: fields.get('designation'), organization: fields.get('organization'), relationship: fields.get('relationship') === 'Other' ? document.querySelector('#review-other').value : fields.get('relationship'), rating: Number(fields.get('rating')), body: fields.get('body'), consent: fields.get('consent') === 'on', captchaToken, image };
    const response = await fetch('/api/review-submit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (!response.ok) throw new Error((await response.json()).error || 'Submission failed.');
    clearPhoto();
    form.replaceChildren(Object.assign(document.createElement('h2'), { textContent: 'Thank you for sharing your experience.' }), Object.assign(document.createElement('p'), { textContent: 'Your review has been received and will appear on the website once it has been reviewed and approved.' }));
  } catch (error) { status.textContent = error.message || 'Submission failed. Please try again.'; captchaToken = ''; window.turnstile?.reset(); }
});
