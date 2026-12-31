/**
 * window-link.js: how the sheet's window and Botch (the owlbear folder) talk. Both are pages of this same site, so the
 * browser lets them speak directly: nothing goes through Owlbear Rodeo or the internet. Used on both sides.
 */
export const SHEET_WINDOW = 'botchSheet';
/** True for a message from another page of this site, sent with tell(). */
export const fromUs = (e) => e.origin === location.origin && e.source !== window && e.data?.botch === 1;
export function tell(to, data) { try { to.postMessage({ botch: 1, ...data }, location.origin); return true; } catch (e) { return false; } }
/** Every page inside a tab. Most belong to others; only a page of this site can read what is sent. */
export function pagesIn(top) {
  const out = [], walk = (w, deep) => { for (let i = 0; i < Math.min(40, w.length); i++) { out.push(w[i]); if (deep) walk(w[i], deep - 1); } };
  try { if (top && !top.closed) walk(top, 1); } catch (e) { /* the browser hides them */ }
  return out;
}
