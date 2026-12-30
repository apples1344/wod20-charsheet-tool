// Quick Start: a fast, rough way to fill a new sheet. Pick a role and a style; the sheet
// places every Attribute and Ability priority dot, sets Virtues and the starting pools where
// they are fixed, and leaves the choices that make a character yours (powers, Backgrounds,
// Freebie Points, name and story) to the player.
// The roles are this project's own generic types, not archetypes or text from the books.
// Pure: no DOM access, so it can be unit-tested.
import { CREATION_LIMITS } from './rules.js';
import { rulesKey, noVirtues } from './human.js';
import { POOL_BASES } from './rules.js';

const norm = (s) => String(s).toLowerCase().replace(/[^a-z]/g, '');

/** Each role: Attribute categories by priority, Attributes within each, Ability columns by
 *  priority (0 Talents, 1 Skills, 2 Knowledges), Abilities in order of preference (names are
 *  matched on every game line; ones a line doesn't have are skipped), and Virtue order. */
export const QUICK_ROLES = [
  { key: 'bruiser', label: 'Bruiser', good: 'Fighting', blurb: 'Fists, muscle, and not backing down.',
    attr: ['physical', 'social', 'mental'], attrOrder: { physical: ['str', 'sta', 'dex'], social: ['cha', 'man', 'app'], mental: ['wit', 'per', 'int'] },
    abil: [0, 1, 2], picks: ['brawl', 'athletics', 'intimidation', 'alertness', 'primalurge', 'streetwise', 'melee', 'martialarts', 'drive', 'firearms', 'medicine', 'investigation', 'law'],
    virtues: ['courage', 'selfcontrol', 'conscience'] },
  { key: 'face', label: 'Face', good: 'Talking', blurb: 'Charm, lies and getting a yes.',
    attr: ['social', 'mental', 'physical'], attrOrder: { social: ['man', 'cha', 'app'], mental: ['wit', 'per', 'int'], physical: ['dex', 'sta', 'str'] },
    abil: [0, 1, 2], picks: ['subterfuge', 'empathy', 'persuasion', 'expression', 'leadership', 'kenning', 'etiquette', 'performance', 'drive', 'politics', 'finance', 'law', 'bureaucracy'],
    virtues: ['selfcontrol', 'conscience', 'courage'] },
  { key: 'sneak', label: 'Sneak', good: 'Sneaking', blurb: 'In and out, and nobody saw.',
    attr: ['physical', 'mental', 'social'], attrOrder: { physical: ['dex', 'sta', 'str'], mental: ['wit', 'per', 'int'], social: ['man', 'app', 'cha'] },
    abil: [1, 0, 2], picks: ['stealth', 'larceny', 'alertness', 'athletics', 'subterfuge', 'streetwise', 'drive', 'firearms', 'technology', 'computer', 'investigation', 'law'],
    virtues: ['selfcontrol', 'courage', 'conscience'] },
  { key: 'scholar', label: 'Scholar', good: 'Studying', blurb: 'Reads everything, remembers most of it.',
    attr: ['mental', 'social', 'physical'], attrOrder: { mental: ['int', 'wit', 'per'], social: ['cha', 'man', 'app'], physical: ['sta', 'dex', 'str'] },
    abil: [2, 0, 1], picks: ['academics', 'occult', 'investigation', 'science', 'enigmas', 'cosmology', 'esoterica', 'gremayre', 'rituals', 'bureaucracy', 'law', 'awareness', 'empathy', 'expression', 'research', 'meditation', 'etiquette', 'crafts'],
    virtues: ['conscience', 'selfcontrol', 'courage'] },
  { key: 'investigator', label: 'Investigator', good: 'Investigating', blurb: 'Notices, asks, follows the trail.',
    attr: ['mental', 'physical', 'social'], attrOrder: { mental: ['per', 'wit', 'int'], physical: ['dex', 'sta', 'str'], social: ['man', 'cha', 'app'] },
    abil: [2, 0, 1], picks: ['investigation', 'computer', 'law', 'medicine', 'alertness', 'streetwise', 'empathy', 'research', 'firearms', 'drive', 'stealth'],
    virtues: ['conscience', 'courage', 'selfcontrol'] },
  { key: 'survivor', label: 'Survivor', good: 'Surviving', blurb: 'Tough, wary, at home outdoors.',
    attr: ['physical', 'mental', 'social'], attrOrder: { physical: ['sta', 'dex', 'str'], mental: ['per', 'wit', 'int'], social: ['cha', 'man', 'app'] },
    abil: [1, 0, 2], picks: ['survival', 'animalken', 'stealth', 'melee', 'alertness', 'athletics', 'awareness', 'primalurge', 'brawl', 'medicine', 'occult', 'enigmas'],
    virtues: ['courage', 'selfcontrol', 'conscience'] },
  { key: 'soldier', label: 'Soldier', good: 'Weapons', blurb: 'Guns, blades and training.',
    attr: ['physical', 'mental', 'social'], attrOrder: { physical: ['dex', 'sta', 'str'], mental: ['wit', 'per', 'int'], social: ['man', 'cha', 'app'] },
    abil: [1, 0, 2], picks: ['firearms', 'melee', 'martialarts', 'drive', 'stealth', 'leadership', 'athletics', 'alertness', 'brawl', 'intimidation', 'medicine', 'technology', 'computer'],
    virtues: ['courage', 'selfcontrol', 'conscience'] },
  { key: 'mystic', label: 'Mystic', good: 'The occult', blurb: 'Senses what others miss.',
    attr: ['mental', 'social', 'physical'], attrOrder: { mental: ['per', 'wit', 'int'], social: ['cha', 'app', 'man'], physical: ['sta', 'dex', 'str'] },
    abil: [0, 2, 1], picks: ['awareness', 'empathy', 'kenning', 'primalurge', 'art', 'expression', 'alertness', 'occult', 'enigmas', 'cosmology', 'esoterica', 'gremayre', 'rituals', 'meditation', 'crafts', 'research'],
    virtues: ['conscience', 'selfcontrol', 'courage'] },
  { key: 'artist', label: 'Artist', good: 'Art', blurb: 'Makes things people feel.',
    attr: ['social', 'mental', 'physical'], attrOrder: { social: ['cha', 'app', 'man'], mental: ['per', 'wit', 'int'], physical: ['dex', 'sta', 'str'] },
    abil: [0, 1, 2], picks: ['expression', 'art', 'empathy', 'kenning', 'subterfuge', 'streetwise', 'performance', 'crafts', 'etiquette', 'academics', 'gremayre', 'politics'],
    virtues: ['conscience', 'courage', 'selfcontrol'] },
  { key: 'leader', label: 'Leader', good: 'Leading', blurb: 'People follow when they speak.',
    attr: ['social', 'mental', 'physical'], attrOrder: { social: ['cha', 'man', 'app'], mental: ['wit', 'per', 'int'], physical: ['sta', 'dex', 'str'] },
    abil: [0, 2, 1], picks: ['leadership', 'expression', 'intimidation', 'empathy', 'persuasion', 'alertness', 'politics', 'law', 'bureaucracy', 'finance', 'investigation', 'etiquette', 'firearms', 'drive'],
    virtues: ['courage', 'conscience', 'selfcontrol'] },
  { key: 'healer', label: 'Healer', good: 'Healing', blurb: 'Patches up bodies and minds.',
    attr: ['mental', 'social', 'physical'], attrOrder: { mental: ['int', 'per', 'wit'], social: ['cha', 'man', 'app'], physical: ['dex', 'sta', 'str'] },
    abil: [2, 0, 1], picks: ['medicine', 'science', 'academics', 'occult', 'investigation', 'empathy', 'awareness', 'alertness', 'kenning', 'crafts', 'drive', 'survival', 'meditation', 'animalken'],
    virtues: ['conscience', 'selfcontrol', 'courage'] },
  { key: 'tech', label: 'Tech', good: 'Machines', blurb: 'Engines, code and gadgets.',
    attr: ['mental', 'physical', 'social'], attrOrder: { mental: ['int', 'wit', 'per'], physical: ['dex', 'sta', 'str'], social: ['man', 'cha', 'app'] },
    abil: [2, 1, 0], picks: ['computer', 'science', 'technology', 'investigation', 'academics', 'crafts', 'drive', 'research', 'firearms', 'larceny', 'alertness', 'athletics'],
    virtues: ['selfcontrol', 'conscience', 'courage'] }
];

/** 'scholar+artist' as a list of known keys, the one that counts most first. */
export const keysOf = (key) => [...new Set((Array.isArray(key) ? key : String(key || '').split('+')).filter(k => QUICK_ROLES.some(r => r.key === k)))];
const blends = {};
/** Several things somebody is good at as one role. The first decides what comes first; the others colour the rest. */
export function roleOf(key) {
  const keys = keysOf(key), all = keys.map(k => QUICK_ROLES.find(r => r.key === k)), name = keys.join('+');
  if (all.length < 2) return all[0] || null;
  if (blends[name]) return blends[name];
  const [first] = all, weight = (i) => 3 / (i + 1);
  const sorted = (items, score, top) => [top, ...items.filter(x => x !== top).sort((a, b) => score(b) - score(a) || items.indexOf(a) - items.indexOf(b))];
  const sum = (f) => all.reduce((s, r, i) => s + weight(i) * f(r), 0);
  const attr = sorted(first.attr, (c) => sum(r => 2 - r.attr.indexOf(c)), first.attr[0]);
  const attrOrder = Object.fromEntries(first.attr.map((c, i) => { const score = (a) => sum(r => (3 - r.attr.indexOf(c)) ** 2 * (2 - r.attrOrder[c].indexOf(a))), l = [...first.attrOrder[c]].sort((a, b) => score(b) - score(a)); return [c, i ? l : sorted(l, score, first.attrOrder[c][0])]; }));
  const abil = sorted(first.abil, (c) => sum(r => 2 - r.abil.indexOf(c)), first.abil[0]);
  const at = {};
  all.forEach((r, i) => r.picks.forEach((p, n) => { const place = n * (1 + i * 0.4) + i * 1.3; at[p] = Math.min(at[p] ?? 99, place); }));
  return (blends[name] = { key: name, label: all.map(r => r.label).join(', '), good: all.map(r => r.good).join(', '), blurb: '', attr, attrOrder, abil, picks: Object.keys(at).sort((a, b) => at[a] - at[b]), virtues: first.virtues });
}
/** One list out of a table with a list for each key: a turn for each, the first key first. */
export function mixed(table, key) {
  const lists = keysOf(key).map(k => table[k] || []), out = [];
  for (let i = 0; i < Math.max(0, ...lists.map(l => l.length)); i += 1) for (const l of lists) if (i < l.length && !out.includes(l[i])) out.push(l[i]);
  return out;
}

export const QUICK_STYLES = [
  { key: 'generalist', label: 'Jack of all trades', blurb: 'A little of everything, mostly 1 dot.' },
  { key: 'rounded', label: 'Well-rounded', blurb: 'A mix of strong and light traits.' },
  { key: 'specialist', label: 'Specialist', blurb: 'Fewer traits, pushed higher.' }
];

// How a priority's dots are split, best trait first. Attributes start at 1 (max +4 here);
// Abilities stop at 3 with starting dots.
const ATTR_SHAPES = {
  generalist: { 7: [3, 2, 2], 6: [2, 2, 2], 5: [2, 2, 1], 4: [2, 1, 1], 3: [1, 1, 1] },
  rounded: { 7: [3, 2, 2], 6: [2, 2, 2], 5: [2, 2, 1], 4: [2, 1, 1], 3: [1, 1, 1] },
  specialist: { 7: [4, 2, 1], 6: [3, 2, 1], 5: [3, 1, 1], 4: [2, 1, 1], 3: [2, 1, 0] }
};
const ABIL_SHAPES = {
  generalist: { 11: [2, 1, 1, 1, 1, 1, 1, 1, 1, 1], 7: [1, 1, 1, 1, 1, 1, 1], 4: [1, 1, 1, 1], 13: [2, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1], 9: [2, 1, 1, 1, 1, 1, 1, 1], 5: [1, 1, 1, 1, 1] },
  rounded: { 11: [3, 2, 2, 1, 1, 1, 1], 7: [2, 2, 1, 1, 1], 4: [2, 1, 1], 13: [3, 2, 2, 2, 1, 1, 1, 1], 9: [2, 2, 2, 1, 1, 1], 5: [2, 1, 1, 1] },
  specialist: { 11: [3, 3, 3, 2], 7: [3, 3, 1], 4: [3, 1], 13: [3, 3, 3, 2, 2], 9: [3, 3, 2, 1], 5: [3, 2] }
};
// Generally useful picks to fill out a column once the role's own list runs out.
const FALLBACK = ['alertness', 'athletics', 'awareness', 'empathy', 'streetwise', 'drive', 'stealth', 'etiquette', 'crafts',
  'academics', 'investigation', 'computer', 'medicine', 'occult', 'brawl', 'firearms', 'melee', 'subterfuge', 'expression'];

/** Splits `budget` over `n` slots without ever exceeding `cap` in one slot. */
function shapeFor(table, budget, n, cap) {
  const shape = (table[budget] || []).slice(0, n).map(v => Math.min(v, cap));
  let left = budget - shape.reduce((a, b) => a + b, 0);
  while (shape.length < n) shape.push(0);
  for (let i = 0; left > 0 && i < n * cap; i++) {
    const j = i % n;
    if (shape[j] < cap) { shape[j] += 1; left -= 1; }
  }
  return shape;
}

/**
 * @param {object} opts
 * @param {string} opts.splat
 * @param {string} [opts.roleKey]
 * @param {object} [opts.role]  a ready role (suggest.js mindRole), in place of roleKey
 * @param {'generalist'|'rounded'|'specialist'} opts.style
 * @param {{0:{id:string,name:string}[],1:{id:string,name:string}[],2:{id:string,name:string}[]}} opts.abilities  the sheet's Ability rows per column, in sheet order
 * @param {string} [opts.type]  Human type (see human.js)
 * @param {string[]} [opts.virtueIds]  Virtue rows (Mortal and Vampire)
 * @returns {{dots:Object<string,number>, role:object, next:string[], notes:string[]}}
 */
export function buildQuickStart({ splat, roleKey, role: given = null, style = 'rounded', abilities, virtueIds = [], type = '' }) {
  const key = rulesKey({ splat, inputs: { mortal_char_type: type } });
  const limits = CREATION_LIMITS[key];
  const role = given || roleOf(roleKey) || QUICK_ROLES[0];
  const st = ABIL_SHAPES[style] ? style : 'rounded';
  if (!limits) throw new Error('Unknown game line: ' + splat);
  const dots = {};

  // Attributes: every Attribute starts at 1; the role's best category gets the top priority.
  const cats = { physical: ['str', 'dex', 'sta'], social: ['cha', 'man', 'app'], mental: ['per', 'int', 'wit'] };
  Object.values(cats).flat().forEach(a => { dots[`${splat}_attr_${a}`] = 1; });
  role.attr.forEach((cat, rank) => {
    const shape = shapeFor(ATTR_SHAPES[st], limits.attributes[rank], 3, 4);
    role.attrOrder[cat].forEach((a, i) => { dots[`${splat}_attr_${a}`] = 1 + shape[i]; });
  });

  // Abilities: the role's best column gets 13, then 9, then 5; no Ability above 3.
  [0, 1, 2].forEach(c => (abilities[c] || []).forEach(row => { dots[row.id] = 0; }));
  const early = (col) => { const l = (abilities[col] || []).map(r => role.picks.indexOf(norm(r.name))).filter(i => i >= 0); return l.length ? Math.min(...l) : 99; };
  (given ? [...role.abil].sort((a, b) => early(a) - early(b)) : role.abil).forEach((col, rank) => {
    const rows = abilities[col] || [];
    const byName = new Map(rows.map(r => [norm(r.name), r]));
    const ordered = [];
    const take = (name) => { const r = byName.get(name); if (r && !ordered.includes(r)) ordered.push(r); };
    role.picks.forEach(take);
    FALLBACK.forEach(take);
    rows.forEach(r => { if (!ordered.includes(r)) ordered.push(r); });
    const shape = shapeFor(ABIL_SHAPES[st], limits.abilities[rank], ordered.length, 3);
    ordered.forEach((r, i) => { dots[r.id] = shape[i] || 0; });
  });

  // Virtues (Mortal, Vampire): 1 each plus 7, split by the role's order; pools follow them.
  const notes = [];
  if (key === 'mortal_numina') {
    Object.assign(dots, { mortal_wp_dots: 5, mortal_wp_sq: 5 });
    notes.push(type === 'Sorcerer' ? 'Pick one ritual for each Path dot.' : 'A Phenomenon can\'t go above half your Willpower.');
  } else if (noVirtues({ splat, inputs: { mortal_char_type: type } })) {
    const wp = POOL_BASES[key][0].base();
    Object.assign(dots, { mortal_wp_dots: wp, mortal_wp_sq: wp });
  } else if (splat === 'mortal' || splat === 'vampire') {
    if (type === 'True Faith') notes.push('Buy your first True Faith dot with Freebie Points (7), then add 1 Willpower for it.');
    const vShape = shapeFor({ 7: [3, 2, 2], 5: [2, 2, 1] }, limits.traits.find(t => t.label === 'Virtues').limit - 3, 3, 4);
    const findV = (v) => virtueIds.find(id => norm(id.slice(id.indexOf('_adv_2_') + 7)).startsWith(v));
    role.virtues.forEach((v, i) => { const id = findV(v); if (id) dots[id] = 1 + vShape[i]; });
    const val = (v) => dots[findV(v)] || 1;
    const humanity = val('conscience') + val('selfcontrol');
    const willpower = val('courage');
    if (splat === 'mortal') { dots.mortal_humanity_dots = humanity; dots.mortal_humanity_sq = humanity; }
    else dots.vampire_path_dots = humanity;
    dots[`${splat}_wp_dots`] = willpower;
    dots[`${splat}_wp_sq`] = willpower;
    if (splat === 'vampire') notes.push('Blood Pool depends on Generation: set it on the sheet.');
  } else if (splat === 'mage') {
    Object.assign(dots, { mage_arete_dots: 1, mage_wp_dots: 5, mage_wp_sq: 5 });
  } else if (splat === 'wraith') {
    Object.assign(dots, { wraith_wp_dots: 5, wraith_wp_sq: 5, wraith_corpus_dots: 10, wraith_corpus_sq: 10, wraith_pathos_sq: 5 });
    notes.push('Pathos is 5 plus your Memoriam Background.');
  } else if (splat === 'werewolf') {
    notes.push('Rage, Gnosis and Willpower come from Breed, Auspice and Tribe: set them on the sheet.');
  } else if (splat === 'changeling') {
    notes.push('Glamour and Willpower depend on your Seeming and Kith: set them on the sheet.');
  }

  const filled = ['Virtues', 'Arete'];
  const next = limits.traits.filter(t => t.limit > 0 && !filled.includes(t.label)).map(t => `${t.label} (${t.limit})`);
  if (limits.freebies) next.push(`${limits.freebies} Freebie Points`);
  return { dots, role, next, notes };
}
