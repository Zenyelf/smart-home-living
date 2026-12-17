// Fade in whatever has just appeared on screen
export function playEnter(element) {
  if (!element) return;
  element.classList.remove('page-enter');
  void element.offsetWidth; // restarts the animation if it is already running
  element.classList.add('page-enter');
  element.addEventListener('animationend', function done(e) {
    if (e.target !== element) return;
    element.classList.remove('page-enter');
    element.removeEventListener('animationend', done);
  });
}

// Pages are rebuilt after every click, so a switch would appear already in its new
// position. This remembers how things looked and replays the change on the new copy.
const CONTROLS = '.toggle, .settings-seg-btn, .room-tab, .device-pill, .device-tile, .intensity-item, .power-btn, .vslider-fill';
// Areas that fade in when they start showing something else (another room or device)
const PANELS = '.intensity-panel, .member-devices-box, .room-preview-card, .device-tile, .cctv-feed-viewport';

// A name that stays the same for one control or panel across rebuilds
function keyOf(el) {
  const parts = [location.hash, el.classList[0]];
  for (let node = el; node && node.id !== 'page-content'; node = node.parentElement) {
    if (node.id) parts.push(node.id);
    parts.push(...Object.values(node.dataset));
  }
  return parts.join('|');
}

export function keepChangesSmooth(root) {
  const looks = new Map(); // key -> [class, style]
  const shown = new Map(); // panel position -> what it was showing

  new MutationObserver(() => {
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const changed = [];
    root.querySelectorAll(CONTROLS).forEach((el) => {
      const key = keyOf(el);
      const now = [el.className, el.getAttribute('style')];
      const before = looks.get(key);
      looks.set(key, now);
      if (still || !before || (before[0] === now[0] && before[1] === now[1])) return;
      changed.push({ el, before, now });
    });

    if (changed.length) {
      const apply = (el, [className, style]) => {
        el.className = className;
        if (style === null) el.removeAttribute('style');
        else el.setAttribute('style', style);
      };
      // Put the old look back without animating, then let CSS glide to the new one
      root.classList.add('no-glide');
      changed.forEach(({ el, before }) => apply(el, before));
      void root.offsetWidth;
      root.classList.remove('no-glide');
      void root.offsetWidth;
      changed.forEach(({ el, now }) => apply(el, now));
    }

    const seen = new Map();
    root.querySelectorAll(PANELS).forEach((el) => {
      // Device tiles fade as one group
      const panel = el.classList.contains('device-tile') ? el.parentElement : el;
      const position = `${location.hash}|${el.classList[0]}`;
      if (seen.has(position)) return;
      const content = [
        panel.getAttribute('aria-label'),
        ...[...panel.querySelectorAll('*')].map((node) => Object.values(node.dataset).join()),
        ...[...panel.querySelectorAll('.card-subtitle, .device-tile-brand')].map((node) => node.textContent),
        el.classList.contains('cctv-feed-viewport') ? panel.innerHTML : ''
      ].join('|');
      seen.set(position, true);
      const before = shown.get(position);
      shown.set(position, content);
      if (!still && before !== undefined && before !== content) playEnter(panel);
    });
  }).observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style'] });
}
