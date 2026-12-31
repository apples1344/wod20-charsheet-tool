/**
 * background.js: runs unseen for everyone in the room. It takes in rolls, has the dice thrown over the map,
 * and keeps the log. The panel can be closed; this keeps going.
 */
import OBR from './obr.js';
import { settle } from './dice-rules.js';
import { toneOf, meaning } from './results.js';
import { cleanRoll, unseal, makeKeys, ROLL, HERE, OVERLAY, PUBLIC_KEY, load, save, settings, keeps } from './message.js';
import { answerWindows } from './link.js';

const LOG_SIZE = 60, WAIT = 7000;
const logName = `log_${String(OBR.room.id).replace(/[^\w-]/g, '').slice(0, 60)}`;
let mine = '', keys = null, log = load(logName, []), kept = {};
if (!Array.isArray(log)) log = [];
const here = (data) => OBR.broadcast.sendMessage(HERE, data, { destination: 'LOCAL' }).catch(() => {});

/* ---------- the log ---------- */

function write(entry) {
  if (log.some(e => e.id === entry.id)) return;
  log = [entry, ...log].slice(0, LOG_SIZE);
  save(logName, log);
  here({ t: 'log', entry });
}
/** For players whose dice are off, or can't be drawn. */
function say(entry) {
  if (entry.hidden) return;
  const res = settle(entry.r, entry.dice, entry.vs), more = meaning(entry.kind, res, entry.r);
  const tone = toneOf(entry.kind, res);
  OBR.notification.show(`${[entry.who || entry.player, entry.title].filter(Boolean).join(', ')}: ${res.title}${more ? `. ${more}` : ''}`, { good: 'SUCCESS', botch: 'ERROR' }[tone] || 'DEFAULT').catch(() => {});
}

/* ---------- dice over the map ---------- */

let queue = [], now = null, open = false, up = false, timer = 0, trouble = 0;
const wants = () => settings().dice && trouble < 2 && !document.hidden && !matchMedia('(prefers-reduced-motion: reduce)').matches;
const size = (e) => e.dice.flat().length;

function show(entry) {
  if (!wants() || !size(entry) || size(entry) > 30) { write(entry); say(entry); return; }
  queue.push(entry);
  while (queue.length > 3) { const old = queue.shift(); write(old); say(old); } // a crowd rolls at once: the oldest go to the log
  next();
}
async function next() {
  if (now || !queue.length) return;
  now = { entry: queue.shift(), done: false };
  clearTimeout(timer);
  timer = setTimeout(() => { trouble++; finish(); shut(); }, WAIT); // nothing came back: never lose a roll over it
  if (up) { hand(); return; }
  if (!open) {
    open = true;
    try { await OBR.modal.open({ id: OVERLAY, url: '/owlbear/dice.html', fullScreen: true, hideBackdrop: true, hidePaper: true, disablePointerEvents: true }); } catch (e) { trouble++; finish(); shut(); }
  }
}
const hand = () => { const s = settings(); here({ t: 'throw', entry: now.entry, sound: s.sound, fast: s.fast || queue.length > 0 }); };
function landed() {
  if (!now || now.done) return;
  now.done = true;
  write(now.entry);
  clearTimeout(timer);
  timer = setTimeout(() => { finish(); shut(); }, 12000); // the result stays up for a few seconds, then says it is gone
}
function finish(quiet) {
  if (!now) return;
  const n = now;
  clearTimeout(timer);
  if (!n.done) { landed(); if (!quiet) say(n.entry); }
  now = null;
}
async function shut() {
  if (queue.length) { up = false; open = false; try { await OBR.modal.close(OVERLAY); } catch (e) { /* it was not there */ } next(); return; }
  open = false; up = false;
  OBR.modal.close(OVERLAY).catch(() => {});
}

function fromPages(m) {
  if (m.t === 'mine') { const e = cleanRoll(m.entry); if (e) show(e); }
  if (m.t === 'dice-ready') { up = true; if (now && !now.done) hand(); else if (!now) shut(); }
  if (m.t === 'landed' && now?.entry.id === m.id) { landed(); trouble = 0; }
  if (m.t === 'gone' && now?.entry.id === m.id) { finish(true); if (queue.length) next(); else shut(); }
  if (m.t === 'cannot') { trouble = 9; finish(); shut(); }
  if (m.t === 'try-again') trouble = 0;
  if (m.t === 'clear') { log = []; save(logName, log); }
  if (m.t === 'keep' && !keeps && typeof m.name === 'string') kept[m.name] = m.value;
  if (m.t === 'hello' && !keeps) { here({ t: 'kept', kept, log: log.slice(0, 8) }); }
}

/* ---------- from the others ---------- */

const pace = new Map(); // connection -> times of its last rolls
function tooMany(from) {
  const t = Date.now(), l = (pace.get(from) || []).filter(x => t - x < 10000);
  const full = l.length >= 25;
  if (!full) l.push(t);
  pace.set(from, l);
  return full;
}
async function fromOthers({ data, connectionId }) {
  if (!data || typeof data !== 'object' || tooMany(connectionId)) return;
  const who = await OBR.party.getPlayers().then(l => l.find(p => p.connectionId === connectionId)).catch(() => null);
  const player = String(who?.name || '').slice(0, 40);
  if (data.sealed === true && Array.isArray(data.boxes)) {
    const e = await unseal(data, mine, keys?.secret);
    if (e) show({ ...e, player: player || e.player, sees: 'gm', at: Date.now() });
    else if (typeof data.id === 'string' && /^[\w-]{8,40}$/.test(data.id)) write({ v: 1, id: data.id, at: Date.now(), hidden: true, player: player || 'A player' });
    return;
  }
  const e = cleanRoll(data);
  if (e) show({ ...e, player: player || e.player, sees: 'all', at: Date.now() });
}

/** A Storyteller's browser makes a new key each visit and tells the room the public half. */
async function role(r) {
  if (r !== 'GM' || keys) return;
  try { keys = await makeKeys(); await OBR.player.setMetadata({ [PUBLIC_KEY]: keys.open }); } catch (e) { keys = null; }
}

answerWindows();
if (OBR.isAvailable) OBR.onReady(async () => {
  mine = await OBR.player.getConnectionId().catch(() => '');
  OBR.broadcast.onMessage(ROLL, fromOthers);
  // the channel for this player's own pages: a message on it from anyone else is thrown away
  OBR.broadcast.onMessage(HERE, ({ data, connectionId }) => { if (data && typeof data === 'object' && (!mine || connectionId === mine)) fromPages(data); });
  OBR.player.onChange(p => role(p.role));
  role(await OBR.player.getRole().catch(() => ''));
});
