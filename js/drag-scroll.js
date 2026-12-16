// Drag-to-scroll for every scrollable area (and the page itself), mouse only.
// Touch screens already scroll by swiping, so they are left alone.

const DRAG_THRESHOLD = 5; // px of movement before a press counts as a drag

// Controls that have their own drag or text-selection behaviour
const IGNORE = 'input, textarea, select, [contenteditable], [draggable="true"], .energy-svg-wrap, .carbon-svg-wrap';

// Nearest element around `el` that can scroll along the axis ('x' or 'y')
function findScroller(el, axis) {
  const size = axis === 'x' ? 'Width' : 'Height';
  const overflow = axis === 'x' ? 'overflowX' : 'overflowY';
  const page = document.scrollingElement;

  for (; el && el !== document.body && el !== page; el = el.parentElement) {
    const style = getComputedStyle(el);
    if (/auto|scroll/.test(style[overflow]) && el[`scroll${size}`] > el[`client${size}`]) return el;
    // Don't scroll the page behind a pop-up or a fixed bar
    if (style.position === 'fixed') return null;
  }
  return page[`scroll${size}`] > page[`client${size}`] ? page : null;
}

// Swallow the click that the browser fires right after a drag
function blockNextClick() {
  const block = (e) => {
    e.stopPropagation();
    e.preventDefault();
  };
  window.addEventListener('click', block, true);
  setTimeout(() => window.removeEventListener('click', block, true), 0);
}

document.addEventListener('pointerdown', (e) => {
  // defaultPrevented: a slider or scrubber has already claimed this press
  if (e.pointerType !== 'mouse' || e.button !== 0 || e.defaultPrevented) return;
  if (e.target.closest(IGNORE)) return;

  const x = findScroller(e.target, 'x');
  const y = findScroller(e.target, 'y');
  if (!x && !y) return;

  // Pressing on a scrollbar itself keeps the browser's normal behaviour
  if (e.offsetX > e.target.clientWidth && e.target.clientWidth > 0) return;
  if (e.offsetY > e.target.clientHeight && e.target.clientHeight > 0) return;

  const start = { x: e.clientX, y: e.clientY, left: x?.scrollLeft, top: y?.scrollTop };
  let dragging = false;

  const onMove = (ev) => {
    if (ev.buttons === 0) return stop(); // released outside the window

    const dx = ev.clientX - start.x;
    const dy = ev.clientY - start.y;

    if (!dragging) {
      const moved = (x && Math.abs(dx) > DRAG_THRESHOLD) || (y && Math.abs(dy) > DRAG_THRESHOLD);
      if (!moved) return;
      dragging = true;
      document.documentElement.classList.add('is-drag-scrolling');
      window.getSelection().removeAllRanges();
    }

    if (x) x.scrollLeft = start.left - dx;
    if (y) y.scrollTop = start.top - dy;
  };

  // Stops the browser from dragging a ghost copy of images
  const onDragStart = (ev) => ev.preventDefault();

  const stop = () => {
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', stop);
    window.removeEventListener('dragstart', onDragStart);
    document.documentElement.classList.remove('is-drag-scrolling');
  };

  const onUp = () => {
    if (dragging) blockNextClick();
    stop();
  };

  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', stop);
  window.addEventListener('dragstart', onDragStart);
});
