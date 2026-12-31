/**
 * link.js: how Botch and a window it opened find each other. The window is a page of this same site, so the browser
 * lets them talk directly; nothing goes through Owlbear Rodeo or the internet. Used by the connection test.
 */
export const fromUs = (e) => e.origin === location.origin && e.source && e.source !== window && e.data?.botch === 1;
export const tell = (to, data) => { try { to.postMessage({ botch: 1, ...data }, location.origin); return true; } catch (e) { return false; } };

/** Botch's side, in the page that runs unseen: it stays when the panel is closed. */
export function answerWindows() {
  let win = null, timer = 0;
  addEventListener('message', (e) => {
    if (e.origin !== location.origin || e.source === window || e.data?.botch !== 1) return;
    const m = e.data;
    // the window is leaving: it may only be reloading, so call after it for a while. A page that is gone has no source
    if (m.t === 'bye' && win && (!e.source || e.source === win)) { let n = 0; clearInterval(timer); timer = setInterval(() => { if (++n > 30 || win.closed) clearInterval(timer); else tell(win, { t: 'again' }); }, 500); }
    if (!e.source) return;
    if (m.t === 'hello') { win = e.source; clearInterval(timer); tell(win, { t: 'welcome', n: m.n }); }
    if (m.t === 'ping-later') setTimeout(() => tell(win, { t: 'ping', at: Date.now() }), Math.min(20000, Math.max(0, Number(m.ms) || 0)));
  });
}
/** The window's side: every page around the one that opened it. Only a page of this site can read what is sent. */
export function around() {
  const out = [];
  try {
    const walk = (w, deep) => { for (let i = 0; i < Math.min(40, w.length); i++) { out.push(w[i]); if (deep) walk(w[i], deep - 1); } };
    if (opener && !opener.closed) walk(opener.top, 1);
  } catch (e) { /* the browser hides them */ }
  return out;
}
