/**
 * Lightweight Hash SPA Router
 */
export function getCurrentRoute() {
  const raw = window.location.hash.replace(/^#\/?/, '').trim();
  return raw || 'dashboard';
}

export function navigate(route) {
  window.location.hash = `#/${route}`;
}
