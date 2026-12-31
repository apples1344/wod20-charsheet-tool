/**
 * hub.js: Botch's side of the connection to the sheet's window. It lives in the page that always runs, so it goes on
 * when the panel is closed, and passes messages between the sheet and the panel.
 */
import { fromUs, tell } from '../assets/js/window-link.js';

const HEALTH = ['empty', 'bashing', 'lethal', 'aggravated'];
const text = (x, n) => String(x ?? '').slice(0, n);
const int = (x, lo, hi) => Math.min(hi, Math.max(lo, Math.trunc(Number(x)) || 0));
/** The sheet as it arrived, with everything in range. */
export function cleanLive(m) {
  const track = (l) => (Array.isArray(l) ? l : []).slice(0, 12).map(x => (HEALTH.includes(x) ? x : 'empty'));
  return { id: text(m.id, 80), line: text(m.line, 20000), now: { health: track(m.now?.health), chimerical: track(m.now?.chimerical),
    pools: (Array.isArray(m.now?.pools) ? m.now.pools : []).slice(0, 8).map(p => ({ key: text(p?.key, 12), label: text(p?.label, 20), now: int(p?.now, 0, 99), max: int(p?.max, 0, 99) })) } };
}

/** @param {{ role:Function, sees:Function, setSees:Function, roll:Function }} api */
export function openHub(api) {
  let win = null, live = null, on = false, timer = 0;
  const panels = new Set();
  const toPanels = (m) => panels.forEach(p => { let gone = true; try { gone = p.closed; } catch (e) { /* gone */ } if (gone) panels.delete(p); else tell(p, m); });
  const state = () => ({ t: 'live', on, live });
  const closed = () => { try { return !win || win.closed; } catch (e) { return true; } };
  /** The window is leaving. It may only be reloading, so call after it for a while; then say that it is gone. */
  function lost() {
    let n = 0;
    clearInterval(timer);
    timer = setInterval(() => {
      if (closed() || ++n === 8) { on = false; toPanels(state()); }
      if (closed() || n > 60) { clearInterval(timer); return; }
      tell(win, { t: 'again' });
    }, 500);
  }
  addEventListener('message', (e) => {
    if (!fromUs(e)) return;
    const m = e.data;
    if (m.t === 'bye' && win && (!e.source || e.source === win)) { lost(); return; } // a page that is gone has no source
    if (!e.source) return;
    if (m.t === 'hello') { win = e.source; clearInterval(timer); on = true; tell(win, { t: 'welcome', role: api.role(), sees: api.sees() }); return; }
    if (m.t === 'panel') { panels.add(e.source); if (on && closed()) on = false; tell(e.source, state()); return; }
    if (e.source === win) {
      if (m.t === 'sheet') { live = cleanLive(m); on = true; toPanels(state()); }
      if (m.t === 'roll') api.roll(m.entry, m.sees);
      if (m.t === 'sees') { api.setSees(m.to); toPanels({ t: 'sees' }); }
      return;
    }
    if (!panels.has(e.source)) return;
    if (m.t === 'set') { if (!on || closed()) { on = false; toPanels(state()); } else { const { t, what, key, by, type, chimerical, to } = m; tell(win, { t, what, key, by, type, chimerical, to }); } }
    if (m.t === 'sees' && on) tell(win, { t: 'sees', to: m.to });
  });
  addEventListener('pagehide', () => { if (win) tell(win, { t: 'bye' }); });
  return { roleChanged: () => { if (on) tell(win, { t: 'welcome', role: api.role(), sees: api.sees() }); } };
}
