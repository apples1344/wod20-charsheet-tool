/** fight.js: the Storyteller screen's own arithmetic. No DOM. */
import { WOUND_LEVELS, WEREWOLF_FORMS } from './rules.js';
import { markDamage, healthIds } from './tools.js';

/** Quick characters. The numbers are this project's own starting points, not from any book. */
export const KINDS = [
  { key: 'ordinary', label: 'Ordinary person', blurb: 'Would rather run', dex: 2, wits: 2, attack: 3, soak: 2 },
  { key: 'tough', label: 'Tough', blurb: 'Used to a brawl', dex: 3, wits: 2, attack: 5, soak: 3 },
  { key: 'trained', label: 'Trained fighter', blurb: 'Knows what to do', dex: 3, wits: 3, attack: 7, soak: 4 },
  { key: 'monster', label: 'Something worse', blurb: 'Bring friends', dex: 4, wits: 4, attack: 9, soak: 6 }
];
const EMPTY = () => Array(7).fill('empty');
const HEALTH = ['empty', 'bashing', 'lethal', 'aggravated'];
const LINE = { mortal: 'Human', vampire: 'Vampire', werewolf: 'Werewolf', mage: 'Mage', changeling: 'Changeling', wraith: 'Wraith' };

export const quickCharacter = (kind, name) => ({ name, kind: 'npc', note: kind.label, splat: 'mortal', dex: kind.dex, wits: kind.wits, attack: kind.attack, soak: kind.soak, init: null, health: EMPTY() });

/** What the Storyteller needs from a character sheet. */
export function fromSheet(state) {
  const sp = state.splat;
  const d = (id) => Number(state.dots?.[id]) || 0;
  const form = sp === 'werewolf' ? WEREWOLF_FORMS[state.werewolfForm] || WEREWOLF_FORMS.homid : { dex: 0 };
  const extra = { vampire: 'clan', werewolf: 'tribe', mage: 'affiliation', changeling: 'kith' }[sp];
  return {
    name: (state.inputs?.[`${sp}_char_name`] || '').trim().slice(0, 60) || 'Unnamed character',
    kind: 'pc', splat: sp,
    note: [LINE[sp], (state.inputs?.[`${sp}_char_${extra}`] || '').trim().slice(0, 40)].filter(Boolean).join(', '),
    dex: d(`${sp}_attr_dex`) + form.dex, wits: d(`${sp}_attr_wit`),
    attack: 0, soak: 0, init: null,
    health: sp === 'wraith' ? EMPTY() : healthIds(state).map(id => (HEALTH.includes(state.health?.[id]) ? state.health[id] : 'empty'))
  };
}

const int = (v, lo, hi, d) => { const n = Number.parseInt(v, 10); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };

/** A safe copy of the saved screen. */
export function cleanFight(raw) {
  const list = (Array.isArray(raw?.list) ? raw.list : []).slice(0, 60).filter(p => p && typeof p.name === 'string').map(p => ({
    name: p.name.slice(0, 60), kind: p.kind === 'pc' ? 'pc' : 'npc', note: String(p.note || '').slice(0, 80), splat: LINE[p.splat] ? p.splat : 'mortal',
    dex: int(p.dex, 0, 20, 2), wits: int(p.wits, 0, 20, 2), attack: int(p.attack, 0, 50, 0), soak: int(p.soak, 0, 50, 0),
    init: p.init === null || p.init === undefined || p.init === '' ? null : int(p.init, -10, 99, null),
    health: Array.from({ length: int(p.health?.length, 7, 9, 7) }, (_, i) => (HEALTH.includes(p.health?.[i]) ? p.health[i] : 'empty'))
  }));
  return { round: int(raw?.round, 0, 999, 0), turn: int(raw?.turn, -1, list.length - 1, -1), list };
}

/** Highest first; a tie goes to the higher Dexterity + Wits. No number yet goes last. */
export const byInitiative = (a, b) => (b.init ?? -Infinity) - (a.init ?? -Infinity) || (b.dex + b.wits) - (a.dex + a.wits) || 0;

/** Wound level from the worst marked box. */
export const woundOf = (p) => {
  const n = p.health.filter(h => h !== 'empty').length;
  return WOUND_LEVELS[Math.max(0, n - 1 - (p.health.length - 7))]; // extra levels are all Bruised
};

export function hurt(p, type, n = 1) {
  const r = markDamage(p.splat, p.health, type, n);
  return { ...p, health: r.boxes, status: r.status };
}

export function heal(p) {
  const { boxes } = markDamage(p.splat, p.health, 'bashing', 0);
  const last = boxes.findLastIndex(h => h !== 'empty');
  if (last >= 0) boxes[last] = 'empty';
  return { ...p, health: boxes };
}

/** The next one who can act, and whether that starts a new turn. */
export function advance(fight) {
  const can = fight.list.map((p, i) => (woundOf(p).incapacitated || p.init === null ? -1 : i)).filter(i => i >= 0);
  if (!can.length) return { ...fight, turn: -1 };
  const next = can.find(i => i > fight.turn);
  return next === undefined ? { ...fight, turn: can[0], round: fight.round + 1 } : { ...fight, turn: next, round: Math.max(1, fight.round) };
}
