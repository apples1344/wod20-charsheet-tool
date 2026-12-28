/**
 * identity.js: who the character is, and the starting pools that follow from it. No DOM.
 * Names only. What a clan, tribe or kith does stays in the books.
 */
import { startingPools } from './tools.js';
import { HUMAN_TYPES, rulesKey, noVirtues } from './human.js';
import { addonOf, typeOf, addonPools, FAMILIES, GHOUL_CLANS, INDEPENDENT } from './addons.js';
import { kithDots, noLooks, startingRenown } from './course.js';
import { FELLOWSHIPS, ON_YOUR_OWN } from './starters.js';

const same = (...names) => names.map(n => [n, n]);
const GENERATIONS = [['13th Generation', '13th, the usual start'], ...[12, 11, 10, 9, 8].map((g) => [`${g}th Generation`, `${g}th, takes ${13 - g} Background ${g === 12 ? 'dot' : 'dots'}`])];

/** The choices other numbers or powers depend on, in the order of the sheet. Each option is [what is written, what is shown]. */
export const IDENTITY = {
  mortal: [{ key: 'char_type', label: 'Type of human', options: HUMAN_TYPES.map(t => [t.key, `${t.label}: ${t.blurb.replace(/\.$/, '').toLowerCase()}`]), closed: true }],
  vampire: [
    { key: 'char_clan', label: 'Clan', options: same('Assamite', 'Assamite Sorcerer', 'Brujah', 'Followers of Set', 'Gangrel', 'Giovanni', 'Lasombra', 'Malkavian', 'Nosferatu', 'Ravnos', 'Toreador', 'Tremere', 'Tzimisce', 'Ventrue', 'Caitiff') },
    { key: 'char_gen', label: 'Generation', options: GENERATIONS }
  ],
  werewolf: [
    { key: 'char_breed', label: 'Breed', options: same('Homid', 'Metis', 'Lupus') },
    { key: 'char_auspice', label: 'Auspice', options: same('Ragabash', 'Theurge', 'Philodox', 'Galliard', 'Ahroun') },
    { key: 'char_tribe', label: 'Tribe', options: same('Black Furies', 'Bone Gnawers', 'Children of Gaia', 'Fianna', 'Get of Fenris', 'Glass Walkers', 'Red Talons', 'Shadow Lords', 'Silent Striders', 'Silver Fangs', 'Stargazers', 'Uktena', 'Wendigo') }
  ],
  mage: [{ key: 'char_affiliation', label: 'Tradition or group', options: same('Akashayana', 'Celestial Chorus', 'Cult of Ecstasy', 'Dreamspeakers', 'Euthanatoi', 'Order of Hermes', 'Society of Ether', 'Verbena', 'Virtual Adepts', 'Hollow Ones', 'Orphan', 'Iteration X', 'New World Order', 'Progenitors', 'Syndicate', 'Void Engineers') }],
  changeling: [
    { key: 'char_seeming', label: 'Seeming', options: same('Childling', 'Wilder', 'Grump') },
    { key: 'char_kith', label: 'Kith', options: same('Boggan', 'Clurichaun', 'Eshu', 'Nocker', 'Piskie', 'Pooka', 'Redcap', 'Satyr', 'Selkie', 'Arcadian Sidhe', 'Autumn Sidhe', 'Sluagh', 'Troll') }
  ]
};

/** The one question a touched human's powers depend on: whose blood, which family, tribe or fairy parent. */
const KIN = {
  Ghoul: [[INDEPENDENT, 'Independent, from anyone'], ...same(...Object.keys(GHOUL_CLANS))], Revenant: same(...Object.keys(FAMILIES)),
  Kinfolk: IDENTITY.werewolf[2].options, Kinain: IDENTITY.changeling[1].options
};
/** The choices of this character: for a human they depend on the type. */
export function identityOf(state) {
  const all = IDENTITY[state?.splat] || [], a = addonOf(state);
  if (typeOf(state) === 'Sorcerer') return [...all, { key: 'char_affiliation', label: 'Teacher', asked: true, options: [[ON_YOUR_OWN, 'Nobody: I learned alone'], ['Technocratic Union', 'The Technocracy'], ...same(...FELLOWSHIPS.map(f => f[0]))] }]; // `asked`: the step has its own question for it
  return a?.kin ? [...all, { key: 'char_kin', label: a.kin.label, ask: a.kin.ask, options: KIN[typeOf(state)] }] : all;
}

const text = (state, key) => String(state.inputs?.[`${state.splat}_${key}`] || '').trim();
const ASKED_AS = { 'Whose blood': 'donor\u2019s clan', Family: 'family', Tribe: 'tribe', Heritage: 'heritage', Teacher: 'teacher' }; // inside "Choose your ..."
export const missingIdentity = (state) => identityOf(state).filter(f => !text(state, f.key)).map(f => ASKED_AS[f.label] || f.label);

/* ---------- starting pools that follow the choices ---------- */

const dot = (state, id) => Number(state.dots?.[id]) || 0;
const rated = (state, prefix, name) => {
  const k = Object.keys(state.inputs || {}).find(x => x.startsWith(prefix) && x.endsWith('_name') && name.test(state.inputs[x]));
  return k ? dot(state, k.replace(/_name$/, '_dots')) : 0;
};

/** { id: dots } the character starts with. `like`: an earlier state whose choice between two options still counts. */
export function startingDots(state, like = null) {
  const sp = state.splat;
  if (sp === 'wraith') return { wraith_corpus_dots: 10, wraith_wp_dots: 5, wraith_pathos_sq: Math.min(10, 5 + rated(state, 'wraith_adv_0_', /^\s*memoriam/i)) };
  const options = startingPools(state)?.options || [];
  const judge = like && text(like, 'char_seeming') === text(state, 'char_seeming') ? like : state;
  const off = (o) => Object.entries(o.dots).reduce((s, [id, v]) => s + (id.endsWith('_dots') ? Math.max(0, dot(judge, id) - v) : 0), 0);
  const best = [...options].sort((a, b) => off(a) - off(b))[0];
  const out = Object.fromEntries(Object.entries(best?.dots || {}).filter(([id]) => id.endsWith('_dots')));
  const avatar = sp === 'mage' ? rated(state, 'mage_adv_1_', /avatar|genius/i) : 0;
  if (avatar) out.mage_quint_sq1 = avatar;
  if (sp === 'mortal') Object.assign(out, addonPools(state));
  if (sp === 'mage') out.mage_arete_dots = 1; // the free first dot
  if (sp === 'werewolf') Object.assign(out, startingRenown(state));
  return out;
}

/**
 * What has to change on the sheet after `prev` became `next`: pools move with the choice or Virtue they start from,
 * dots bought on top are kept, and the boxes to spend follow the rating. A number the player just set is left alone.
 */
export function follow(prev, next) {
  if (!prev || prev.splat !== next.splat) return {};
  const base = firstDots(prev, next);
  return { ...base, ...followPools(prev, { ...next, dots: { ...next.dots, ...base } }) };
}

/** Free dots that come with a choice: the first in each Virtue, and what a clan or kith does to an Attribute. */
function firstDots(prev, next) {
  const out = {}, sp = next.splat, key = rulesKey(next), typed = sp === 'vampire' || (sp === 'mortal' && text(next, 'char_type'));
  const virtues = Object.keys(next.dots || {}).filter(k => new RegExp(`^${sp}_adv_2_(conscience|self-control|courage)`).test(k));
  if (typed && !noVirtues(next)) virtues.filter(k => !dot(next, k) && !dot(prev, k)).forEach(k => { out[k] = 1; });
  // a Sorcerer, a Kinfolk and most others have neither: take away what only came with being ordinary
  if (noVirtues(next) && !noVirtues(prev) && virtues.every(k => dot(next, k) <= 1) && dot(next, 'mortal_humanity_dots') <= 2) Object.assign(out, { mortal_humanity_dots: 0, mortal_humanity_sq: 0 }, Object.fromEntries(virtues.map(k => [k, 0])));
  if (sp === 'mortal' && typeOf(prev) !== typeOf(next)) { // Potence comes with vampire blood, and leaves with it unless more was put in it
    const vitae = (st) => addonOf(st)?.power?.[0] === 'Disciplines', row = potenceRow(next);
    if (vitae(next) && !vitae(prev) && row.free) out[row.id] = 1;
    if (vitae(prev) && !vitae(next) && row.named && dot(next, row.id) === 1) out[row.id] = 0;
  }
  const was = kithDots(prev), now = kithDots(next);
  for (const a of ['dex', 'sta', 'app']) {
    const id = `${sp}_attr_${a}`, by = (now[a] || 0) - (was[a] || 0);
    if (by && dot(next, id) === dot(prev, id)) out[id] = Math.max(1, dot(next, id) + by);
  }
  const app = `${sp}_attr_app`;
  if (noLooks(next) && !noLooks(prev) && dot(next, app)) out[app] = 0;
  if (!noLooks(next) && noLooks(prev) && !dot(next, app)) out[app] = 1;
  return out;
}

/** The line that holds Potence, or the first empty one: { id, named, free }. */
export function potenceRow(state) {
  const keys = Object.keys(state.inputs || {}).filter(k => /^mortal_adv_0_\d+_name$/.test(k)).sort((a, b) => parseInt(a.split('_')[3], 10) - parseInt(b.split('_')[3], 10));
  const mine = keys.find(k => /^\s*potence\b/i.test(state.inputs[k])), open = keys.find(k => !String(state.inputs[k]).trim());
  const k = mine || open;
  return { id: k ? k.replace(/_name$/, '_dots') : '', key: k || '', named: Boolean(mine), free: !mine && Boolean(open) };
}

function followPools(prev, next) {
  const before = startingDots(prev), now = startingDots(next, prev), out = {};
  for (const [id, base] of Object.entries(now)) {
    const v = dot(next, id);
    if (v !== dot(prev, id)) continue;
    const to = v === 0 ? base : (before[id] !== undefined && before[id] !== base ? Math.min(10, base + Math.max(0, v - before[id])) : v);
    if (to !== v) out[id] = to;
  }
  if (next.splat === 'mortal') { // pools of another game leave with the type that brought them
    for (const [id, base] of Object.entries(before)) if (!(id in now) && !/_(wp|humanity)_dots$/.test(id) && dot(next, id) === base && base) out[id] = 0;
    if ('mortal_blood_dots' in now && !dot(prev, 'mortal_blood_dots') && !dot(next, 'mortal_blood_sq')) out.mortal_blood_sq = 1; // everyone starts with one (V20 p.497)
    if ('mortal_blood_dots' in before && !('mortal_blood_dots' in now)) out.mortal_blood_sq = 0;
    if ('mortal_glamour_dots' in before && !('mortal_glamour_dots' in now)) out.mortal_glamour_sq = 0;
  }
  for (const id of new Set([...Object.keys(now), ...Object.keys(before).filter(k => next.splat === 'mortal' && /_(gnosis|rage)_/.test(k)), `${next.splat}_wp_dots`])) {
    if (id === 'mortal_blood_dots') continue; // what a body can hold, not what is in it
    const sq = id.replace(/_dots$/, '_sq');
    if (sq === id || next.dots?.[sq] === undefined || /_(glory|honor|wisdom)_/.test(id)) continue; // temporary Renown starts at 0
    const to = out[id] ?? dot(next, id);
    const full = dot(prev, sq) === dot(prev, id) || dot(next, sq) === 0;
    if (to !== dot(prev, id) && dot(next, sq) === dot(prev, sq) && full) out[sq] = to;
  }
  return out;
}

/* ---------- what would stop a game ---------- */

const NEEDED = {
  mortal: [['Willpower', 'wp_dots']], vampire: [['Willpower', 'wp_dots'], ['Humanity', 'path_dots']],
  werewolf: [['Rage', 'rage_dots'], ['Gnosis', 'gnosis_dots'], ['Willpower', 'wp_dots']],
  mage: [['Arete', 'arete_dots'], ['Willpower', 'wp_dots']], changeling: [['Glamour', 'glamour_dots'], ['Willpower', 'wp_dots']],
  wraith: [['Corpus', 'corpus_dots'], ['Willpower', 'wp_dots']]
};
export const bloodOf = (state) => [1, 2, 3, 4].reduce((s, n) => s + dot(state, `vampire_blood_sq${n}`), 0);

/** Pools that are still 0 on a character about to be played. An empty Blood Pool only counts while making the character. */
export function emptyPools(state, making = false) {
  const list = (NEEDED[state.splat] || []).filter(([, id]) => !dot(state, `${state.splat}_${id}`)).map(([n]) => n);
  if (making && state.splat === 'vampire' && !bloodOf(state)) list.push('Blood');
  return list;
}

/** Writes a Generation below 13th into the Backgrounds, where its dots are paid. Changes `state`. */
export function payGeneration(state) {
  if (state.splat !== 'vampire') return;
  const need = 13 - (parseInt(text(state, 'char_gen'), 10) || 13);
  if (need < 1 || need > 5) return;
  const names = Object.keys(state.inputs).filter(k => /^vampire_adv_1_\d+_name$/.test(k)).sort((a, b) => parseInt(a.split('_')[3], 10) - parseInt(b.split('_')[3], 10));
  const row = names.find(k => /^\s*generation/i.test(state.inputs[k])) || names.find(k => !state.inputs[k].trim() && !dot(state, k.replace(/_name$/, '_dots')));
  if (!row) return;
  state.inputs[row] ||= 'Generation';
  state.dots[row.replace(/_name$/, '_dots')] = need;
}
