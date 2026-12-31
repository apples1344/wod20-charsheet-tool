/**
 * owlbear-link.js: the sheet's side of the connection to Botch, the dice roller in an Owlbear Rodeo room.
 * Only runs in the window that Botch opened. The sheet stays the one real copy: Botch asks for a change, the sheet
 * makes it with its own controls (so Undo works) and answers with how things stand now.
 */
import { avraeSheet } from './avrae.js';
import { healthIds, markDamage, nextHealing } from './tools.js';
import { SHEET_WINDOW, fromUs, tell, pagesIn } from './window-link.js';

const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
let api = null, botch = null, room = null, on = false, role = 'PLAYER', sees = 'all', last = '', timer = 0, looking = 0;

export const isLinked = () => on;
/** The window that Botch opened keeps its name through a reload. */
export const isSheetWindow = () => { try { return window.name === SHEET_WINDOW && window.top === window; } catch (e) { return false; } };

/* ---------- what Botch gets ---------- */

function snapshot() {
  if (!api.hasData()) return { t: 'sheet', id: '', line: '' };
  const state = api.state(), track = (chim) => healthIds(state, chim).map(id => state.health?.[id] || 'empty');
  return {
    t: 'sheet', id: api.slotId() || 'new', line: avraeSheet(state, { most: Infinity }).text.replace(/^!wod load /, ''),
    now: { health: state.splat === 'wraith' ? [] : track(false), chimerical: state.splat === 'changeling' ? track(true) : [], pools: api.pools().map(p => ({ key: p.key, label: p.label, now: p.now, max: p.max })) }
  };
}
function send(always) {
  clearTimeout(timer);
  timer = 0;
  if (!on) return;
  const s = snapshot(), text = JSON.stringify(s);
  if (!always && text === last) return;
  last = text;
  tell(botch, s);
}
/** Something on the sheet moved. Several quick presses become one message, and no change means no message. */
export function sheetMoved() { if (on && !timer) timer = setTimeout(() => send(false), 200); }

/* ---------- what Botch may ask for ---------- */

function apply(m) {
  const state = api.state();
  if (m.what === 'pool' && Number.isInteger(m.by) && Math.abs(m.by) <= 20) {
    const p = api.pools().find(x => x.key === m.key);
    if (p) api.setPool(p.key, Math.max(0, Math.min(p.max, p.now + m.by)));
  }
  if ((m.what === 'hurt' || m.what === 'heal') && state.splat !== 'wraith') {
    const chim = Boolean(m.chimerical) && state.splat === 'changeling', ids = healthIds(state, chim), track = ids.map(id => state.health?.[id] || 'empty');
    const boxes = m.what === 'hurt' ? (['bashing', 'lethal', 'aggravated'].includes(m.type) ? markDamage(state.splat, track, m.type, 1).boxes : null) : nextHealing(state.splat, track, { chimerical: chim })?.boxes;
    if (boxes) api.applyHealth(Object.fromEntries(ids.map((id, i) => [id, boxes[i]])));
  }
  if (m.what === 'form') api.setForm(String(m.to));
  send(true); // always: this is also how Botch knows it was done
}

/** Takes a roll of this page to the table. True when it went, so that the dice fly there and not here as well. */
export function linkRoll({ result, title, sum, specialty, willpower, noBotch, initiative }) {
  if (!on) return false;
  const dice = initiative ? [initiative.die] : result.dice.map(d => d.val);
  if (!dice.length) return false;
  const r = initiative ? { init: true, plus: initiative.total - initiative.die, d: 6, n: 1 }
    : { n: dice.length, d: result.difficulty, spec: specialty, wp: willpower, safe: noBotch, nm: result.dice.filter(d => d.nightmare).length };
  // the table works the result out again from the dice (tests/owlbear.test.mjs proves that both count alike)
  return tell(botch, { t: 'roll', sees, entry: { v: 1, id: crypto.randomUUID(), at: Date.now(), who: api.name(), title, sum, r, dice: [dice], vs: [], kind: '', design: api.design() } });
}

/* ---------- the bar ---------- */

function draw() {
  const host = document.getElementById('botchBar');
  host.hidden = false;
  host.className = `botch-bar no-print${on ? ' is-on' : ''}`;
  if (host.dataset.as === `${on}${looking > 0}${role}${sees}`) return;
  host.dataset.as = `${on}${looking > 0}${role}${sees}`;
  const say = el('span', { className: 'botch-say', textContent: on ? 'Connected to Botch' : (looking > 0 ? 'Looking for Botch…' : 'Not connected. Is your Owlbear Rodeo room open?') });
  say.setAttribute('role', 'status');
  if (!on) { host.replaceChildren(say, ...(looking > 0 ? [] : [el('button', { type: 'button', className: 'btn btn-sm', textContent: 'Try again', onclick: () => look(12) })])); return; }
  const list = role === 'GM' ? [['all', 'Everyone'], ['me', 'Only me']] : [['all', 'Everyone'], ['gm', 'Storyteller'], ['me', 'Only me']];
  const pick = el('select', { onchange: () => { sees = pick.value; tell(botch, { t: 'sees', to: sees }); } }, ...list.map(([value, textContent]) => el('option', { value, textContent })));
  pick.value = list.some(([v]) => v === sees) ? sees : (sees = 'me');
  host.replaceChildren(say, el('label', {}, 'My rolls go to ', pick));
}

/* ---------- finding each other ---------- */

function call() {
  let top = room;
  try { if (opener && !opener.closed) top = opener.top; } catch (e) { /* the room we knew, then */ }
  [...(botch ? [botch] : []), ...pagesIn(top)].forEach(w => tell(w, { t: 'hello' }));
}
/** Calls once a second, a set number of times, and then waits to be called. */
function look(times) {
  clearInterval(look.timer);
  on = false;
  looking = times;
  draw();
  call();
  look.timer = setInterval(() => { looking--; if (on || looking <= 0) { clearInterval(look.timer); looking = 0; draw(); return; } call(); }, 1000);
}

/** @param {{ state:Function, slotId:Function, hasData:Function, pools:Function, setPool:Function, applyHealth:Function, setForm:Function, name:Function, design:Function }} options */
export function initLink(options) {
  if (!isSheetWindow()) return;
  api = options;
  addEventListener('message', (e) => {
    if (!fromUs(e)) return;
    const m = e.data;
    if (m.t === 'welcome' && e.source) {
      botch = e.source;
      try { room = botch.top; } catch (x) { /* only needed to find it again */ }
      role = m.role === 'GM' ? 'GM' : 'PLAYER';
      sees = ['all', 'gm', 'me'].includes(m.sees) ? m.sees : 'all';
      on = true;
      looking = 0;
      draw();
      send(true);
    }
    if (m.t === 'again' && !on) { botch = e.source; tell(botch, { t: 'hello' }); }
    // the room is reloading or gone
    if (m.t === 'bye' && on) { botch = null; look(40); }
    if (e.source !== botch || !on) return;
    if (m.t === 'set') apply(m);
    if (m.t === 'sees' && ['all', 'gm', 'me'].includes(m.to)) { sees = m.to; draw(); }
  });
  addEventListener('pagehide', () => { if (botch) tell(botch, { t: 'bye' }); });
  look(12);
}
