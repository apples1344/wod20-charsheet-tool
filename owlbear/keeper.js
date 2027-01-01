/**
 * keeper.js: looks after a fight. Only loaded while there is one. The Storyteller who started it holds the whole of it;
 * the room holds the part that everyone may know, so that newcomers have it at once and nothing is lost when somebody reloads.
 */
import OBR from './obr.js';
import * as O from './order.js';
import { throwFor, tidy } from './dice-rules.js';
import { fromUs } from '../assets/js/window-link.js';
import { cleanRoll, load, save, settings, FIGHT, STRIP, ASK, ROLL } from './message.js';

const STORE = `fight_${String(OBR.room.id).replace(/[^\w-]/g, '').slice(0, 60)}`;

/** @param {{ here:Function, role:Function, name:Function, toss:Function, write:Function }} api */
export function openKeeper(api) {
  let mine = null, seen = null, hist = [], badge = '', fixes = [], busy = Promise.resolve(), goSetup = false;
  const noted = new Set(); // turns whose order is in the log
  const rolling = new Map(); // id -> true while their die is still in the air
  const me = () => OBR.player.id;
  const view = () => mine || seen;
  const norm = (pub) => JSON.stringify(O.read(JSON.parse(JSON.stringify(pub))));

  /* ---------- telling everyone ---------- */

  function tell() {
    const f = view();
    api.here({ t: 'fight', f, me: me(), role: api.role(), runs: Boolean(mine), undo: hist.length > 0, rolling: [...rolling.keys()], goSetup, ui, fixed: Boolean(here?.fixed), tall: Math.max(300, Math.min(560, (screen?.h || 700) - 130)) });
  }
  function shown() {
    const f = view();
    if (!f) ui.bonus = 0;
    tell();
    strip();
    const mineNow = f && f.list.some(p => p.owner === me() && !p.out && (f.stage === 'roll' ? p.init === null : f.now.includes(p.id)));
    if (badge !== (mineNow ? '!' : '')) { badge = mineNow ? '!' : ''; OBR.action.setBadgeText(badge || undefined).catch(() => {}); }
    if (f && f.stage !== 'roll' && (f.mode === 'turn' || f.round === 1)) {
      const who = f.list.filter(p => !p.out && !p.late && (p.init !== null || p.show === 'mask')).map(p => (p.init === null ? p.name : `${p.name} ${p.init}`));
      const id = `init-${f.id.slice(0, 20)}-${f.round}`;
      if (who.length && !noted.has(id) && noted.add(id)) api.write({ v: 1, id, at: Date.now(), order: `${f.mode === 'turn' ? `Initiative, turn ${f.round}` : 'Initiative'}: ${who.join(', ')}` });
    }
  }
  function share() {
    save(STORE, { ...mine, hist });
    const pub = O.open(mine);
    seen = O.read(pub);
    busy = busy.then(() => OBR.room.setMetadata({ [FIGHT]: pub })).catch(() => { OBR.notification.show('The others could not be told. Check your connection.', 'WARNING').catch(() => {}); });
    shown();
  }
  /** A change by the Storyteller, with a way back. */
  function act(change) {
    if (!mine) return;
    const was = structuredClone(mine);
    if (change(mine) === false) return;
    hist = [...hist, was].slice(-10);
    share();
  }

  /* ---------- the strip over the map ---------- */

  /* Owlbear doesn't tell a page in the background how large the screen is. But no window in it can be larger than the
     screen less 32 pixels, so one that asks for too much shows the size. */
  const RULER = `${STRIP}/ruler`, place = (left, top, side, more) => ({ anchorReference: 'POSITION', anchorPosition: { left: Math.round(left), top: Math.round(top) }, anchorOrigin: { horizontal: 'CENTER', vertical: 'TOP' }, transformOrigin: side, disableClickAway: true, hidePaper: true, marginThreshold: 0, ...more });
  let screen = null;
  async function measure() {
    const wide = Math.round(outerWidth) || 800;
    if (screen?.wide === wide) return screen;
    const got = await new Promise(done => {
      const hear = (e) => { if (fromUs(e) && e.data.t === 'room') end(e.data); }, end = (d) => { removeEventListener('message', hear); clearTimeout(late); done(d); }, late = setTimeout(() => end(null), 2500);
      addEventListener('message', hear);
      OBR.popover.open({ id: RULER, url: '/owlbear/ruler.html', width: 6000, height: 6000, ...place(0, 0, { horizontal: 'LEFT', vertical: 'TOP' }) }).catch(() => end(null));
    });
    OBR.popover.close(RULER).catch(() => {});
    const fits = (n) => Number.isFinite(n) && n >= 200 && n < 5900;
    screen = { wide, w: fits(got?.w) ? got.w + 32 : wide, h: fits(got?.h) && got.h < 2600 ? got.h + 32 : 0 };
    return screen;
  }
  const kept = load('strip', {}) || {}, ui = { open: kept.open === true, mini: kept.mini === true, show: kept.show === true, bonus: 0 };
  /** On a wide screen at the top in the middle. On a phone just above Owlbear's bottom bar, clear of its tools and of Botch's window. */
  function layout({ w, h }) {
    if (w >= 600) return { width: ui.mini ? 220 : 480, height: ui.mini ? 46 : 56, ...place(w / 2, 8, { horizontal: 'CENTER', vertical: 'TOP' }) };
    const height = ui.mini ? 46 : ui.open ? Math.min(440, (h || 640) - 180) : 56, width = ui.mini ? 220 : w - 32;
    // without the height: too far down, and Owlbear pushes it up to the margin
    return h ? { width, height, ...place(w / 2, h - 46, { horizontal: 'CENTER', vertical: 'BOTTOM' }) } : { width: Math.min(width, w - 92), height, ...place(w / 2, 9999, { horizontal: 'CENTER', vertical: 'TOP' }, { marginThreshold: 46 }) };
  }
  let here = null, line = Promise.resolve(), turn = 0; // here: the strip that is open now
  const strip = () => { line = line.then(settle).catch(() => {}); };
  async function settle() {
    if (!view()) { if (here) { OBR.popover.close(here.id).catch(() => {}); here = null; } return; }
    const room = await measure(), want = layout(room), key = JSON.stringify(want);
    if (!view() || here?.key === key) return;
    // a window can't be moved: the new one opens first, then the old one goes
    const old = here, id = `${STRIP}/${++turn % 2}`;
    await OBR.popover.open({ id, url: '/owlbear/strip.html', ...want });
    here = { id, key, fixed: room.w < 600 };
    if (old) OBR.popover.close(old.id).catch(() => {});
    tell();
  }

  /* ---------- rolls ---------- */

  /** An initiative roll, from here or from somebody else. False when it is not for this fight. */
  function rolled(e, from) {
    const f = view(), p = f && O.find(f, e.fight), total = e.dice[0][0] + e.r.plus;
    if (!p || p.out || p.init !== null || rolling.has(p.id)) return false;
    if (mine && from && from.id !== me() && from.role !== 'GM' && !owns(from, p)) return false;
    rolling.set(p.id, true);
    api.toss({ ...e, who: p.owner && p.given === null ? e.who || e.player : p.name }, total);
    tell();
    // the number follows when the die has landed
    setTimeout(() => {
      api.here({ t: 'counted', id: e.id });
      if (!mine) { setTimeout(() => { if (rolling.delete(p.id)) tell(); }, 5000); return; } // whoever runs the fight has to answer first
      rolling.delete(p.id);
      const q = mine && O.find(mine, p.id);
      if (q && O.roll(mine, q.id, e.dice[0][0], e.r.plus)) { if (q.owner && q.given === null && e.who) q.name = e.who; share(); } else tell();
    }, settings().fast ? 1000 : 1700);
    return true;
  }
  function rollFor(p, add) {
    const r = tidy({ init: true, plus: add, d: 6, n: 1 }), e = cleanRoll({ v: 1, id: crypto.randomUUID(), at: Date.now(), who: p.name, player: api.name(), title: 'Initiative', r, ...throwFor(r), kind: '', sees: 'all', design: settings().design, fight: p.id });
    if (rolled(e, null) && p.show === 'name') OBR.broadcast.sendMessage(ROLL, e, { destination: 'REMOTE' }).catch(() => {});
  }
  const owns = (who, p) => Boolean(p.owner) && p.owner === who.id;
  /** A reload may give a player another id. A character whose player is gone goes to the newcomer of the same name. */
  let party = [];
  function people(list) {
    party = list;
    if (!mine) return;
    let moved = false;
    for (const p of mine.list) {
      if (!p.owner || p.owner === me() || party.some(x => x.id === p.owner)) continue;
      const same = party.filter(x => x.name === p.player);
      if (same.length === 1 && !mine.list.some(q => q.owner === same[0].id)) { const was = p.owner; mine.list.forEach(q => { if (q.owner === was) q.owner = same[0].id; }); moved = true; }
    }
    if (moved) share();
  }

  /* ---------- what the pages of this browser ask for ---------- */

  const isGM = () => api.role() === 'GM';
  function ask(m) {
    const f = view(), p = f && typeof m.id === 'string' ? O.find(f, m.id) : null;
    if (m.do === 'hello') { shown(); return; }
    if (m.do === 'setup') { goSetup = true; tell(); OBR.action.open().catch(() => {}); return; }
    if (m.do === 'setup-seen') { goSetup = false; return; }
    if (m.do === 'size') { if (here && !here.fixed) OBR.popover.setHeight(here.id, Math.min(640, Math.max(44, Math.round(Number(m.h)) || 56))).catch(() => {}); return; }
    if (m.do === 'ui') { for (const k of ['open', 'mini', 'show']) if (typeof m[k] === 'boolean') ui[k] = m[k]; if (Number.isInteger(m.bonus)) ui.bonus = Math.min(40, Math.max(-20, m.bonus)); save('strip', { open: ui.open, mini: ui.mini, show: ui.show }); tell(); strip(); return; }
    if (m.do === 'start' && isGM() && !f && m.set && Array.isArray(m.set.list)) { hist = []; mine = O.start({ ...m.set, id: crypto.randomUUID(), by: me() }); share(); return; }
    if (m.do === 'take' && isGM() && f && !mine) { mine = O.wake({ ...structuredClone(f), by: me(), stood: f.stage !== 'roll' }); mine.serial++; hist = []; share(); return; }
    if (mine) {
      if (m.do === 'npcs') O.missing(mine).filter(x => !x.owner).forEach(x => rollFor(x, x.given ?? 4));
      if (m.do === 'for' && p && Number.isFinite(m.add)) rollFor(p, Math.min(60, Math.max(-10, Math.trunc(m.add))));
      if (m.do === 'next') act(x => O.next(x, m.serial));
      if (m.do === 'out' || m.do === 'in') act(x => O.out(x, m.id, m.do === 'out'));
      if (m.do === 'remove') act(x => O.remove(x, m.id));
      if (m.do === 'move') act(x => O.move(x, m.id, m.by < 0 ? -1 : 1));
      if (m.do === 'change') act(x => O.change(x, m.id, m.to || {}));
      if (m.do === 'hit') act(x => O.wound(x, m.id, m.i, ['bashing', 'lethal', 'aggravated'].includes(m.type) ? m.type : 'bashing', m.n));
      if (m.do === 'heal') act(x => O.wound(x, m.id, m.i, ''));
      if (m.do === 'npc') act(x => O.numbers(x, m.id, m.to || {}));
      if (m.do === 'add' && Array.isArray(m.list)) act(x => m.list.map(q => O.add(x, q)).some(Boolean));
      if (m.do === 'undo' && hist.length) { mine = O.back(mine, hist.pop()); share(); }
      if (m.do === 'end') end();
      if (m.do === 'done') act(x => O.next(x, m.serial, m.id));
      return;
    }
    // somebody else runs it: pass it on
    if (['done', 'out', 'in'].includes(m.do) && p?.owner === me()) OBR.broadcast.sendMessage(ASK, { do: m.do, fight: f.id, id: p.id, serial: m.serial }, { destination: 'REMOTE' }).catch(() => {});
    if (m.do === 'end' && isGM()) end();
  }
  function end() {
    const id = view()?.id;
    // "Same people again" brings them back as they are now, unhurt
    if (mine) save('cast', { mode: mine.mode, declare: mine.declare, rows: mine.list.filter(p => p.npc).slice(0, 20).map(p => ({ ...p.npc, h: undefined, name: p.name.replace(/ \(\d+\)$/, ''), n: p.npc.h.length, rating: p.given ?? 4, show: p.show })) });
    mine = null; seen = null; hist = [];
    save(STORE, null);
    busy = busy.then(() => OBR.room.setMetadata({ [FIGHT]: { v: 1, over: id } })).catch(() => {});
    shown();
  }
  /** A player's Done, or their sitting out. */
  async function fromPlayer({ data: m, connectionId }) {
    if (!mine || !m || m.fight !== mine.id || typeof m.id !== 'string') return;
    people(await OBR.party.getPlayers().catch(() => party));
    const who = party.find(x => x.connectionId === connectionId), p = mine && O.find(mine, m.id);
    if (!who || !p || !owns(who, p)) return;
    if (m.do === 'done') act(x => O.next(x, m.serial, p.id));
    if (m.do === 'out' || m.do === 'in') act(x => O.out(x, p.id, m.do === 'out'));
  }

  /* ---------- the room ---------- */

  async function fromRoom(meta) {
    const pub = meta?.[FIGHT], f = O.read(pub);
    if (!mine) { seen = f; for (const id of rolling.keys()) if (!f || f.stage !== 'roll' || O.find(f, id)?.init !== null) rolling.delete(id); shown(); return; }
    if (f && norm(pub) === norm(O.open(mine))) return;
    party = await OBR.party.getPlayers().catch(() => party);
    if (!mine) return;
    if ((f && f.by !== mine.by && party.some(p => p.id === f.by && p.role === 'GM')) || pub?.over === mine.id) { mine = null; hist = []; seen = f; save(STORE, null); shown(); return; } // another Storyteller took it over, or ended it
    // an echo of a moment ago, or somebody meddled with it: put it right, but never in a race
    const now = Date.now();
    fixes = fixes.filter(t => now - t < 60000);
    if (fixes.length < 6) { fixes.push(now); clearTimeout(fromRoom.timer); fromRoom.timer = setTimeout(async () => { const m = await OBR.room.getMetadata().catch(() => null); if (mine && m && (!m[FIGHT] || norm(m[FIGHT]) !== norm(O.open(mine)))) share(); }, 1500); }
  }
  /** Back after a reload: the whole fight is still in this browser. */
  async function wake(meta) {
    const f = O.read(meta?.[FIGHT]), old = api.role() === 'GM' ? O.wake(load(STORE, null)) : null;
    party = await OBR.party.getPlayers().catch(() => []);
    if (old && f && old.id === f.id && !(f.by !== old.by && party.some(p => p.id === f.by && p.role === 'GM'))) {
      hist = (Array.isArray(old.hist) ? old.hist : []).map(O.wake).filter(Boolean);
      delete old.hist;
      mine = { ...old, by: me() };
      share();
      return;
    }
    if (old) save(STORE, null);
    seen = f;
    shown();
  }
  OBR.broadcast.onMessage(ASK, fromPlayer);
  return { ask, rolled, fromRoom, wake, on: () => Boolean(view()), party: people,
    /** The next of this player's own characters that still has to roll. */
    due: () => { const f = view(); return f ? f.list.find(p => p.owner === me() && !p.out && p.init === null && p.given === null && !rolling.has(p.id))?.id || '' : ''; } };
}
