/**
 * message.js: what goes between players, and what each browser keeps.
 * Everything that arrives is checked here before it is used, because any extension or player could have sent it.
 */
import { tidy, MOST_DICE } from './dice-rules.js';
import { cleanKind, plain } from './results.js';
import { DESIGNS } from '../assets/js/dice-designs.js';

const ID = 'rodeo.wod20.botch';
export const ROLL = `${ID}/roll`; // to everyone else in the room
export const HERE = `${ID}/here`; // between this player's own pages
export const PUBLIC_KEY = `${ID}/key`; // a Storyteller's public key, for rolls nobody else may read
export const OVERLAY = `${ID}/dice`;
export const STRIP = `${ID}/strip`;
export const FIGHT = `${ID}/fight`; // in the room: the turn order, for everyone
export const ASK = `${ID}/ask`; // from a player to whoever runs the fight

/* ---------- a roll on its way ---------- */

/** Checks a roll that arrived. Returns a clean copy, or null. The result is not sent: settle() works it out from the dice. */
export function cleanRoll(m) {
  if (!m || typeof m !== 'object' || m.v !== 1 || typeof m.id !== 'string' || !/^[\w-]{8,40}$/.test(m.id) || !m.r || typeof m.r !== 'object') return null;
  const r = tidy(m.r), n = r.init ? 1 : r.n;
  const good = (l, size) => Array.isArray(l) && l.length === size && l.every(x => Number.isInteger(x) && x >= 1 && x <= 10);
  if (!Array.isArray(m.dice) || m.dice.length !== r.times || !m.dice.every(l => good(l, n)) || !good(m.vs || [], r.vs ? r.vs[0] : 0)) return null;
  if (n * r.times > MOST_DICE * 5) return null;
  return {
    v: 1, id: m.id, at: Number.isFinite(m.at) ? m.at : Date.now(), who: plain(m.who, 40), player: plain(m.player, 40), title: plain(m.title, 60), sum: plain(m.sum, 200),
    kind: cleanKind(m.kind), design: Object.hasOwn(DESIGNS, m.design) ? m.design : 'neutral', r, dice: m.dice.map(l => [...l]), vs: [...(m.vs || [])], ...(r.init && typeof m.fight === 'string' && /^[\w-]{1,40}$/.test(m.fight) ? { fight: m.fight } : {}), sees: ['all', 'gm', 'me'].includes(m.sees) ? m.sees : 'all'
  };
}

/* ---------- rolls for the Storyteller alone ---------- */
/* Owlbear hands a message to everyone in the room. So these are locked first, with a key only a Storyteller's browser can open. */

const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const bytes = (t) => Uint8Array.from(atob(t), c => c.charCodeAt(0));
const CURVE = { name: 'ECDH', namedCurve: 'P-256' };
const shared = (mine, theirs) => crypto.subtle.deriveKey({ name: 'ECDH', public: theirs }, mine, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
const publicKey = (t) => crypto.subtle.importKey('raw', bytes(t), CURVE, false, []);

export async function makeKeys() {
  const pair = await crypto.subtle.generateKey(CURVE, false, ['deriveKey']);
  return { secret: pair.privateKey, open: b64(await crypto.subtle.exportKey('raw', pair.publicKey)) };
}
/** Locks a roll for each of these Storytellers: [{ connectionId, key }]. */
export async function seal(roll, to) {
  const mine = await makeKeys(), plainText = JSON.stringify(roll), boxes = [];
  // filled up with spaces, so that the length of the locked message doesn't tell how many dice are in it
  const text = new TextEncoder().encode(plainText.padEnd(Math.ceil(plainText.length / 1024) * 1024));
  for (const t of to) {
    try {
      const iv = crypto.getRandomValues(new Uint8Array(12));
      boxes.push({ to: t.connectionId, iv: b64(iv), box: b64(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await shared(mine.secret, await publicKey(t.key)), text)) });
    } catch (e) { /* that Storyteller's key is not usable */ }
  }
  return boxes.length ? { v: 1, sealed: true, from: mine.open, boxes, id: roll.id } : null;
}
/** Opens the box meant for this connection. Null when there is none or it can't be opened. */
export async function unseal(m, connectionId, secret) {
  try {
    const box = m.boxes.slice(0, 10).find(b => b.to === connectionId);
    if (!box || !secret) return null;
    const text = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes(box.iv) }, await shared(secret, await publicKey(m.from)), bytes(box.box));
    return cleanRoll(JSON.parse(new TextDecoder().decode(text)));
  } catch (e) { return null; }
}

/* ---------- what stays in this browser ---------- */

const memory = new Map();
/** False when the browser keeps nothing for pages inside other pages. Then it is all gone after a reload. */
export const keeps = (() => { try { localStorage.setItem('botch_test', '1'); localStorage.removeItem('botch_test'); return true; } catch (e) { return false; } })();
export function load(name, or) {
  try { const t = keeps ? localStorage.getItem(`botch_${name}_v1`) : memory.get(name); return t ? JSON.parse(t) : or; } catch (e) { return or; }
}
export function save(name, value) {
  try { const t = JSON.stringify(value); if (keeps) localStorage.setItem(`botch_${name}_v1`, t); else memory.set(name, t); return true; } catch (e) { return false; }
}

/** The looks to choose from: the six games of the website, or plain, which follows Owlbear Rodeo's light or dark. */
export const THEMES = ['match', 'mortal', 'vampire', 'werewolf', 'mage', 'changeling', 'wraith', 'plain'];
const SETTINGS = { dice: true, sound: true, fast: false, design: 'match', theme: 'match', sees: 'all' };
export function settings() {
  const s = { ...SETTINGS, ...load('settings', {}) };
  return { dice: s.dice !== false, sound: s.sound !== false, fast: Boolean(s.fast), design: Object.hasOwn(DESIGNS, s.design) ? s.design : 'match', theme: THEMES.includes(s.theme) ? s.theme : 'match', sees: ['all', 'gm', 'me'].includes(s.sees) ? s.sees : 'all' };
}
