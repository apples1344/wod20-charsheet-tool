/** live.js: the panel's side of the sheet in its window: opening it, showing its points, and asking it for changes. */
import { el, button, $ } from './panel.js';
import { SHEET_WINDOW, fromUs, tell, pagesIn } from '../assets/js/window-link.js';
import { load, save } from './message.js';

let hub = null, on = false, live = null, use = null, seen = '';
export const isLive = (id) => on && live?.id === id;
export const liveNow = () => live?.now;
export const ask = (m) => { if (hub) tell(hub, { t: 'set', ...m }); };
export const tellSees = (to) => { if (hub) tell(hub, { t: 'sees', to }); };

/** Opens the sheet, or brings its window back without loading it again. */
export function openSheet() {
  const url = `${location.origin}/index.html`, h = Math.min(860, screen.availHeight - 40);
  let w = null, blank = true;
  try { w = window.open('', SHEET_WINDOW, `popup,width=480,height=${h},left=${Math.max(0, screen.availWidth - 500)},top=20`); } catch (e) { /* the message below */ }
  if (!w) { use.toast('Your browser stopped the window. Allow pop-ups for Owlbear Rodeo and press it again.'); return; }
  try { blank = !w.location.href.startsWith(location.origin); } catch (e) { /* somewhere else: bring it here */ }
  if (blank) w.location.href = url;
  w.focus();
}

const MARK = { empty: '', bashing: '/', lethal: '✕', aggravated: '✱' };
const step = (label, text, off, m) => { const b = button(text, () => ask(m), 'square'); b.setAttribute('aria-label', label); b.disabled = off; return b; };
function health(name, track, chimerical) {
  const n = (t) => track.filter(x => x === t).length, all = ['bashing', 'lethal', 'aggravated'].filter(n).map(t => `${n(t)} ${t}`).join(', ') || 'unhurt';
  const boxes = el('div', { className: 'boxes' }, ...track.map(x => el('i', { textContent: MARK[x] })));
  boxes.setAttribute('role', 'img');
  boxes.setAttribute('aria-label', `${name}: ${all}, of ${track.length} boxes`);
  return el('div', { className: 'hurt' }, el('span', { textContent: `${name}: ${all}` }), boxes, el('div', { className: 'hurt-acts' },
    ...['bashing', 'lethal', 'aggravated'].map(type => button(`+1 ${type}`, () => ask({ what: 'hurt', type, chimerical }))), Object.assign(button('Heal one', () => ask({ what: 'heal', chimerical })), { disabled: !track.some(x => x !== 'empty') })));
}

/** The row under the name, and the points. `now` is there while the character in use is the one in the window. */
export function drawLink(now, role) {
  const row = $('linkRow'), kind = now ? 'on' : (on ? 'other' : (live && !on ? 'lost' : 'off'));
  row.hidden = kind === 'off' && role === 'GM'; // a Storyteller mostly rolls for others; it is under the name too
  if (row.dataset.kind !== kind) {
    row.dataset.kind = kind;
    const word = { on: 'Connected to your sheet', other: live?.line ? 'Your sheet is open with another character' : 'Your sheet is open, but it is empty', lost: 'Your sheet is closed. Rolls use what it said last.' }[kind];
    const say = word ? el('p', {}, kind === 'on' ? el('span', { className: 'dot' }) : '', word) : null;
    say?.setAttribute('role', 'status');
    row.replaceChildren(...[say, button(kind === 'on' || kind === 'other' ? 'Show it' : (kind === 'lost' ? 'Open it' : 'Open my sheet'), openSheet),
      kind === 'other' && live?.line ? button('Use that one', () => { seen = ''; use.sheet(live, true); }) : null].filter(Boolean));
  }
  const box = $('points');
  box.hidden = !now;
  if (!now) { box.dataset.now = ''; return; }
  if (box.dataset.now === JSON.stringify(now)) return;
  box.dataset.now = JSON.stringify(now);
  const at = document.activeElement?.closest('#pointsBody') ? [...box.querySelectorAll('button')].indexOf(document.activeElement) : -1;
  const hurt = now.health.filter(x => x !== 'empty').length;
  $('pointsSum').textContent = [now.health.length ? (hurt ? `Health ${hurt}/${now.health.length} marked` : 'Unhurt') : '', ...now.pools.map(p => `${p.label} ${p.now}`)].filter(Boolean).join(' · ');
  $('pointsBody').replaceChildren(...[now.health.length ? health('Health', now.health, false) : null, now.chimerical.length ? health('Chimerical', now.chimerical, true) : null].filter(Boolean),
    ...now.pools.map(p => el('div', { className: 'point' }, el('span', { textContent: p.label }), step(`Take 1 from ${p.label}`, '−', p.now <= 0, { what: 'pool', key: p.key, by: -1 }), el('b', { textContent: p.now }), step(`Add 1 to ${p.label}`, '+', p.now >= p.max, { what: 'pool', key: p.key, by: 1 }))));
  if (at >= 0) box.querySelectorAll('button')[at]?.focus({ preventScroll: true });
}

/** Finds the page that always runs and listens to it. */
export function joinHub(options) {
  use = options;
  addEventListener('message', (e) => {
    if (!fromUs(e) || !e.source) return;
    if (e.data.t === 'live') {
      hub = e.source;
      const was = on;
      on = Boolean(e.data.on);
      live = e.data.live;
      if (on && live?.line) { const first = seen !== live.id; seen = live.id; use.sheet(live, first); }
      else use.draw();
      if (was !== on) use.drawLatest();
    }
    if (e.data.t === 'sees' && e.source === hub) use.sees();
  });
  if (parent !== window) { const hail = () => { if (!hub) pagesIn(parent).filter(w => w !== window).forEach(w => tell(w, { t: 'panel' })); }; hail(); [300, 1000, 3000].forEach(t => setTimeout(hail, t)); }
  $('points').open = load('points', false) === true;
  $('points').addEventListener('toggle', () => save('points', $('points').open));
}
