/**
 * tools.js: pure helpers for the play and creation tools (no DOM, unit-tested).
 * Numbers only, with printed page references; no rules text from the books.
 */

import { rulesKey, faithDots, humanType } from './human.js';
import { addonOf, addonPools, hasVitae, hasPower, POOL_NAMES } from './addons.js';
import { WEREWOLF_FORMS } from './rules.js';

/* ---------- merging two tabs that edit the same character ---------- */

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

function mergeMap(base = {}, mine = {}, theirs = {}, blank) {
  const out = {};
  for (const k of new Set([...Object.keys(mine), ...Object.keys(theirs)])) {
    const b = base[k] ?? blank, m = mine[k] ?? blank, t = theirs[k] ?? blank;
    out[k] = same(m, b) ? t : m; // my change wins; otherwise take the other tab's value
  }
  return out;
}

/** Three-way merge of character states. `base` is what this tab last saw in storage. */
export function mergeStates(base, mine, theirs) {
  if (!base || !theirs || base.splat !== mine.splat || theirs.splat !== mine.splat) return mine;
  const out = {};
  for (const k of new Set([...Object.keys(mine), ...Object.keys(theirs)])) {
    out[k] = same(mine[k], base[k]) && theirs[k] !== undefined ? theirs[k] : mine[k];
  }
  out.inputs = mergeMap(base.inputs, mine.inputs, theirs.inputs, '');
  out.dots = mergeMap(base.dots, mine.dots, theirs.dots, 0);
  out.health = mergeMap(base.health, mine.health, theirs.health, 'empty');
  return out;
}

/** Short fingerprint of what a share link would carry (the uploaded portrait is left out). */
export function shareSignature(state) {
  const parts = [state.splat, state.isTenDotMode ? 1 : 0, state.werewolfForm || ''];
  for (const map of [state.inputs, state.dots, state.health]) {
    for (const k of Object.keys(map || {}).sort()) {
      const v = map[k];
      if (v === '' || v === 0 || v === 'empty' || String(v).startsWith('data:image')) continue;
      parts.push(k, v);
    }
  }
  const s = JSON.stringify(parts);
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return `${s.length}.${(h >>> 0).toString(36)}`;
}

/* ---------- XP log ---------- */

export const XP_LOG_MAX = 150;

export function parseXpLog(text) {
  try {
    const list = JSON.parse(text || '[]');
    if (!Array.isArray(list)) return [];
    return list.slice(0, XP_LOG_MAX)
      .filter(e => Array.isArray(e) && (e[0] === '+' || e[0] === '-') && Number.isInteger(e[1]) && e[1] > 0 && e[1] <= 999)
      .map(e => [e[0], e[1], String(e[2] ?? '').slice(0, 60)]);
  } catch (e) { return []; }
}

export function xpTotals(list) {
  const earned = list.filter(e => e[0] === '+').reduce((s, e) => s + e[1], 0);
  const spent = list.filter(e => e[0] === '-').reduce((s, e) => s + e[1], 0);
  return { earned, spent, left: earned - spent };
}

/* ---------- starting pools ---------- */

const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z]/g, '');
const find = (table, text) => {
  const t = norm(text);
  return t ? Object.keys(table).find(k => t.includes(norm(k))) : undefined;
};

const BREEDS = { Homid: 1, Metis: 3, Lupus: 5 };
const AUSPICES = { Ragabash: 1, Theurge: 2, Philodox: 3, Galliard: 4, Ahroun: 5 };
const TRIBES = {
  'Black Furies': 3, 'Bone Gnawers': 4, 'Children of Gaia': 4, Fianna: 3, Fenris: 3, 'Glass Walkers': 3,
  'Red Talons': 3, 'Shadow Lords': 3, 'Silent Striders': 3, 'Silver Fang': 3, Stargazers: 4, Uktena: 3, Wendigo: 4
};
const SEEMINGS = {
  Childling: [{ glamour: 5, wp: 4 }],
  Wilder: [{ glamour: 5, wp: 4 }, { glamour: 4, wp: 5 }],
  Grump: [{ glamour: 4, wp: 5 }]
};

const label_ = (h, w) => [h ? `Humanity ${h}` : '', w ? `Willpower ${w}` : ''].filter(Boolean).join(' · ');
/**
 * What the sheet's choices say the starting pools are.
 * @returns {null | {note:string, missing:string[], options:{label:string, dots:Object}[]}}
 */
export function startingPools(state) {
  const sp = state.splat;
  const i = state.inputs || {};
  const d = (id) => Number(state.dots?.[id]) || 0;
  const set = (label, pairs) => {
    const dots = {};
    for (const [id, v] of pairs) {
      dots[`${sp}_${id}_dots`] = v;
      dots[`${sp}_${id}_sq`] = v;
    }
    return { label, dots };
  };
  if (sp === 'werewolf') {
    const breed = find(BREEDS, i.werewolf_char_breed);
    const auspice = find(AUSPICES, i.werewolf_char_auspice);
    const tribe = find(TRIBES, i.werewolf_char_tribe);
    const pairs = [], shown = [], missing = [];
    if (auspice) { pairs.push(['rage', AUSPICES[auspice]]); shown.push(`Rage ${AUSPICES[auspice]}`); } else missing.push('Auspice');
    if (breed) { pairs.push(['gnosis', BREEDS[breed]]); shown.push(`Gnosis ${BREEDS[breed]}`); } else missing.push('Breed');
    if (tribe) { pairs.push(['wp', TRIBES[tribe]]); shown.push(`Willpower ${TRIBES[tribe]}`); } else missing.push('Tribe');
    return { note: 'Rage comes from Auspice, Gnosis from Breed, Willpower from Tribe (W20 p.112–115).', missing, options: pairs.length ? [set(shown.join(' · '), pairs)] : [] };
  }
  if (sp === 'changeling') {
    const seeming = find(SEEMINGS, i.changeling_char_seeming);
    const options = seeming ? SEEMINGS[seeming].map(o => {
      const opt = set(`Glamour ${o.glamour} · Willpower ${o.wp} · Banality 3`, [['glamour', o.glamour], ['wp', o.wp], ['banality', 3]]);
      return opt;
    }) : [];
    return { note: 'Glamour 4, Willpower 4 and Banality 3, then your Seeming adds its bonus (C20 p.148).', missing: seeming ? [] : ['Seeming (Childling, Wilder or Grump)'], options };
  }
  if (addonOf(state) && !hasVitae(state)) { // Kinfolk, fomori, kinain, the enchanted and the people around mages
    const extra = addonPools(state), dots = { mortal_wp_dots: 3, mortal_wp_sq: 3 }, shown = ['Willpower 3'];
    for (const [id, v] of Object.entries(extra)) if (v) { dots[id] = v; dots[id.replace(/_dots$/, '_sq')] = v; shown.push(`${POOL_NAMES[id.split('_')[1]]} ${v}`); }
    return { note: `Starting values (${humanType(state).source}).`, missing: [], options: [{ label: shown.join(' · '), dots }] };
  }
  if (rulesKey(state) === 'mortal_numina') {
    return { note: 'Sorcerers and psychics start with Willpower 5 (M20 Sorcerer p.104).', missing: [], options: [set('Willpower 5', [['wp', 5]])] };
  }
  if (sp === 'vampire' || sp === 'mortal') {
    const h = sp === 'vampire'
      ? d('vampire_adv_2_conscience_/_conviction') + d('vampire_adv_2_self-control_/_instinct')
      : d('mortal_adv_2_conscience') + d('mortal_adv_2_self-control');
    const courage = d(`${sp}_adv_2_courage`);
    const faith = sp === 'mortal' ? faithDots(state) : 0;
    const w = courage && Math.min(10, courage + faith);
    const missing = h && w ? [] : ['Virtues'];
    const dots = {}, blood = hasVitae(state);
    const hid = sp === 'vampire' ? 'vampire_path_dots' : 'mortal_humanity_dots';
    if (h) dots[hid] = h;
    if (sp === 'mortal' && h) dots.mortal_humanity_sq = h;
    if (w) { dots[`${sp}_wp_dots`] = w; dots[`${sp}_wp_sq`] = w; }
    if (blood && label_(h, w)) { Object.assign(dots, addonPools(state)); if (!d('mortal_blood_sq')) dots.mortal_blood_sq = 1; }
    const label = [label_(h, w), blood && label_(h, w) ? 'Blood 1' : ''].filter(Boolean).join(' · ');
    return { note: `Humanity is Conscience + Self-Control; Willpower equals Courage (${sp === 'vampire' ? 'V20 p.86' : (blood ? 'Ghouls & Revenants p.116' : 'Hunters Hunted II p.35')}).${faith ? ' True Faith adds 1 Willpower per dot (Hunters Hunted II p.84).' : ''}`, missing, options: label ? [{ label, dots }] : [] };
  }
  if (sp === 'mage') {
    const avatar = Object.keys(i).filter(k => /^mage_adv_1_\d+_name$/.test(k) && /avatar|genius/i.test(i[k]))
      .map(k => d(k.replace(/_name$/, '_dots')))[0];
    const dots = { mage_wp_dots: 5, mage_wp_sq: 5 };
    return { note: 'Mages start with Willpower 5, and Quintessence equal to the Avatar Background (M20 p.257).', missing: [], options: [{ label: `Willpower 5${avatar ? ` · then mark ${avatar} Quintessence on the wheel` : ''}`, dots }] };
  }
  return null; // Wraith: not checked against the book yet
}

/* ---------- Mage casting roll (M20 p.502–503) ---------- */

export const CASTING_KINDS = {
  coincidental: { label: 'Coincidental', add: 3, paradox: () => 'No Paradox on a success.', botch: s => s },
  vulgar: { label: 'Vulgar, no witnesses', add: 4, paradox: () => '1 Paradox on a success.', botch: s => 1 + s },
  witnessed: { label: 'Vulgar, with witnesses', add: 5, paradox: () => '1 Paradox on a success.', botch: s => 2 + 2 * s }
};

/** Willpower below Arete holds both the dice and the Spheres down (M20 p.329). Past difficulty 10 every step asks for one more success (p.503, 536). */
export function castingRoll({ sphere, kind, modifier = 0, arete = 1, willpower = 0 }) {
  const k = CASTING_KINDS[kind] || CASTING_KINDS.coincidental;
  const s = Math.min(10, Math.max(1, Math.trunc(sphere) || 1));
  const mod = Math.min(3, Math.max(-3, Math.trunc(modifier) || 0));
  const raw = s + k.add + mod, extra = Math.max(0, raw - 10), dice = Math.max(1, Math.trunc(arete) || 1), will = Math.trunc(willpower) || 0;
  return {
    pool: will ? Math.min(dice, will) : dice,
    difficulty: Math.min(10, Math.max(3, raw)), extra,
    note: `${extra ? `That is ${extra} past 10, so you need ${extra} more ${extra === 1 ? 'success' : 'successes'} than usual (M20 p.536). ` : ''}${k.paradox()} A botch gives ${k.botch(s)} Paradox.`
  };
}

/* ---------- Changeling cantrips (C20 p.194-196 and 232) ---------- */

export const PRIMARY_REALMS = ['actor', 'fae', 'nature', 'prop'];

/**
 * `realms`: { key: dots } of the Realms used; 0 is one the character lacks. `missing`: Realms not high enough for the target.
 * Both cost 1 Glamour each. `ask`: a main Realm is missing, and the book doesn't say what it counts as in the pool.
 */
export function cantripRoll({ art = 0, realms = {}, missing = 0, wyrd = false, bunk = 0, affinity = false, modifier = 0 }) {
  const main = PRIMARY_REALMS.filter(k => realms[k] > 0).sort((a, b) => realms[a] - realms[b])[0] || '';
  const lacked = Object.keys(realms).filter(k => !realms[k]);
  const gaps = Math.min(6, Math.max(0, Math.trunc(missing) || 0) + lacked.length);
  const scope = ['scene', 'time'].filter(k => k in realms).length;
  const less = Math.min(5, Math.max(0, Math.trunc(bunk) || 0)) + (affinity ? 1 : 0);
  return {
    ready: art > 0 && Boolean(main || lacked.some(k => PRIMARY_REALMS.includes(k)) || (!Object.keys(realms).length && gaps)),
    realm: main, ask: lacked.some(k => PRIMARY_REALMS.includes(k)),
    pool: art + (main ? realms[main] : 0),
    difficulty: Math.min(10, Math.max(2, 8 + scope - less + (Math.trunc(modifier) || 0))),
    glamour: (wyrd ? 1 : 0) + gaps
  };
}

/* ---------- Werewolf: changing form (W20 p.285-286) and stepping sideways (W20 p.309) ---------- */

const FORM_ORDER = ['homid', 'glabro', 'crinos', 'hispo', 'lupus'];

/** The other forms and how many successes each takes from this one, nearest first. */
export function formSteps(from) {
  const at = Math.max(0, FORM_ORDER.indexOf(from));
  return FORM_ORDER.map((form, i) => ({ form, need: Math.abs(i - at) })).filter(f => f.need).sort((a, b) => a.need - b.need);
}

export function sidewaysResult({ netSuccesses, isBotch }) {
  if (isBotch) return 'Caught in the Gauntlet. Another Garou has to pull you free.';
  if (netSuccesses < 1) return 'You stay where you are. Wait an hour before trying again.';
  return `You cross ${netSuccesses === 1 ? 'in 5 minutes' : (netSuccesses === 2 ? 'in 30 seconds' : 'at once')}.`;
}

/* ---------- extra Bruised levels ---------- */

/** Ids of one health track in order. Boxes 7 and 8 are extra Bruised levels, right after the first. */
export function healthIds(state, chimerical = false) {
  const sp = state.splat;
  const p = `${sp}_hlth_${sp === 'changeling' ? (chimerical ? 'chim_' : 'real_') : ''}`;
  return [0, 7, 8].slice(0, 1 + extraBruised(state)).concat([1, 2, 3, 4, 5, 6]).map(i => p + i);
}

export const hasHugeSize = (state) => Object.entries(state.inputs || {}).some(([k, v]) => k.startsWith(`${state.splat}_merit_`) && k.endsWith('_name') && /^\s*huge size\b/i.test(v || ''));

/** Huge Size gives one by itself; the player adds the rest. Nine levels at most (C20 p.113). A marked box never disappears. */
export function extraBruised(state) {
  const sp = state.splat;
  if (sp === 'wraith') return 0;
  const chosen = Math.min(2, Math.max(0, parseInt(state.inputs?.[`${sp}_hlth_extra`], 10) || 0));
  const marked = (i) => ['', 'real_', 'chim_'].some(t => (state.health?.[`${sp}_hlth_${t}${i}`] || 'empty') !== 'empty');
  return Math.max(Math.min(2, chosen + (hasHugeSize(state) ? 1 : 0)), marked(8) ? 2 : (marked(7) ? 1 : 0));
}

/* ---------- damage, soak and healing ---------- */

export const DAMAGE_TYPES = { bashing: 'Bashing', lethal: 'Lethal', aggravated: 'Aggravated' };
const SEVERITY = { empty: 0, bashing: 1, lethal: 2, aggravated: 3 };

/** The one situation each game line asks about before soaking. */
export const SOAK_SPECIAL = {
  vampire: 'Fire or sunlight', werewolf: 'Silver', changeling: 'Chimerical'
};
const SOAK_PAGES = {
  mortal: 'V20 p.280, 285', vampire: 'V20 p.280, 285', werewolf: 'W20 p.255–256, 291', mage: 'M20 p.406–412', changeling: 'C20 p.282, 290'
};

const armorOf = (state) => Math.max(0, parseInt(state.inputs?.[`${state.splat}_armor_rating`], 10) || 0);

/** Dice to soak with. Wound penalties never apply. Null for Wraith, whose rules were not checked. */
export function soakPool(state, type, special = false) {
  const sp = state.splat;
  if (!SOAK_PAGES[sp]) return null;
  const d = (id) => Number(state.dots?.[id]) || 0;
  let stamina = d(`${sp}_attr_sta`);
  let armor = armorOf(state);
  const parts = [];
  let note = '';
  let useStamina = type === 'bashing';
  let fortitude = 0;

  if (sp === 'vampire') {
    useStamina = type !== 'aggravated';
    for (const [k, v] of Object.entries(state.inputs || {})) {
      if (/^vampire_adv_0_\d+_name$/.test(k) && /^\s*fortitude/i.test(v)) fortitude = Math.max(fortitude, d(k.replace(/_name$/, '_dots')));
    }
    if (type === 'aggravated' && special) armor = 0;
    if (type === 'bashing') note = 'Bashing that gets past the soak is halved, rounded down.';
    if (type === 'aggravated') note = special ? 'Only Fortitude helps here.' : 'Only Fortitude and armor help here.';
  } else if (sp === 'werewolf') {
    const form = state.werewolfForm || 'homid';
    const breed = find(BREEDS, state.inputs?.werewolf_char_breed);
    const inBreedForm = healsLikeHuman(state);
    stamina += WEREWOLF_FORMS[form].sta;
    useStamina = type === 'bashing' || !inBreedForm;
    if (special && !inBreedForm) {
      return { pool: 0, difficulty: 6, parts: ['nothing'], note: 'Silver is aggravated and can\'t be soaked outside your breed form. Your Storyteller may let armor help.', pages: SOAK_PAGES[sp] };
    }
    if (!breed) note = 'Fill in Breed: in your breed form you soak only bashing with Stamina.';
    else if (inBreedForm && type !== 'bashing') note = 'In your breed form, Stamina soaks only bashing.';
    else if (breed === 'Metis' && form === 'crinos' && type !== 'bashing') note = 'Crinos is a metis\' breed form; whether Stamina soaks here is your Storyteller\'s call.';
  } else if (sp === 'changeling') {
    useStamina = type === 'bashing' || (type === 'lethal' && special);
  } else if (sp === 'mortal' && hasVitae(state)) {
    useStamina = type !== 'aggravated';
    fortitude = hasPower(state, 'Fortitude');
    if (type === 'lethal') note = 'Vampire blood lets you soak this with Stamina (Ghouls & Revenants p.42).';
  } else if (sp === 'mortal' && hasPower(state, 'Armored Skin')) {
    useStamina = type !== 'aggravated';
    if (type === 'lethal') note = 'Armored Skin lets you soak this like bashing (W20 p.430).';
  }
  const hide = sp === 'mortal' && hasPower(state, 'Armored Hide') ? 3 : 0;
  if (!useStamina && !note) note = 'Stamina doesn\'t help against this; only armor does.';

  if (useStamina) parts.push(`Stamina ${stamina}`);
  if (fortitude) parts.push(`Fortitude ${fortitude}`);
  if (hide) parts.push('Armored Hide 3');
  if (armor) parts.push(`armor ${armor}`);
  return { pool: (useStamina ? stamina : 0) + fortitude + hide + armor, difficulty: hide && !fortitude && type === 'aggravated' ? 8 : 6, parts: parts.length ? parts : ['nothing'], note, pages: SOAK_PAGES[sp] };
}

/** Homid and lupus werewolves heal like humans while in their breed form (W20 p.256). */
export function healsLikeHuman(state) {
  if (state.splat !== 'werewolf') return false;
  const breed = find(BREEDS, state.inputs?.werewolf_char_breed);
  return (breed === 'Homid' || breed === 'Lupus') && (state.werewolfForm || 'homid') === breed.toLowerCase();
}

/** What is left to mark after a soak roll. */
export function damageAfterSoak(sp, type, damage, soaked) {
  const left = Math.max(0, (Math.trunc(damage) || 0) - Math.max(0, Math.trunc(soaked) || 0));
  return sp === 'vampire' && type === 'bashing' ? Math.floor(left / 2) : left;
}

/**
 * Marks damage on a health track, worst wounds on top. Once the track is full, more bashing
 * turns an old bashing wound lethal (not for vampires, who fall into torpor).
 */
export function markDamage(sp, track, type, count) {
  const boxes = track.map(v => v || 'empty');
  const sort = () => boxes.sort((a, b) => SEVERITY[b] - SEVERITY[a]);
  sort();
  let status = '';
  for (let i = 0; i < Math.min(99, count); i++) {
    const free = boxes.indexOf('empty');
    if (free >= 0) { boxes[free] = type; sort(); continue; }
    if (sp === 'vampire') { status = type === 'aggravated' ? 'Final Death' : 'Torpor'; break; }
    const old = boxes.lastIndexOf('bashing');
    if (type === 'bashing' && old >= 0) { boxes[old] = 'lethal'; sort(); continue; }
    status = sp === 'werewolf' ? 'Past Incapacitated: death, unless Rage keeps you going' : 'Past Incapacitated: death';
    break;
  }
  if (!status && !boxes.includes('empty')) status = 'Incapacitated';
  return { boxes, status };
}

const LEVELS = ['Bruised', 'Hurt', 'Injured', 'Wounded', 'Mauled', 'Crippled', 'Incapacitated'];
const HUMAN_BASHING = ['1 hour', '1 hour', '1 hour', '1 hour', '3 hours', '6 hours', '12 hours'];
const HUMAN_LETHAL = ['1 day', '3 days', '1 week', '1 month', '2 months', '3 months', '5 months'];
const HEAL_TIMES = {
  mortal: { b: HUMAN_BASHING, l: HUMAN_LETHAL, page: 'V20 p.286' },
  mage: { b: HUMAN_BASHING, l: HUMAN_LETHAL, page: 'M20 p.406' },
  werewolf: { b: HUMAN_BASHING, l: HUMAN_LETHAL, page: 'breed form heals like a human, W20 p.256' },
  changeling: { b: HUMAN_BASHING, l: ['1 day', '3 days', '1 week', '1 month', '3 months', '3 months', '5 months'], page: 'C20 p.291' },
  chimerical: { b: ['30 minutes', '30 minutes', '1 hour', '1 hour', '1 hour', '3 hours', '6 hours'], l: ['6 hours', '12 hours', '1 day', '3 days', '5 days', '1 week', '3 weeks'], page: 'C20 p.291' }
};

/** The next wound to heal (the lowest marked box) and what it takes. */
export function nextHealing(sp, track, { chimerical = false, human = false } = {}) {
  const extra = Math.max(0, track.length - 7); // extra Bruised levels sit right after the first
  const { boxes } = markDamage(sp, track, 'bashing', 0);
  let i = -1;
  boxes.forEach((v, n) => { if (v !== 'empty') i = n; });
  if (i < 0) return null;
  const type = boxes[i];
  const agg = type === 'aggravated';
  let time, page;
  if (sp === 'vampire') {
    time = agg ? 'a full day of rest and 5 blood points' : '1 blood point';
    page = 'V20 p.285';
  } else if (sp === 'werewolf' && !human) {
    time = agg ? '1 day of rest in a form that regenerates' : '1 turn (in a fight, roll Stamina at difficulty 8 first)';
    page = 'W20 p.256';
  } else {
    const t = HEAL_TIMES[chimerical ? 'chimerical' : sp];
    if (!t) return null;
    time = (type === 'bashing' ? t.b : t.l)[Math.max(0, i - extra)];
    page = t.page;
  }
  boxes[i] = 'empty';
  return { level: LEVELS[Math.max(0, i - extra)], type, time, page, boxes };
}
