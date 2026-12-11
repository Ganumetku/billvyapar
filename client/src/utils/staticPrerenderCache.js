// Captures pre-rendered static table HTML before React createRoot replaces #root,
// eliminating duplicate hydration JSON scripts and redundant client-side table re-renders.

let capturedStaticRoute = null;
let capturedStaticHtml = null;

export function captureStaticPrerenderTable() {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  const el = document.querySelector('[data-static-table-route]');
  if (!el) return;
  capturedStaticRoute = el.getAttribute('data-static-table-route');
  capturedStaticHtml = el.innerHTML;
}

export function getCapturedStaticTable(routePath) {
  if (!routePath || !capturedStaticHtml || capturedStaticRoute !== routePath) {
    return null;
  }
  return capturedStaticHtml;
}
