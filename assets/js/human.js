/**
 * human.js: the Human types (those touched by another game are in addons.js), True Faith, and the names of Paths and Phenomena.
 * Pure data and maths (no DOM). Names and page numbers only: what a power does stays in the book.
 * Pages: HH2 = Hunters Hunted II, Sorcerer = M20 Sorcerer.
 */

import { ADDONS } from './addons.js';

export const HUMAN_TYPES = [
  { key: 'Ordinary', label: 'Ordinary', blurb: 'No powers. Skill, nerve and friends.', rules: 'mortal', source: 'Hunters Hunted II p.35' },
  { key: 'Sorcerer', label: 'Sorcerer', blurb: 'Learned magic, bought as Paths and rituals.', rules: 'mortal_numina', source: 'M20 Sorcerer p.103–105' },
  { key: 'Psychic', label: 'Psychic', blurb: 'Powers of the mind, driven by Willpower.', rules: 'mortal_numina', source: 'M20 Sorcerer p.103–105' },
  { key: 'True Faith', label: 'True Faith', blurb: 'Belief strong enough to hold back monsters.', rules: 'mortal', source: 'Hunters Hunted II p.83–85' },
  ...Object.entries(ADDONS).map(([key, a]) => ({ key, label: key, blurb: a.blurb, rules: a.rules, source: a.source, from: a.from }))
];

export const humanType = (state) => {
  if (state?.splat !== 'mortal') return null;
  return HUMAN_TYPES.find(t => t.key === state.inputs?.mortal_char_type) || null;
};

/** Which rule set the creation counter and guide use. */
export const rulesKey = (state) => humanType(state)?.rules || state?.splat;
/** Kinds of human whose book gives them neither Virtues nor Humanity, only a starting Willpower. */
const NO_VIRTUES = ['mortal_numina', 'mortal_kinfolk', 'mortal_fomor', 'mortal_kinain', 'mortal_enchanted', 'mortal_consor', 'mortal_acolyte'];
export const noVirtues = (state) => NO_VIRTUES.includes(rulesKey(state));

/* [name, page] in the order of the book's own contents. */
export const PATHS = [
  ['Alchemy', 18], ['Conjuration', 20], ['Conveyance', 22], ['Divination', 23], ['Ephemera', 25], ['Enchantment', 26],
  ['Fascination', 29], ['Fortune', 30], ['Healing', 32], ['Hellfire', 33], ['Illusion', 35], ['Maelstroms', 37],
  ['Mortal Necromancy', 39], ['Necronics', 40], ['Oneiromancy', 42], ['Quintessence Manipulation', 43], ['Shadows', 45],
  ['Shapeshifting', 47], ['Starlight', 48], ['Summoning, Binding, and Warding', 49], ['Weather Control', 50]
];
export const PHENOMENA = [
  ['Animal Psychics', 54], ['Anti-Psychic', 55], ['Astral Projection', 56], ['Biocontrol', 57], ['Channeling', 58],
  ['Clairvoyance', 59], ['Cyberkinesis', 60], ['Cyberpathy', 61], ['Ectoplasmic Generation', 62], ['Mind Shields', 65],
  ['Precognition', 65], ['Psychic Healing', 66], ['Psychic Hypnosis', 67], ['Psychic Invisibility', 68],
  ['Psychic Vampirism', 69], ['Psychokinesis', 70], ['Psychometry', 72], ['Psychoportation', 73], ['Pyrokinesis', 74],
  ['Shadow', 74], ['Synergy', 75], ['Telepathy', 76]
];

/** Short labels of our own, so a player knows what to look up. */
export const FAITH_LABELS = ['', 'Repel', 'Sense', 'Clear mind', 'Steady heart', 'Dread presence'];
export const FAITH_START_MAX = 1;

const isFaithRow = (name) => /^\s*(true\s+)?faith\b/i.test(name || '');

/** True Faith can sit in its own box or, on older sheets, in a Numina row. Counts it once. */
export function faithDots(state) {
  const dots = state?.dots || {}, inputs = state?.inputs || {};
  let best = Number(dots.mortal_faith_dots) || 0;
  for (const k of Object.keys(inputs)) {
    if (/^mortal_adv_0_\d+_name$/.test(k) && isFaithRow(inputs[k])) best = Math.max(best, Number(dots[k.replace(/_name$/, '_dots')]) || 0);
  }
  return best;
}

/** Same state with True Faith only in its own box. */
export function unifyFaith(state) {
  if (state?.splat !== 'mortal') return state;
  const dots = { ...(state.dots || {}) };
  for (const [k, v] of Object.entries(state.inputs || {})) {
    if (/^mortal_adv_0_\d+_name$/.test(k) && isFaithRow(v)) dots[k.replace(/_name$/, '_dots')] = 0;
  }
  dots.mortal_faith_dots = faithDots(state);
  return { ...state, dots };
}

/** Rolls for True Faith (HH2 p.84). Each costs 1 Willpower. */
export function faithRoll(kind, faith, creatureWillpower) {
  const wp = Math.min(10, Math.max(2, Math.trunc(creatureWillpower) || 6));
  return kind === 'repel' ? { pool: faith, difficulty: wp } : { pool: faith, difficulty: 7 };
}

/** Path roll: casting Attribute + Ability, difficulty level + 4 (Sorcerer p.12). */
export function pathRoll({ attribute, ability, level }) {
  const n = Math.min(5, Math.max(1, Math.trunc(level) || 1));
  return { pool: Math.max(0, attribute) + Math.max(0, ability), difficulty: n + 4 };
}

/** Phenomenon roll: Willpower rating, difficulty level + 3 (Sorcerer p.54). */
export function psychicRoll({ willpower, level }) {
  const n = Math.min(5, Math.max(1, Math.trunc(level) || 1));
  return { pool: Math.max(0, willpower), difficulty: n + 3 };
}
/** A Phenomenon can't be rated above half of Willpower, rounded down (Sorcerer p.54). */
export const psychicCap = (willpower) => Math.floor(Math.max(0, willpower) / 2);
