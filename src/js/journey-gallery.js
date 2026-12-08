export function initJourneyGallery(root = document) {
  let links = [...root.querySelectorAll('[data-journey-photo]')];
  links.forEach(link => link.querySelector('img')?.addEventListener('error', () => {
    link.closest('figure')?.remove();
    links = links.filter(item => item !== link);
    if (!links.length) root.querySelector('.journey-memory')?.remove();
  }, { once: true }));
  if (!links.length || typeof HTMLDialogElement === 'undefined') return;
  const dialog = document.createElement('dialog');
  dialog.className = 'journey-lightbox';
  dialog.setAttribute('aria-label', 'Journey photograph');
  dialog.innerHTML = '<div class="journey-lightbox-body"><button type="button" data-close aria-label="Close photograph">×</button><figure><img alt=""><figcaption></figcaption></figure><div class="journey-lightbox-controls"><button type="button" data-prev>Previous</button><span data-counter aria-live="polite"></span><button type="button" data-next>Next</button></div></div>';
  document.body.append(dialog);
  const image = dialog.querySelector('img');
  const caption = dialog.querySelector('figcaption');
  const counter = dialog.querySelector('[data-counter]');
  let index = 0, opener = null, touchStart = null;
  function show(i) {
    index = (i + links.length) % links.length;
    const link = links[index];
    image.src = link.href;
    image.alt = link.querySelector('img')?.alt || '';
    caption.textContent = [link.dataset.caption, link.dataset.experience, link.dataset.date, link.dataset.location].filter(Boolean).join(' · ');
    counter.textContent = `${index + 1} / ${links.length}`;
  }
  links.forEach((link, i) => link.addEventListener('click', event => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault(); opener = link; show(i); dialog.showModal(); dialog.querySelector('[data-close]').focus();
  }));
  dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());
  dialog.querySelector('[data-prev]').addEventListener('click', () => show(index - 1));
  dialog.querySelector('[data-next]').addEventListener('click', () => show(index + 1));
  dialog.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') { event.preventDefault(); show(index - 1); }
    if (event.key === 'ArrowRight') { event.preventDefault(); show(index + 1); }
  });
  dialog.addEventListener('touchstart', event => { touchStart = event.changedTouches[0].clientX; }, { passive: true });
  dialog.addEventListener('touchend', event => { if (touchStart === null) return; const delta = event.changedTouches[0].clientX - touchStart; if (Math.abs(delta) > 60) show(index + (delta < 0 ? 1 : -1)); touchStart = null; }, { passive: true });
  dialog.addEventListener('close', () => { image.removeAttribute('src'); opener?.focus(); });
  return dialog;
}
