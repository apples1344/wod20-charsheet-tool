/**
 * course.js: the order each game makes a character in, and the rules a new player meets on the way. No DOM.
 * Checked against V20 p.79-86, W20 p.111-117, M20 p.250-258, C20 p.141-149, Hunters Hunted II p.35-40 and
 * M20 Sorcerer p.12, 54, 103-105. Rules are in this project's own words. Wraith: not checked, the book was not opened.
 */
import { humanType, psychicCap, faithDots, noVirtues, PATHS, PHENOMENA } from './human.js';
import { ADDONS, addonOf, typeOf, hasVitae, hasPower, powerRows, isPower, isRealm, familyOf, familyCap, donorClan, donorCap, kinTribe, heritageOf, KIN_TRIBES, KITH_REALM, FOMOR_COMMON, FOMOR_TIMES, plainName } from './addons.js';
import { CLAN_DISCIPLINES, clanOf, ownDisciplines } from './lists.js';
import { sensible } from './sense.js';
import { fellowshipOf } from './starters.js';
import { bookPath } from './names.js';
import { magicOf, abilityKey, agreements, suits, practiceOf, practices, pathFacts, effectsIn, NEEDS_AREA, bloodPath, readPaths, pathProblems, PATH_PAGE } from './paths.js';

const val = (st, id) => Number(st.dots?.[id]) || 0;
const text = (st, key) => String(st.inputs?.[`${st.splat}_${key}`] || '').trim();
const list = (a, word = 'and') => (a.length > 1 ? `${a.slice(0, -1).join(', ')} ${word} ${a[a.length - 1]}` : a[0] || '');
const named = (st, prefix) => Object.keys(st.dots).filter(k => k.startsWith(prefix) && val(st, k) > 0).map(k => ({ id: k, name: String(st.inputs?.[k.replace(/_dots$/, '_name')] ?? '').trim(), dots: val(st, k) }));

/* ---------- W20 p.113-114 ---------- */

const TRIBE_BACKGROUNDS = {
  'Bone Gnawer': { never: ['Ancestors', 'Pure Breed'], rarely: ['Resources'] },
  Fenris: { rarely: ['Contacts'] },
  'Glass Walker': { never: ['Ancestors', 'Pure Breed'], rarely: ['Mentor'] },
  'Red Talon': { never: ['Resources'], rarely: ['Allies', 'Contacts'] },
  'Shadow Lord': { rarely: ['Allies', 'Mentor'] },
  'Silent Strider': { never: ['Ancestors'], rarely: ['Resources'] },
  'Silver Fang': { needs: ['Pure Breed', 3] },
  Stargazer: { rarely: ['Allies', 'Fetish', 'Resources'] },
  Wendigo: { rarely: ['Contacts', 'Resources'] }
};
export function tribeRules(st) {
  if (st.splat !== 'werewolf') return null;
  const who = text(st, 'char_tribe'), key = Object.keys(TRIBE_BACKGROUNDS).find(k => who.toLowerCase().includes(k.toLowerCase()));
  return key ? { who, never: [], rarely: [], ...TRIBE_BACKGROUNDS[key] } : null;
}
const RENOWN = { Ragabash: null, Theurge: [0, 0, 3], Philodox: [0, 3, 0], Galliard: [2, 0, 1], Ahroun: [2, 1, 0] };
const RENOWN_IDS = ['werewolf_glory_dots', 'werewolf_honor_dots', 'werewolf_wisdom_dots'];
const auspiceOf = (st) => Object.keys(RENOWN).find(k => text(st, 'char_auspice').toLowerCase().includes(k.toLowerCase())) || '';
/** Permanent Renown an auspice starts with; {} while it is open (Ragabash spread three as they like). */
export function startingRenown(st) {
  const r = st.splat === 'werewolf' ? RENOWN[auspiceOf(st)] : null;
  return r ? Object.fromEntries(RENOWN_IDS.map((id, i) => [id, r[i]])) : {};
}

/* ---------- M20 p.251-253 ---------- */

const ANY = 'any';
const AFFINITY = [
  [/akash/i, ['mind', 'life']], [/celestial|chorus/i, ['prime', 'forces', 'spirit']], [/ecstasy|sahajiya/i, ['time', 'life', 'mind']],
  [/dreamspeak|kha.?vadi/i, ['spirit', 'forces', 'life', 'matter']], [/euthanat|chakravanti/i, ['entropy', 'life', 'spirit']], [/hermes|hermetic/i, ['forces']],
  [/ether/i, ['matter', 'forces', 'prime']], [/verbena/i, ['life', 'forces']], [/virtual|adept|mercurial/i, ['correspondence', 'forces']],
  [/iteration/i, ['forces', 'matter', 'time']], [/new world/i, ['mind', 'correspondence']], [/progenitor/i, ['life', 'prime']],
  [/syndicate/i, ['entropy', 'mind', 'prime']], [/void/i, ['spirit', 'correspondence', 'forces']],
  [/batin/i, ['correspondence', 'mind']], [/bata.?a/i, ['life', 'spirit']], [/children of knowledge|solificat/i, ['forces', 'matter', 'prime', 'entropy']],
  [/hollow|kopa|orphan/i, ANY], [/ngoma/i, ['life', 'mind', 'prime', 'spirit']], [/hippolyta/i, ['life', 'mind']],
  [/taft/i, ['forces', 'matter', 'prime', 'spirit']], [/templar/i, ['forces', 'life', 'mind', 'prime']], [/wu lung/i, ['spirit', 'forces', 'matter', 'life']]
];
const cap = (s) => s.replace(/^./, x => x.toUpperCase());
/** The Spheres one of which must hold the first dot, 'any', or null when the group is not known. */
export function affinityOf(st) {
  if (st.splat !== 'mage') return null;
  const who = `${text(st, 'char_affiliation')} ${text(st, 'char_sect')}`;
  return AFFINITY.find(([re]) => re.test(who))?.[1] || null;
}
/** The highest a Sphere can stand: Arete, and Willpower when that is lower (M20 p.329). */
export const sphereCap = (st) => { const a = Math.max(1, val(st, 'mage_arete_dots')), w = val(st, 'mage_wp_dots'); return w ? Math.min(a, w) : a; };
export const isBatini = (st) => st.splat === 'mage' && /batin/i.test(`${text(st, 'char_affiliation')} ${text(st, 'char_sect')}`);
const TECHNOCRACY = /iteration|new world|progenitor|syndicate|void|technocra|enlightened altruistic/i;
/** Backgrounds a sorcerer or psychic only gets from the Technocracy (M20 Sorcerer p.100, 104). */
const UNION_ONLY = ['Dream', 'Enhancement', 'Requisitions', 'Secret Weapons'];

/* ---------- what a clan or kith does to Attributes ---------- */

/** { attr: dots } added to the usual one free dot (C20 p.97, 103, 107, 109). A troll's come with an oath, so they are not here. */
export function kithDots(st) {
  if (st.splat !== 'changeling') return {};
  const k = text(st, 'char_kith');
  if (/pisk/i.test(k)) return { dex: 1 };
  if (/satyr/i.test(k)) return { sta: 1 };
  if (/sidhe/i.test(k)) return { app: 2 };
  return {};
}
/** Nosferatu and Samedi start with no Appearance, and none can be bought (V20 p.84). */
export const noLooks = (st) => st.splat === 'vampire' && /nosferatu|samedi/i.test(text(st, 'char_clan'));

/* ---------- the steps ---------- */

const plain = (s) => String(s || '').toLowerCase().replace(/[^a-z]/g, '');
/** A Path carries the Ability it is based on in brackets: "Fortune (Occult)", or "Alchemy (Esoterica (Alchemy))". It is part of the name, so files, links and paper keep it. */
export function pathParts(name) {
  const m = String(name || '').match(/^([^()]*?)\s*\((.+)\)\s*$/);
  const path = (m ? m[1] : String(name || '')).trim();
  return { path: bookPath(path) || path, ability: m ? m[2].trim() : '' };
}
/** Every Ability with dots: [{ name, dots }], best first. */
export const abilitiesOf = (st) => Object.keys(st.dots).filter(k => /_(custom_)?abi_/.test(k) && val(st, k) > 0)
  .map(k => ({ id: k, dots: val(st, k), name: /_custom_abi_/.test(k) ? String(st.inputs?.[k.replace(/_dots$/, '_name')] || '').trim() : k.replace(/^.*_abi_\d_/, '').replace(/_/g, ' ').replace(/\b[a-z]/g, x => x.toUpperCase()) }))
  .filter(a => a.name).sort((a, b) => b.dots - a.dots || a.name.localeCompare(b.name));
/** The Abilities people usually work magic with, for the top of a list. Any other can be chosen too. */
export const MAGIC_ABILITIES = ['Occult', 'Academics', 'Science', 'Medicine', 'Crafts', 'Expression', 'Technology', 'Computer', 'Awareness', 'Performance'];
const hedge = (st) => named(st, 'mortal_adv_0_').map(r => ({ ...r, ...pathParts(r.name) }));
/** Path dots that bring a ritual. Weather Control has none, so its dots don't ask for one (M20 Sorcerer p.50). */
export const ritualDots = (st) => hedge(st).filter(r => pathFacts(r.path).rituals).reduce((s, r) => s + r.dots, 0);
/** The Ability a Path names, whatever the book calls it: the exact name first, then the same trait under another. */
export const findAbility = (st, ability) => { const all = abilitiesOf(st); return all.find(a => plain(a.name) === plain(ability)) || (ability ? all.find(a => abilityKey(a.name) === abilityKey(ability)) : undefined); };
const ratingOf = (st, ability) => findAbility(st, ability)?.dots || 0;

const psychic = (st) => humanType(st)?.key === 'Psychic';
const sorcerer = (st) => humanType(st)?.key === 'Sorcerer';
const sum = (st, re) => Object.keys(st.dots).filter(k => re.test(k)).reduce((s, k) => s + val(st, k), 0);
/** The tools written down, each once. */
export const instrumentList = (st) => [...new Map(text(st, 'focus_instruments').split(/[,;\n]+/).map(s => s.trim()).filter(Boolean).map(s => [s.toLowerCase(), s])).values()];
/** Rituals as written: "Healing Slumber (Healing 1)" on each line. Older sheets may have only a name. */
export const ritualList = (st) => String(st.inputs?.mortal_rituals || '').replace(/\),\s*/g, ')\n').split(/[;\n]+/).map(s => s.trim()).filter(Boolean).map(line => {
  const m = line.match(/^(.*?)\s*\((.+?)\s+(\d)\)$/);
  return m ? { line, name: m[1], path: m[2], level: Number(m[3]) } : { line, name: line, path: '', level: 0 };
});
export const rituals = (st) => ritualList(st).length;
/** On paper a list on one line saves a page; names without a Path need a line of their own to stay apart. */
export const joinRituals = (lines) => lines.join(lines.every(l => /\)$/.test(l)) ? ', ' : '\n');
export const ritualLine = (name, path, level) => `${name} (${path} ${level})`;

const BACKGROUND_RULE = 'What your character has: money, friends, followers. One can take all the dots.';

/** What each book's first step asks for besides the choices the rules need. Blank ones are named, never required. */
const FIRST_STEP = {
  mortal: [['char_nature', 'Nature'], ['char_demeanor', 'Demeanor'], ['char_concept', 'Concept']], vampire: [['char_nature', 'Nature'], ['char_demeanor', 'Demeanor'], ['char_concept', 'Concept']],
  werewolf: [['char_concept', 'Concept']], mage: [['char_nature', 'Nature'], ['char_demeanor', 'Demeanor'], ['char_essence', 'Essence'], ['char_concept', 'Concept']],
  changeling: [['char_court', 'Court'], ['char_legacies', 'Legacies']], wraith: [['char_nature', 'Nature'], ['char_demeanor', 'Demeanor'], ['char_life', 'Life'], ['char_death', 'Death']]
};
/** What the first step still needs: [{ key, label, blank }]. An answer that is not one ("idk") counts as missing. */
export function personGaps(st) {
  const ask = [['char_name', 'Name'], ...FIRST_STEP[st.splat]];
  return ask.filter(([k]) => !sensible(text(st, k), k === 'char_name' ? 2 : 3)).map(([key, label]) => ({ key, label, blank: !text(st, key) }));
}
export const stillBlank = (st) => (st.splat === 'vampire' && !text(st, 'weakness_box') ? ['clan weakness'] : []);
/** What a new player should know before choosing one of these. */
const ADDON_WHO = {
  Ghoul: 'A ghoul needs vampire blood every month. Three drinks from the same vampire bind you to that one (V20 p.500).', Revenant: 'Your body makes its own vampire blood, 1 point a day. You start with fewer Virtues than most (Ghouls & Revenants p.116).',
  Kinfolk: 'Seeing a werewolf does not break your mind, and your pack family knows your name. You start with no powers (W20 p.379-383).', Fomor: 'Usually an enemy, made by corruption. Ask your Storyteller before you play one (W20 p.428).',
  Kinain: 'C20 gives no numbers for a kinain\u2019s Attributes, Abilities, Willpower or Freebies. This site uses the ones W20 has for Kinfolk: ask your Storyteller.', Enchanted: 'Every point of Glamour you spend is gone for good, and at 0 you forget it all (C20 p.462). The book gives no creation numbers, so this site uses the ones W20 has for Kinfolk: ask your Storyteller.',
  Consor: 'Knows what mages are, and is good at something they need. In the Technocracy: an extraordinary citizen (M20 p.623). 21 Freebies (Gods & Monsters p.187).', Acolyte: 'A helper with less experience: like a consor, with 15 Freebies (Gods & Monsters p.187).'
};
export const whoRule = (st) => (psychic(st) || sorcerer(st) ? 'This kind of human has no Virtues or Humanity. The book gives Willpower 5 instead (M20 Sorcerer p.104). For a hunter with a small gift, choose Ordinary and buy Numina with Freebies (Hunters Hunted II p.35).'
  : ADDON_WHO[typeOf(st)] || (/metis/i.test(text(st, 'char_breed')) ? 'A metis always has a deformity. Choose one with your Storyteller and write it under Flaws or in your notes (W20 p.74).' : ''));

/** What to know before the Abilities or Attributes are placed, because a later step depends on it. */
export function lookAhead(st, step) {
  if (sorcerer(st)) return step === 'abilities' ? 'Your magic will be based on one of these, such as Occult, Science or Medicine, and can never go above it. Put 3 dots in the one you will use.' : 'You will cast with one of these, so make at least one strong. Intelligence is a common choice.';
  if (step !== 'attributes') return '';
  if (psychic(st)) return 'Your powers use Willpower instead of these, so think of the person first.';
  if (st.splat === 'werewolf') return 'These are for your human shape. Your war form adds its own strength.';
  return '';
}

/** The steps between Abilities and Freebies: [{ key, label, groups, rule, stepper? }]. `groups` are trait groups of creation.js. */
export function course(st) {
  const backgrounds = (rule = BACKGROUND_RULE) => ({ key: 'backgrounds', label: 'Backgrounds', groups: ['Backgrounds'], rule });
  if (st.splat === 'mortal') {
    if (psychic(st)) return [
      backgrounds(),
      { key: 'willpower', label: 'Willpower', groups: [], stepper: { id: 'mortal_wp_dots', name: 'Willpower', min: 5, max: 10 }, rule: 'You start with 5. It limits your powers and is what you roll for them: no power can go above half of it, rounded down (M20 Sorcerer p.54).' },
      { key: 'powers', label: 'Powers', groups: ['Numina'], rule: `Your Willpower is ${val(st, 'mortal_wp_dots')}, so each power stops at ${psychicCap(val(st, 'mortal_wp_dots'))}. All 5 dots go in psychic Phenomena; Paths can't be mixed in (M20 Sorcerer p.104).` }
    ];
    if (sorcerer(st)) return [
      backgrounds(),
      { key: 'powers', label: 'Paths', groups: ['Numina'], rule: `A few short questions. A Path is a kind of magic, and one or two strong ones beat five weak ones (M20 Sorcerer p.12, 104).${/fenian/i.test(text(st, 'char_affiliation')) ? ' For a Fenian, Paths outside the family cost more XP later (p.85).' : ''}` }
    ];
    if (addonOf(st)) return addonCourse(st, backgrounds);
    return [backgrounds(), virtues(st, 'Hunters Hunted II p.40')];
  }
  if (st.splat === 'vampire') {
    const clan = clanOf(st), own = CLAN_DISCIPLINES[clan];
    return [
      { key: 'disciplines', label: 'Disciplines', groups: ['Disciplines'], rule: own ? `Your first 3 dots go in your clan's own: ${list(own)}. You can buy others with Freebies (V20 p.85).` : (/caitiff/i.test(text(st, 'char_clan')) ? 'You have no clan, so take any, if your Storyteller agrees (V20 p.85).' : 'Your first 3 dots go in your clan\'s own Disciplines (V20 p.85).') },
      backgrounds(), virtues(st, 'V20 p.86')
    ];
  }
  if (st.splat === 'werewolf') {
    const t = tribeRules(st), r = [];
    if (t?.needs) r.push(`${t.who} need ${t.needs[0]} at ${t.needs[1]} or more.`);
    if (t?.never.length) r.push(`${t.who} can't take ${list(t.never, 'or')}.`);
    if (t?.rarely.length) r.push(`${list(t.rarely)} ${t.rarely.length > 1 ? 'are' : 'is'} discouraged: ask your Storyteller.`);
    const a = auspiceOf(st);
    return [
      backgrounds(`What your character has: family, friends, spirits.${r.length ? ` ${r.join(' ')} (W20 p.113)` : ''}`),
      { key: 'powers', label: 'Gifts', groups: ['Gifts'], rule: 'Three level 1 Gifts: one from your breed, one from your auspice, one from your tribe (W20 p.116).' },
      { key: 'renown', label: 'Renown', groups: ['Renown'], rule: a === 'Ragabash' ? 'A Ragabash starts with 3 dots in any mix of Glory, Honor and Wisdom, and Rank 1 (W20 p.112).' : 'Your auspice sets this, so there is nothing to choose. You start at Rank 1 (W20 p.112).' }
    ];
  }
  if (st.splat === 'mage') {
    const aff = affinityOf(st), arete = Math.max(1, val(st, 'mage_arete_dots'));
    return [
      backgrounds('What your character has: money, allies, a strong Avatar. Your Avatar rating is also your starting Quintessence (M20 p.257).'),
      { key: 'focus', label: 'Focus', groups: ['Focus'], rule: 'Three questions, and no wrong answers. What your group usually picks comes first (M20 p.256).' },
      { key: 'powers', label: 'Spheres', groups: ['Spheres', 'Arete'], stepper: { id: 'mage_arete_dots', name: 'Arete', min: 1, max: 3 }, rule: `Choose Arete first: no Sphere goes above it, so yours stop at ${arete}. The first dot of Arete is free, the rest cost Freebies, and a new mage stops at 3.${Array.isArray(aff) ? ` Put your first Sphere dot in ${list(aff.map(cap), 'or')}, your group's Affinity.` : ' Your first Sphere dot is your Affinity.'}${isBatini(st) ? ' Batini never learn Entropy (p.203).' : ''} (M20 p.257)` }
    ];
  }
  if (st.splat === 'changeling') return [
    backgrounds('What your character has: money, friends, a place of their own. A noble needs the Title Background (C20 p.142).'),
    { key: 'powers', label: 'Arts and Realms', groups: ['Arts', 'Realms'], rule: 'An Art is what your magic does. A Realm is who or what it works on, so take the ones you want to affect (C20 p.143).' },
    { key: 'birthright', label: 'Birthright', groups: ['Birthright'], rule: 'Your kith decides most of this. The rest is yours to choose (C20 p.145).' }
  ];
  return [
    backgrounds(),
    { key: 'powers', label: 'Arcanoi', groups: ['Arcanoi'], rule: 'Your ghostly powers. Check the limits in your book.' },
    { key: 'passions', label: 'Passions', groups: ['Passions', 'Fetters'], rule: 'Two kinds of ties: what you still want, and what you can\'t let go of. Check the limits in your book.' }
  ];
}
/** The steps of a human touched by another game, by that game's book. */
function addonCourse(st, backgrounds) {
  const type = typeOf(st), powers = (label, groups, rule) => ({ key: 'powers', label, groups, rule });
  if (hasVitae(st)) {
    const own = ownDisciplines(st).filter(d => d !== 'Potence'), cap_ = donorCap(domitorOf(st));
    return [
      powers('Disciplines', ['Disciplines'], `Potence comes with the blood. Choose 1 more dot${type === 'Revenant' && !own.length ? ', and choose your family in Kind first: it says which come easily' : own.length ? `: ${list(own, 'or')}` : '. Celerity and Fortitude are the usual ones'}. Blood like yours carries a Discipline to ${cap_} ${cap_ === 1 ? 'dot' : 'dots'} (V20 p.499).`),
      backgrounds(type === 'Revenant' ? undefined : 'What your character has. A Domitor is the vampire who feeds you, and older ones let you learn more (Ghouls & Revenants p.122).'), virtues(st, 'Ghouls & Revenants p.116')
    ];
  }
  if (type === 'Kinfolk') {
    const t = KIN_TRIBES[kinTribe(st)], who = kinTribe(st), r = [];
    if (t?.needs) r.push(`${who} need ${t.needs[0]}.`);
    if (t?.never) r.push(`${who} can't take ${list(t.never, 'or')}.`);
    if (t?.most) r.push(`${who} stop at ${t.most[1]} in ${t.most[0]}.`);
    if (t?.note) r.push(`No ${t.note} either.`);
    return [backgrounds(`What your character has. Gifts come later, taught by a spirit or a werewolf.${r.length ? ` ${r.join(' ')} (W20 p.381)` : ''}`)];
  }
  if (type === 'Fomor') return [
    powers('Powers', ['Powers'], 'Take one of Armored Skin, Berserker or Gifted Fomor, usually Immunity to the Delirium too, and 1 to 3 that are your own. Three in all is usual, five is the most (W20 p.429).'), backgrounds('Three dots, and only Allies, Contacts or Resources (W20 p.429).')
  ];
  if (type === 'Kinain') {
    const h = heritageOf(st), arts = 1 + faerieBlood(st);
    return [
      backgrounds('What your character has. Each dot of Faerie Blood lets you learn one more Art later on (C20 p.461).'),
      powers('Arts and Realms', ['Arts', 'Realms'], `One dot of an Art, and two of Realms: ${h ? `one in ${KITH_REALM[h][0]}, your heritage's own` : 'one in your heritage\u2019s own'}, and one anywhere. You can learn ${arts} ${arts === 1 ? 'Art' : 'Arts'} in all (C20 p.460).`)
    ];
  }
  if (type === 'Enchanted') return [powers('Bestowments', ['Bestowments'], 'What your fairy friend gave you. It always helps a little, and for 1 Glamour it helps a lot. The book doesn\u2019t say how many you get, so start with one and ask your Storyteller (C20 p.462).'), backgrounds()];
  return [backgrounds(type === 'Consor' ? 'What your character has. A consor needs at least 1 dot in Mentor: the mage they work with (Gods & Monsters p.187).' : undefined)];
}
const backDots = (st, name) => named(st, 'mortal_adv_1_').find(r => r.name.toLowerCase().startsWith(name))?.dots || 0;
const domitorOf = (st) => backDots(st, 'domitor');
const faerieBlood = (st) => backDots(st, 'faerie blood');
const isArt = (r) => r.name && !isRealm(r.name);

function virtues(st, page) {
  const v = (n) => sum(st, new RegExp(`^${st.splat}_adv_2_${n}`));
  return { key: 'virtues', label: 'Virtues', groups: ['Virtues'], rule: `Conscience and Self-Control add up to your Humanity, now ${v('conscience') + v('self-control')}. Courage is your Willpower, now ${v('courage')}. The first dot in each is free (${page}).` };
}

/* ---------- what the Storyteller may change ---------- */

/** The two choices the books leave to the Storyteller that change the count: { key, label, note }. */
export const TABLE = {
  vampire: { key: 'inhuman', label: '4 Discipline dots and no Backgrounds', note: 'For less human vampires, if your Storyteller says so (V20 p.85).' },
  mortal: { key: 'expert', label: '7, 5 and 3 Attribute dots instead of 6, 4 and 3', note: 'For expert hunters, if your Storyteller says so (Hunters Hunted II p.37).' }
};
export const tableOn = (st) => Boolean(TABLE[st.splat]) && text(st, 'table') === TABLE[st.splat].key && !psychic(st) && !sorcerer(st) && !addonOf(st);
/** The starting numbers of a game as this table plays it. */
export function limitsAt(st, limits) {
  if (!limits || !tableOn(st)) return limits;
  if (st.splat === 'mortal') return { ...limits, attributes: [7, 5, 3] };
  return { ...limits, traits: limits.traits.map(t => ({ ...t, limit: { Disciplines: 4, Backgrounds: 0 }[t.label] ?? t.limit })) };
}

/* ---------- advice, which is never a rule ---------- */

/** Paths, powers of the mind or Arcanoi spread so thin that none of them does much. */
export function scattered(st) {
  const part = addonOf(st) ? '' : { mortal: 'mortal_adv_0_', wraith: 'wraith_adv_1_' }[st.splat], r = part ? named(st, part) : [];
  return r.length >= 4 && r.filter(x => x.dots >= 2).length < 2 ? r : [];
}
/** What an experienced Storyteller would point out, most important first. Nothing here is required. */
/** `soon`: while Abilities are being placed. What a later step decides (Willpower, Arete, Avatar, powers) is not a fault yet. */
export function advice(st, c, { soon = false } = {}) {
  const sp = st.splat, out = [], at = (k) => val(st, `${sp}_attr_${k}`);
  const abi = (...n) => Math.max(0, ...n.map(x => ratingOf(st, x)));
  const wp = val(st, `${sp}_wp_dots`), app = val(st, `${sp}_attr_app`);
  if (!c.attributes.started || !c.abilities.started) return out;
  const thin = soon ? [] : scattered(st);
  if (thin.length) out.push(`You have ${thin.length} powers and none of them is strong. One or two good ones work better at the table.`);
  if (!soon && sp === 'werewolf' && val(st, 'werewolf_rage_dots') > wp && wp) out.push('Your Rage is above your Willpower. Until they match, you lose dice when you deal with people (W20 p.146). Willpower costs 1 a dot.');
  if (!soon && wp && wp < 4) out.push(`Willpower ${wp} runs out fast, and it is what saves a bad roll. It costs only 1 Freebie a dot.`);
  if (!soon && sp === 'mage' && val(st, 'mage_arete_dots') < 2) out.push('With Arete 1 you roll a single die for magic. Many players buy a second dot.');
  if (!soon && sp === 'mage' && !named(st, 'mage_adv_1_').some(r => /avatar|genius/i.test(r.name))) out.push('Without the Avatar Background you start with no Quintessence.');
  if (sp === 'changeling' && !abi('Kenning')) out.push('Without Kenning it is hard to spot anything fae.');
  if (sp === 'changeling' && c.traits.find(t => t.label === 'Realms')?.spent && !val(st, 'changeling_adv_2_actor') && !val(st, 'changeling_adv_2_fae')) out.push('With no dots in Actor or Fae, your magic can\'t touch people.');
  if (sorcerer(st)) { const cast = text(st, 'cast_attr').slice(0, 3).toLowerCase(); if (cast && at(cast) && at(cast) < 3) out.push(`You cast with ${text(st, 'cast_attr')}, and it is only ${at(cast)}. A higher one makes every spell safer.`); }
  const fights = abi('Brawl', 'Melee', 'Firearms', 'Martial Arts'), hides = abi('Stealth'), talks = abi('Subterfuge', 'Expression', 'Empathy', 'Leadership', 'Intimidation', 'Etiquette', 'Persuasion', 'Streetwise');
  if (fights < 2 && hides < 2) out.push('When things turn violent you can neither fight nor hide. Two dots in one of them gives you a way out.');
  if (abi('Alertness', 'Awareness') < 1) out.push('With no Alertness, trouble will find you first.');
  if (at('dex') + abi('Athletics') < 3) out.push('You are easy to hit: dodging uses Dexterity and Athletics.');
  if (talks < 2 && app < 3) out.push('You have little to work with when a scene is about talking.');
  if (at('sta') < 2) out.push('With Stamina 1, one good hit can end the fight for you.');
  return out.slice(0, 3);
}

/* ---------- what is still wrong, by step ---------- */

const samePath = (a, b) => plain(a) === plain(b);
/** What a Sorcerer has not answered yet, in the order the step asks. */
function sorcererGaps(st, paths, dots) {
  const out = [], who = fellowshipOf(text(st, 'char_affiliation')), cast = text(st, 'cast_attr'), best = text(st, 'affinity');
  if (!val(st, `mortal_attr_${cast.slice(0, 3).toLowerCase()}`)) out.push('Choose what you cast with.');
  if (!sensible(practices(text(st, 'practice')).all)) out.push('Say how you work your magic.');
  const open = paths.filter(r => r.name && !pathParts(r.name).ability).map(r => r.name);
  if (open.length) out.push(`Choose the Ability for ${list(open)}.`);
  if (!dots) return out;
  const mine = paths.map(r => pathParts(r.name).path);
  if (!(who && !mine.some(m => who[3].includes(m)) ? who[3] : mine.filter(m => !who || who[3].includes(m))).some(p => samePath(p, best))) out.push('Choose the Path that comes easiest.');
  const all = ritualList(st), good = all.filter(r => sensible(r.name)), need = ritualDots(st);
  if (good.length < need) out.push(`${need - good.length} more ${need - good.length === 1 ? 'ritual' : 'rituals'} to choose.`);
  if (good.length < all.length && good.length >= need) out.push(`\u201c${all.find(r => !sensible(r.name)).name}\u201d is not a ritual.`);
  if (new Set(good.map(r => r.line.toLowerCase())).size < good.length) out.push('One ritual is there twice.');
  return out;
}

/* ---------- rules a sheet breaks, which a Storyteller may allow ---------- */

const SORC = 'M20 Sorcerer';
/**
 * [{ step, key, text, page, stops, start, agreed }]. `stops`: a rule of the book, so the step counts as open until it is
 * fixed or allowed; the others are only worth knowing. `start`: holds for a new character, not for one who has grown.
 */
export function warnings(st, c) {
  const out = [], yes = agreements(st);
  const add = (step, key, words, page, { stops = true, start = false } = {}) => out.push({ step, key, text: words, page, stops, start, agreed: yes.has(key) });
  const over = (label) => c?.traits.find(t => t.label === label)?.over || 0;
  const type = humanType(st)?.key;
  if (st.splat === 'vampire') {
    const own = CLAN_DISCIPLINES[clanOf(st)], rows = named(st, 'vampire_adv_0_').filter(r => sensible(r.name));
    const others = own ? rows.filter(r => !own.some(d => plain(r.name).startsWith(plain(d))) && !bloodPath(r.name)) : [];
    if (others.reduce((s, r) => s + r.dots, 0) > over('Disciplines')) add('disciplines', `clan:${plain(others[0].name)}`, `${others[0].name} is not one of your clan's three. Freebies can buy it later.`, 'V20 p.85', { start: true });
    const stray = rows.find(r => bloodPath(r.name));
    if (stray) add('disciplines', `row:${plain(stray.name)}`, `${stray.name} is a path of ${bloodPath(stray.name)}, not a Discipline. Give ${bloodPath(stray.name)} the dots and write the path under Blood magic paths.`, PATH_PAGE[bloodPath(stray.name)]);
    const paths = readPaths(text(st, 'paths'));
    for (const d of ['Thaumaturgy', 'Necromancy']) {
      const dots = Math.max(0, ...rows.filter(r => magicOf(r.name) === d).map(r => r.dots));
      if (dots) for (const p of pathProblems(paths, d, dots)) add('disciplines', p.key, p.text, PATH_PAGE[d]);
    }
  }
  if (st.splat === 'werewolf') {
    const t = tribeRules(st), has = named(st, 'werewolf_adv_0_');
    const bad = t && has.find(r => t.never.some(n => r.name.toLowerCase().startsWith(n.toLowerCase())));
    if (bad) add('backgrounds', `tribe:${plain(bad.name)}`, `${t.who} can't take ${bad.name}.`, 'W20 p.113', { start: true });
    if (t?.needs && (has.find(r => /^pure breed/i.test(r.name))?.dots || 0) < t.needs[1]) add('backgrounds', 'tribe:needs', `${t.who} need Pure Breed at 3 or more.`, 'W20 p.113', { start: true });
  }
  if (st.splat === 'mage') {
    const aff = affinityOf(st), top = sphereCap(st), arete = Math.max(1, val(st, 'mage_arete_dots'));
    if (Array.isArray(aff) && sum(st, /^mage_adv_0_/) && !aff.some(s => val(st, `mage_adv_0_${s}`))) add('powers', 'affinity', `You need at least one dot in ${list(aff.map(cap), 'or')}, your group's Affinity.`, 'M20 p.257', { start: true });
    for (const k of Object.keys(st.dots).filter(x => x.startsWith('mage_adv_0_') && val(st, x) > top)) { const s = cap(k.replace('mage_adv_0_', '')); add('powers', `sphere:${plain(s)}`, `${s} is above your ${top < arete ? 'Willpower' : 'Arete'}.`, 'M20 p.329'); }
    if (isBatini(st) && val(st, 'mage_adv_0_entropy')) add('powers', 'batini', 'Batini never learn Entropy.', 'M20 p.203');
  }
  if (addonOf(st)) addonWarnings(st, add, over);
  if (type === 'Psychic') {
    const top = psychicCap(val(st, 'mortal_wp_dots'));
    for (const r of named(st, 'mortal_adv_0_').filter(x => x.dots > top)) add('powers', `cap:${plain(r.name)}`, `${r.name || 'A power'} is above half your Willpower.`, `${SORC} p.54`);
  }
  if (type === 'Psychic' || type === 'Sorcerer') {
    const other = (type === 'Psychic' ? PATHS : PHENOMENA).map(([n]) => plain(n));
    if (hedge(st).some(r => other.includes(plain(r.path)))) add('powers', 'mixed', 'A new character takes Paths or psychic powers, not both. The other kind can come later, with XP.', `${SORC} p.104`, { start: true });
  }
  if (type === 'Sorcerer') {
    const paths = hedge(st).filter(r => r.path), who = fellowshipOf(text(st, 'char_affiliation')), cast = text(st, 'cast_attr');
    if (who && cast && !who[2].includes(cast)) add('powers', 'cast', `${who[0]} cast with ${list(who[2], 'or')}.`, `${SORC} p.${who[1]}`);
    for (const r of paths) {
      if (r.ability && r.dots > ratingOf(st, r.ability)) add('powers', `cap:${plain(r.path)}`, `${r.path} is above your ${r.ability}.`, `${SORC} p.12`);
      const how = practiceOf(text(st, 'practice'), r.path);
      if (r.ability && how && suits(how, r.ability) === false) add('powers', `practice:${plain(r.path)}`, `The book doesn't list ${r.ability} with ${how}, the way you work ${r.path}. Ask your Storyteller, or choose another Ability.`, `${SORC} p.12`, { stops: false });
    }
    const good = ritualList(st).filter(r => sensible(r.name)), levels = new Set(good.map(r => r.level));
    const high = good.find(r => r.path && r.level > (paths.find(p => samePath(p.path, r.path))?.dots || 0));
    if (high) add('powers', `ritual:${plain(high.name)}`, `${high.name} is above your ${high.path}.`, `${SORC} p.104`);
    const gap = good.every(r => r.path) && good.find(r => r.level > 1 && !levels.has(r.level - 1));
    if (gap) add('powers', 'ladder', `${gap.name} is level ${gap.level}: take a level ${gap.level - 1} ritual first.`, `${SORC} p.104`);
    if (paths.some(p => samePath(p.path, 'Enchantment')) && !['Crafts', 'Technology', 'Hypertech'].some(a => ratingOf(st, a))) add('powers', 'enchant', 'Enchantment works on an object, and somebody has to make it. You have no Crafts, Technology or Hypertech. A rare or very old object can serve too.', `${SORC} p.26-27`, { stops: false });
    if (paths.some(p => samePath(p.path, 'Weather Control'))) add('powers', 'weather', 'Weather Control has no rituals, yet each Path dot gives you one. The book doesn\u2019t say what happens then: ask your Storyteller if you may take one from another Path.', `${SORC} p.50, 104`, { stops: false });
    const effects = effectsIn(text(st, 'effects')), fire = paths.find(p => samePath(p.path, 'Hellfire'))?.dots || 0;
    if (effects.length && !fire) add('powers', 'effects', 'Special Effects belong to the Path of Hellfire, and you don\u2019t have it.', `${SORC} p.34`, { stops: false });
    const wide = fire && fire < 3 && effects.find(([n]) => NEEDS_AREA.includes(n));
    if (wide) add('powers', 'area', `${wide[0]} needs an Area of 3, so it won't work until Hellfire is at 3.`, `${SORC} p.34`, { stops: false });
  }
  return out;
}
function addonWarnings(st, add, over) {
  const type = typeOf(st), rows = powerRows(st).filter(r => sensible(r.name)), kind = ADDONS[type].power?.[0], back = named(st, 'mortal_adv_1_');
  if (kind) { // a power left over from another kind of human
    const mine = kind === 'Arts' ? ['Arts', 'Realms'] : [kind], stray = rows.find(r => !mine.some(k => isPower(k, r.name)) && (['Powers', 'Bestowments', 'Gifts', 'Realms'].some(k => isPower(k, r.name)) || (kind !== 'Disciplines' && Object.values(CLAN_DISCIPLINES).flat().includes(r.name)) || PATHS.concat(PHENOMENA).some(([n]) => plain(n) === plain(r.name) && !(kind === 'Arts' && n === 'Oneiromancy'))));
    if (stray) add('powers', `row:${plain(stray.name)}`, `${stray.name} belongs to another kind of character. Take it off, or keep it if your Storyteller agrees.`, ADDONS[type].source.split(',')[0]);
  }
  if (hasVitae(st)) {
    const own = ownDisciplines(st), others = own.length ? rows.filter(r => !['potence', ...own.map(plain)].includes(plainName(r.name))) : [], max = donorCap(domitorOf(st)), who = familyOf(st) ? 'your family\u2019s' : `one a ${donorClan(st)} donor has`;
    if (rows.length && !hasPower(st, 'Potence')) add('powers', 'potence', 'Every ghoul starts with 1 dot of Potence.', 'Ghouls & Revenants p.116', { start: true });
    if (others.reduce((s, r) => s + r.dots, 0) > over('Disciplines')) add('powers', `clan:${plain(others[0].name)}`, `${others[0].name} is not ${who}.`, 'V20 p.499', { start: true });
    for (const r of rows.filter(x => x.dots > max)) add('powers', `cap:${plain(r.name)}`, `${r.name} stops at ${max} with blood like yours. It takes a donor of the 7th Generation or lower to go higher.`, 'V20 p.499');
    const over_ = Object.keys(st.dots).find(k => familyCap(st, k) && val(st, k) > familyCap(st, k));
    if (over_) add(/_abi_/.test(over_) ? 'abilities' : 'virtues', 'family', familyOf(st) === 'Ducheski' ? 'No Talent of a Ducheski goes above 2.' : 'An Enrathi stops at Conscience 2 and Humanity 3.', `Ghouls & Revenants p.${familyOf(st) === 'Ducheski' ? 94 : 96}`);
  }
  if (type === 'Kinfolk') {
    const who = kinTribe(st), t = KIN_TRIBES[who] || {}, bad = back.find(r => (t.never || []).some(n => plainName(r.name) === plain(n))), much = t.most && back.find(r => plainName(r.name) === plain(t.most[0]) && r.dots > t.most[1]);
    if (bad) add('backgrounds', `tribe:${plain(bad.name)}`, `${who} Kinfolk can't take ${bad.name}.`, 'W20 p.381', { start: true });
    if (much) add('backgrounds', 'tribe:most', `${who} Kinfolk stop at ${t.most[1]} in ${t.most[0]}.`, 'W20 p.381', { start: true });
    if (t.needs && !back.some(r => plainName(r.name) === plain(t.needs[0]) && r.dots >= t.needs[1])) add('backgrounds', 'tribe:needs', `${who} Kinfolk need ${t.needs[0]}.`, 'W20 p.381', { start: true });
  }
  if (type === 'Fomor' && rows.length) {
    if (!FOMOR_COMMON.some(n => hasPower(st, n))) add('powers', 'common', `A fomor has at least one of ${list(FOMOR_COMMON, 'or')}.`, 'W20 p.429');
    if (hasPower(st, 'Hazardous Heave') && !hasPower(st, 'Hazardous Breath')) add('powers', 'heave', 'Hazardous Heave needs Hazardous Breath first.', 'W20 p.434');
    for (const r of rows.filter(x => isPower('Powers', x.name) && x.dots > timesOf(x.name))) add('powers', `cap:${plain(r.name)}`, `${r.name} can be taken ${timesOf(r.name) === 1 ? 'once' : `${timesOf(r.name)} times`}.`, 'W20 p.430-437');
  }
  if (type === 'Kinain') {
    const arts = rows.filter(isArt), most = 1 + faerieBlood(st), h = heritageOf(st);
    if (arts.length > most) add('powers', 'arts', `You can learn ${most} ${most === 1 ? 'Art' : 'Arts'}, and you have ${arts.length}. Faerie Blood lets you learn more.`, 'C20 p.461');
    if (h && rows.some(r => isRealm(r.name)) && !hasPower(st, KITH_REALM[h][0])) add('powers', 'heritage', `One Realm dot goes in ${KITH_REALM[h][0]}, your heritage's own.`, 'C20 p.460', { start: true });
  }
  if (type === 'Consor' && anyDots(back) && !backDots(st, 'mentor')) add('backgrounds', 'mentor', 'A consor needs at least 1 dot in Mentor.', 'M20 Gods & Monsters p.187', { start: true });
}
const anyDots = (rows) => rows.some(r => r.dots);
const timesOf = (name) => FOMOR_TIMES[Object.keys(FOMOR_TIMES).find(k => plain(k) === plainName(name))] || 1;
/** Those that hold for this sheet now: a grown character is past the rules of creation. */
export const liveWarnings = (st, c) => warnings(st, c).filter(w => !(w.start && c?.xp?.beyond));

/** { stepKey: [sentence] }: rules a sheet breaks that no count of dots shows. */
export function courseGaps(st, c) {
  const out = {}, say = (key, s) => { (out[key] ||= []).push(s); };
  for (const w of warnings(st, c)) if (w.stops && !w.agreed) say(w.step, `${w.text} (${w.page})`);
  const people = personGaps(st);
  if (people.length) { const blank = people.filter(p => p.blank).map(p => p.label), odd = people.filter(p => !p.blank).map(p => p.label); say('concept', [blank.length ? `Still needs: ${list(blank)}.` : '', odd.length ? `${list(odd)}: write a real answer, or press Suggest.` : ''].filter(Boolean).join(' ')); }
  if (st.splat === 'vampire') {
    if (clanOf(st) && !sensible(text(st, 'weakness_box'))) say('blood', 'Your clan weakness is missing.');
    else if (/\(choose which\)/.test(text(st, 'weakness_box'))) say('blood', 'Your clan weakness needs a choice.');
    const paths = readPaths(text(st, 'paths')), magic = named(st, 'vampire_adv_0_').filter(r => magicOf(r.name) && !pathParts(r.name).ability);
    const open = magic.find(r => !paths.some(p => p.of === magicOf(r.name)));
    if (open) say('disciplines', `Choose your first path of ${pathParts(open.name).path}.`);
  }
  if (st.splat === 'werewolf') {
    const gifts = named(st, 'werewolf_adv_1_').filter(r => sensible(r.name)).map(r => r.name.toLowerCase());
    if (new Set(gifts).size < gifts.length) say('powers', 'One Gift is there twice.');
    const a = auspiceOf(st), total = RENOWN_IDS.reduce((s, id) => s + val(st, id), 0);
    if (!a) say('renown', 'Choose your auspice in Who first.');
    else if (total < 3) say('renown', `${3 - total} more to place.`);
  }
  if (st.splat === 'mage') {
    const n = instrumentList(st).filter(i => sensible(i, 2)).length, miss = [!sensible(text(st, 'focus_paradigm')) && 'a belief', !sensible(text(st, 'focus_practice')) && 'a practice', n < 7 && (n ? `${7 - n} more ${n === 6 ? 'tool' : 'tools'}` : 'seven tools')].filter(Boolean);
    if (miss.length) say('focus', `Choose ${list(miss)}.`);
  }
  if (st.splat === 'changeling') {
    const miss = [!sensible(text(st, 'birthright_box')) && 'your Birthright and Frailty', /\(choose your animal\)/.test(text(st, 'birthright_box')) && 'your animal', !sensible(text(st, 'antithesis')) && 'your antithesis'].filter(Boolean);
    if (miss.length) say('birthright', `Still needs ${list(miss)}.`);
  }
  if (humanType(st)?.key === 'True Faith' && !faithDots(st)) say('freebies', 'You have no True Faith yet: the first dot costs 7.');
  if (sorcerer(st)) {
    const paths = named(st, 'mortal_adv_0_'), dots = paths.reduce((s, r) => s + r.dots, 0);
    for (const t of sorcererGaps(st, paths, dots)) say('powers', t);
  }
  for (const [key, prefix] of Object.entries({ vampire: { disciplines: 'adv_0_', backgrounds: 'adv_1_' }, werewolf: { backgrounds: 'adv_0_', powers: 'adv_1_' }, mage: { backgrounds: 'adv_1_' }, changeling: { backgrounds: 'adv_0_', powers: 'adv_1_' }, mortal: { backgrounds: 'adv_1_', powers: 'adv_0_' }, wraith: { backgrounds: 'adv_0_', powers: 'adv_1_', passions: 'adv_2_' } }[st.splat] || {})) {
    if (named(st, `${st.splat}_${prefix}`).some(r => !r.name)) say(key, 'One row has dots but no name.');
    const odd = named(st, `${st.splat}_${prefix}`).find(r => r.name && !sensible(r.name));
    if (odd) say(key, `\u201c${odd.name}\u201d is not a real name for it. Take it off, or choose from the list.`);
  }
  const [power, step] = { mortal: ['mortal_adv_0_', 'powers'], vampire: ['vampire_adv_0_', 'disciplines'], changeling: ['changeling_adv_1_', 'powers'], wraith: ['wraith_adv_1_', 'powers'] }[st.splat] || [];
  if (power) { const names = named(st, power).filter(r => r.name).map(r => plain(st.splat === 'mortal' ? pathParts(r.name).path : r.name)), twice = named(st, power).find(r => r.name && names.filter(n => n === plain(st.splat === 'mortal' ? pathParts(r.name).path : r.name)).length > 1); if (twice) say(step, `${st.splat === 'mortal' ? pathParts(twice.name).path : twice.name} is there twice.`); }
  if (typeOf(st) === 'Kinain' && heritageOf(st) && /\(choose one\)/.test(text(st, 'kin_box'))) say('powers', 'Choose your Birthright.');
  if (['vampire', 'mortal'].includes(st.splat) && !noVirtues(st)) {
    const v = Object.keys(st.dots).filter(k => k.startsWith(`${st.splat}_adv_2_`));
    if (v.some(k => val(st, k)) && v.some(k => !val(st, k))) say('virtues', 'Every Virtue has at least 1 dot.');
  }
  const loose = Object.keys(st.inputs || {}).filter(k => new RegExp(`^${st.splat}_(merit|flaw)_\\d+_cost$`).test(k) && String(st.inputs[k]).trim() && !sensible(st.inputs[k.replace(/_cost$/, '_name')]));
  const unreal = Object.keys(st.inputs || {}).some(k => new RegExp(`^${st.splat}_(merit|flaw)_\\d+_name$`).test(k) && String(st.inputs[k]).trim() && !sensible(st.inputs[k]));
  if (loose.length || unreal) say('freebies', 'A Merit or Flaw has no real name.');
  const priced = Object.keys(st.inputs || {}).find(k => new RegExp(`^${st.splat}_(merit|flaw)_\\d+_name$`).test(k) && sensible(st.inputs[k]) && !(Number.parseInt(st.inputs[k.replace(/_name$/, '_cost')], 10) >= 1));
  if (priced) say('freebies', `${st.inputs[priced].trim()} has no cost yet. The book gives one from 1 to 7.`);
  const nameless = Object.keys(st.dots).find(k => k.startsWith(`${st.splat}_custom_abi_`) && val(st, k) > 0 && !sensible(st.inputs?.[k.replace(/_dots$/, '_name')]));
  if (nameless) say('abilities', 'An Ability you added has no real name.');
  return out;
}

/**
 * The rules above for one dot: { to, note } when the rating asked for breaks one, else null.
 * `paying`: Freebies are being spent, which lifts the limits that only hold for starting dots.
 */
export function ruleLimit(st, id, want, name = '', paying = false) {
  const from = val(st, id), yes = agreements(st);
  // `key`: a rule the Storyteller may allow, the same as in warnings()
  const stop = (max, note, key = '') => (want > max && !yes.has(key) ? { to: Math.max(from, max), note, key } : null);
  if (want <= from) return null;
  if (id === 'vampire_attr_app' && noLooks(st)) return stop(0, `${text(st, 'char_clan')} have no Appearance (V20 p.84).`);
  if (id.startsWith('vampire_adv_0_') && !paying) {
    const own = CLAN_DISCIPLINES[clanOf(st)];
    if (own && name.trim() && !own.some(d => name.trim().toLowerCase().startsWith(d.toLowerCase()))) return stop(0, `Starting dots go in ${list(own, 'or')} (V20 p.85). You can buy others in the Freebies step.`, `clan:${plain(name)}`);
  }
  if (id.startsWith('werewolf_adv_0_')) {
    const t = tribeRules(st);
    if (t?.never.some(n => name.trim().toLowerCase().startsWith(n.toLowerCase()))) return stop(0, `${t.who} can't take this one (W20 p.113).`, `tribe:${plain(name)}`);
  }
  if (RENOWN_IDS.includes(id)) {
    const set = startingRenown(st), a = auspiceOf(st);
    if (id in set) return stop(set[id], `This is what every ${a} starts with. More comes in play.`);
    if (a === 'Ragabash') return stop(from + 3 - RENOWN_IDS.reduce((s, x) => s + val(st, x), 0), 'That is all 3. Lower one to move a dot.');
  }
  if (id === 'mortal_faith_dots') return stop(1, 'A new character has 1 dot of True Faith at most. Your Storyteller grants the rest (Hunters Hunted II p.83).', 'faith');
  if (/^mage_adv_0_/.test(id)) {
    const top = sphereCap(st), arete = Math.max(1, val(st, 'mage_arete_dots')), sphere = plain(id.replace('mage_adv_0_', ''));
    if (sphere === 'entropy' && isBatini(st)) return stop(0, 'Batini never learn Entropy (M20 p.203).', 'batini');
    return stop(top, top < arete ? `Your Willpower is ${top}, so no Sphere goes above ${top} (M20 p.329).` : `Your Arete is ${arete}, so no Sphere goes above ${arete} (M20 p.329). Raise Arete ${paying ? 'first' : 'above'} to go higher.`, `sphere:${sphere}`);
  }
  if (addonOf(st)) {
    const type = typeOf(st), most = familyCap(st, id);
    if (most) { const s = stop(most, familyOf(st) === 'Ducheski' ? 'No Talent of a Ducheski goes above 2 (Ghouls & Revenants p.94).' : 'An Enrathi stops at Conscience 2 and Humanity 3 (Ghouls & Revenants p.96).', 'family'); if (s) return s; }
    if (['Consor', 'Acolyte'].includes(type) && /_(custom_)?abi_|_adv_1_/.test(id)) return stop(4, 'Nothing here goes above 4 at the start (Gods & Monsters p.187).', 'four');
    if (/^mortal_adv_1_/.test(id) && type === 'Kinfolk') {
      const who = kinTribe(st), t = KIN_TRIBES[who] || {};
      if (t.never?.some(n => plain(n) === plainName(name))) return stop(0, `${who} Kinfolk can't take this one (W20 p.381).`, `tribe:${plain(name)}`);
      if (t.most && plain(t.most[0]) === plainName(name)) return stop(t.most[1], `${who} Kinfolk stop at ${t.most[1]} here (W20 p.381).`, 'tribe:most');
    }
    if (!/^mortal_adv_0_/.test(id) || !name.trim()) return null;
    if (type === 'Kinfolk') return stop(0, 'Kinfolk learn Gifts in play, for XP (W20 p.383).');
    if (hasVitae(st)) {
      const own = ownDisciplines(st), max = donorCap(domitorOf(st));
      if (!paying && own.length && !['potence', ...own.map(plain)].includes(plainName(name))) return stop(0, `Your starting dots go in Potence, ${list(own.filter(d => d !== 'Potence'), 'or')} (V20 p.499).`, `clan:${plain(name)}`);
      return stop(max, `Blood like yours carries a Discipline to ${max}. An older donor, the Domitor Background at 4 or 5, takes it higher (V20 p.499).`, `cap:${plain(name)}`);
    }
    if (type === 'Fomor') {
      const total = powerRows(st).reduce((s, r) => s + r.dots, 0), times = isPower('Powers', name) ? timesOf(name) : 5;
      if (total >= 5) return stop(from, 'Five powers is the most a new fomor has (W20 p.429).', 'many');
      return stop(times, times === 1 ? 'This one is there or not: 1 dot is all of it.' : `This one can be taken ${times} times (W20 p.430-437).`, `cap:${plain(name)}`);
    }
    if (type === 'Enchanted') return stop(1, 'A Bestowment has no levels: 1 dot is all of it (C20 p.462).');
    if (type === 'Kinain' && !isRealm(name)) {
      const others = powerRows(st).filter(r => isArt(r) && r.id !== id);
      if (!from && paying && others.length) return stop(0, 'A second Art is learned in play, for XP (C20 p.461).', 'arts');
    }
    return null;
  }
  if (/^mortal_adv_0_/.test(id)) {
    if (psychic(st)) { const max = psychicCap(val(st, 'mortal_wp_dots')); return stop(max, `Your Willpower is ${val(st, 'mortal_wp_dots')}, so ${max} is the most: half of it (M20 Sorcerer p.54). Raise Willpower to go higher.`, `cap:${plain(name)}`); }
    if (sorcerer(st) && name.trim()) {
      const { path, ability } = pathParts(name), max = ability ? ratingOf(st, ability) : 1;
      return stop(max, ability ? `${path} is based on ${ability}, and yours is ${max} (M20 Sorcerer p.12). Raise ${ability} to go higher.` : `First choose the Ability ${path} is based on, just above.`, ability ? `cap:${plain(path)}` : '');
    }
  }
  return null;
}

/** Why a Background is not on offer, or ''. For the list. */
export function backgroundNote(st, name) {
  if (typeOf(st) === 'Kinfolk') {
    const who = kinTribe(st), k = KIN_TRIBES[who] || {};
    if (k.never?.includes(name)) return `not for ${who}`;
    if (k.rarely?.includes(name)) return 'only animals, not people';
    if (k.most?.[0] === name) return `${k.most[1]} at most for your tribe`;
    if (k.needs?.[0] === name) return `your tribe needs ${k.needs[1]}`;
  }
  if (typeOf(st) === 'Consor' && name === 'Mentor') return 'a consor needs 1';
  if (['Consor', 'Acolyte'].includes(typeOf(st)) && ['Enhancement', 'Sanctum', 'Totem'].includes(name)) return 'counts double';
  if (['Consor', 'Acolyte'].includes(typeOf(st)) && UNION_ONLY.includes(name) && name !== 'Dream' && !TECHNOCRACY.test(text(st, 'char_affiliation'))) return 'if you serve the Technocracy';
  const t = tribeRules(st);
  if (t?.never.includes(name)) return `not for ${t.who}`;
  if (t?.rarely.includes(name)) return 'discouraged for your tribe';
  if (t?.needs?.[0] === name) return `your tribe needs ${t.needs[1]}`;
  if ((sorcerer(st) || psychic(st)) && UNION_ONLY.includes(name) && !TECHNOCRACY.test(text(st, 'char_affiliation'))) return sensible(text(st, 'char_affiliation')) ? 'Technocracy only' : 'if you serve the Technocracy';
  if (st.splat === 'mage' && ['Requisitions', 'Secret Weapons'].includes(name) && text(st, 'char_affiliation') && !TECHNOCRACY.test(text(st, 'char_affiliation'))) return 'Technocracy only';
  if (st.splat === 'mage' && ['Enhancement', 'Sanctum', 'Totem'].includes(name)) return 'counts double';
  return '';
}
export const blockedNote = (note) => /^not for|only$/.test(note);
