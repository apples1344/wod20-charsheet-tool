/**
 * suggest.js: "Suits you". Up to three ideas for the step that is open, each with the reason it is there. No DOM.
 * It reads who the character is and what they have so far. It never picks, hides or limits anything, it leaves out what a
 * clan, tribe or society can't take, and with no real reason it says nothing.
 * Where the dice don't favor one power over another (Paths, Phenomena, Spheres, Arts), it doesn't pretend that they do.
 * Names, traits and pages only. What a power does and how it is rolled in full stays in the book.
 */
import { CLAN_DISCIPLINES, LISTS, choices, clanOf, giftSources, giftNames, rowsOn, rowFor, setRow } from './lists.js';
import { abilitiesOf, affinityOf, backgroundNote, blockedNote, isBatini, pathParts, tribeRules } from './course.js';
import { computeCreation } from './creation.js';
import { startingLimit } from './starting.js';
import { humanType, rulesKey } from './human.js';
import { QUICK_ROLES } from './quickstart.js';
import { FELLOWSHIPS, fellowshipOf } from './starters.js';
import { PRACTICE_ABILITIES, suits } from './paths.js';

const plain = (s) => String(s || '').toLowerCase().replace(/[^a-z]/g, '');
const val = (st, id) => Number(st.dots?.[id]) || 0;
const text = (st, key) => String(st.inputs?.[`${st.splat}_${key}`] || '').trim();
const split = (s) => s.split(',').map(x => x.trim()).filter(Boolean);
const list = (a) => (a.length > 1 ? `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}` : a[0] || '');
const an = (word) => `${/^[aeiou]/i.test(word) ? 'an' : 'a'} ${word}`;

export const ATTRIBUTES = { Strength: 'str', Dexterity: 'dex', Stamina: 'sta', Charisma: 'cha', Manipulation: 'man', Appearance: 'app', Perception: 'per', Intelligence: 'int', Wits: 'wit' };
const GROUPS = { Physical: ['Strength', 'Dexterity', 'Stamina'], Social: ['Charisma', 'Manipulation', 'Appearance'], Mental: ['Perception', 'Intelligence', 'Wits'] };
const attr = (st, name) => val(st, `${st.splat}_attr_${ATTRIBUTES[name]}`);

/* ---------- what a power leans on: "Attribute + Ability", one or the other ---------- */

const pairs = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v.split('; ').map(p => p.split('+').map(x => x.trim()))]));
/** Levels 1 to 3 (V20 p.128-247). */
const DISCIPLINE = pairs({
  Animalism: 'Manipulation + Animal Ken; Charisma + Survival', 'Assamite Sorcery': 'Intelligence + Occult', Auspex: 'Perception + Awareness; Perception + Empathy', Celerity: 'Dexterity +', Chimerstry: 'Manipulation + Subterfuge', Dementation: 'Charisma + Empathy; Manipulation + Subterfuge',
  Dominate: 'Manipulation + Intimidation; Manipulation + Leadership; Wits + Subterfuge', Fortitude: 'Stamina +', Necromancy: 'Perception + Occult; Manipulation + Occult', Obfuscate: 'Wits + Stealth; Manipulation + Performance', Obtenebration: 'Manipulation + Occult',
  Potence: 'Strength + Brawl', Presence: 'Charisma + Performance; Charisma + Intimidation; Appearance + Empathy', Protean: 'Dexterity + Brawl', Quietus: 'Dexterity + Melee', Serpentis: 'Stamina +', Thaumaturgy: 'Intelligence + Occult', Vicissitude: 'Intelligence + Medicine; Dexterity + Medicine'
});
/** Level 1 Gifts that lean on a trait (W20 p.152-200). The others work for everybody alike. */
const GIFT = pairs({
  'Apecraft’s Blessings': 'Wits + Crafts', 'City Running': '+ Athletics', Persuasion: 'Charisma + Subterfuge', 'Rat Head': 'Dexterity + Athletics', 'Sense Wyrm': 'Perception + Occult', Shed: 'Dexterity + Primal-Urge', 'Hare’s Leap': 'Strength + Athletics',
  'Heightened Senses': 'Perception + Primal-Urge', 'Sense Prey': 'Perception + Primal-Urge', 'Predator’s Arsenal': '+ Brawl', 'Prey Mind': 'Wits + Primal-Urge', 'Blur of the Milky Eye': 'Manipulation + Stealth', 'Infectious Laughter': 'Manipulation + Expression',
  'Liar’s Face': 'Charisma + Subterfuge', 'Mother’s Touch': 'Intelligence + Empathy', 'Spirit Snare': 'Intelligence + Occult', 'Scent of the True Form': 'Perception + Primal-Urge', 'Truth of Gaia': 'Intelligence + Empathy', 'Call of the Wyld': 'Stamina + Empathy',
  Mindspeak: 'Manipulation + Expression', 'Pack Tactics': '+ Leadership', 'Razor Claws': '+ Brawl', 'Spur Claws': '+ Brawl', 'Man’s Skin': 'Charisma + Subterfuge', Cooking: 'Wits + Survival', 'Desperate Strength': 'Strength +', 'Scent of Sweet Honey': 'Wits + Subterfuge',
  'Trash is Treasure': 'Wits + Crafts', 'Brother’s Scent': 'Appearance + Empathy', 'Faerie Light': 'Wits + Enigmas', 'Visage of Fenris': 'Charisma + Intimidation', 'Control Simple Machine': 'Manipulation + Crafts', 'Plug and Play': '+ Computer', 'Trick Shot': '+ Firearms',
  'Eye of the Hunter': 'Perception + Primal-Urge', 'Hidden Killer': 'Intelligence + Larceny', 'Wolf at the Door': 'Charisma + Primal-Urge', 'Fatal Flaw': 'Perception + Empathy', 'Shadow Weaving': 'Dexterity + Occult', Silence: 'Dexterity + Stealth', 'Visions of Duat': 'Perception + Occult',
  'Eye of the Falcon': 'Perception +', 'Falcon’s Grasp': 'Strength + Brawl', 'Sense Magic': 'Perception + Enigmas'
});
/** Hunters Hunted II p.72-82. */
const HUNTER = pairs({
  'Path of Curses': 'Manipulation + Intimidation', 'Path of Divination': 'Perception + Occult', 'Path of Healing': 'Manipulation + Medicine', 'Astral Projection': 'Perception + Awareness', Cyberkinesis: 'Manipulation + Technology', Psychometry: 'Perception + Empathy', Pyrokinesis: 'Manipulation + Awareness', Telekinesis: 'Wits + Awareness'
});

/** { score, why } of somebody's dots for one power, or null when nothing speaks for it. */
export function lean(st, options) {
  if (!options) return null;
  const all = abilitiesOf(st), rating = (n) => all.find(a => plain(a.name) === plain(n))?.dots || 0;
  const best = options.map(([a, b]) => {
    const x = a ? attr(st, a) : 0, y = b ? rating(b) : 0, good = [x >= 3 ? a : '', y >= 2 ? b : ''].filter(Boolean);
    return { score: a && b ? x + y : (a ? x + 1 : y + 2), good };
  }).filter(o => o.good.length).sort((p, q) => q.good.length - p.good.length || q.score - p.score)[0];
  return best ? { score: best.score + best.good.length, why: `you are good at ${list(best.good)}` } : null;
}

/* ---------- what a clan or tribe is like, as its own page in the book says ---------- */

/** [page, Attributes or groups, Abilities, Backgrounds] */
const CLAN = {
  Assamite: [49, 'Physical', '', ''], 'Assamite Sorcerer': [434, '', '', ''], Brujah: [51, 'Physical', '', 'Contacts, Allies, Herd'], 'Followers of Set': [53, 'Social, Mental', '', 'Influence, Contacts, Allies, Resources'], Gangrel: [55, 'Physical', '', ''], Giovanni: [57, 'Social, Mental', '', 'Resources, Influence'],
  Lasombra: [59, 'Mental, Social', '', ''], Malkavian: [61, 'Mental', '', ''], Nosferatu: [63, 'Physical, Mental', '', 'Contacts, Allies, Mentor'], Ravnos: [65, 'Physical, Social', '', 'Domain, Contacts, Resources, Allies'], Toreador: [67, 'Social', '', 'Resources, Contacts, Domain, Retainers'],
  Tremere: [69, 'Mental', '', 'Mentor, Status, Retainers'], Tzimisce: [71, 'Physical, Mental', '', 'Retainers, Domain, Mentor, Allies'], Ventrue: [73, 'Social, Mental', '', 'Resources, Herd, Status']
};
const TRIBE = {
  'Black Furies': [81, '', 'Brawl, Melee, Survival, Occult, Rituals', ''], 'Bone Gnawers': [83, 'Stamina, Wits, Manipulation', 'Survival', ''], 'Children of Gaia': [85, 'Social', 'Empathy, Leadership, Streetwise, Performance, Etiquette', ''], Fianna: [87, 'Social', 'Performance', ''],
  'Get of Fenris': [89, '', 'Brawl, Melee, Survival', ''], 'Glass Walkers': [91, '', 'Computer, Drive, Firearms', 'Resources'], 'Red Talons': [93, 'Physical, Perception', 'Survival, Brawl, Primal-Urge, Animal Ken, Intimidation', ''], 'Shadow Lords': [95, 'Mental, Manipulation', 'Subterfuge', ''],
  'Silent Striders': [97, 'Stamina, Dexterity', '', ''], 'Silver Fangs': [99, 'Social', 'Leadership', ''], Stargazers: [101, 'Mental', '', 'Mentor'], Uktena: [103, 'Mental', 'Occult', 'Rites, Fetish'], Wendigo: [105, 'Physical', 'Survival', '']
};
function kin(st) {
  const name = st.splat === 'vampire' ? clanOf(st) : (st.splat === 'werewolf' ? Object.keys(TRIBE).find(t => plain(text(st, 'char_tribe')) === plain(t)) : '');
  const row = (st.splat === 'vampire' ? CLAN : TRIBE)[name];
  if (!row) return null;
  const [page, a, b, c] = row, one = `${st.splat === 'vampire' ? 'V20' : 'W20'} p.${page}`;
  return { why: `common among ${/s$|^Get|^Fianna$|^Uktena$|^Wendigo$/.test(name) ? `the ${name}`.replace('the Get', 'the Get') : `the ${name}`} (${one})`, attrs: split(a), abis: split(b), backs: split(c) };
}
/** A kith's own Realm is 1 easier (C20 p.89-113). */
const REALM = { Boggan: ['Actor', 89], Clurichaun: ['Actor', 91], Eshu: ['Scene', 93], Nocker: ['Prop', 95], Piskie: ['Actor', 97], Pooka: ['Nature', 99], Redcap: ['Nature', 101], Satyr: ['Fae', 103], Selkie: ['Nature', 105], 'Arcadian Sidhe': ['Time', 107], 'Autumn Sidhe': ['Fae', 109], Sluagh: ['Prop', 111], Troll: ['Fae', 113] };

/* ---------- who somebody is: the type they chose, their job, or what their dots look like ---------- */

/** [words in the concept, type, Abilities, Backgrounds]. This project's own. */
const JOBS = [
  [/journalist|reporter|blogger|photographer/i, 'investigator', 'Investigation, Subterfuge, Expression', 'Contacts, Fame'], [/detective|police|\bcop\b|sheriff|inspector|private eye/i, 'investigator', 'Investigation, Firearms, Law', 'Contacts, Backup, Allies'],
  [/doctor|nurse|medic\b|paramedic|surgeon|vet\b|midwife|healer/i, 'healer', 'Medicine, Science, Empathy', 'Contacts, Resources'], [/soldier|marine|veteran|guard|mercenary|sniper/i, 'soldier', 'Firearms, Alertness, Melee', 'Allies, Backup, Contacts'],
  [/thief|burglar|smuggler|spy|assassin|pickpocket/i, 'sneak', 'Stealth, Larceny, Alertness', 'Contacts, Alternate Identity'], [/hacker|programmer|developer|engineer|mechanic|technician|inventor/i, 'tech', 'Computer, Crafts, Technology, Science', 'Resources, Contacts'],
  [/professor|teacher|student|scholar|librarian|historian|scientist|researcher|archaeologist/i, 'scholar', 'Academics, Science, Occult', 'Library, Mentor, Contacts'], [/singer|musician|artist|painter|dancer|actor|actress|poet|writer|sculptor|bard/i, 'artist', 'Expression, Performance, Art', 'Fame, Contacts, Dreamers'],
  [/priest|nun\b|monk|pastor|preacher|cultist|prophet/i, 'mystic', 'Occult, Empathy, Expression', 'Allies, Mentor'], [/fortune.?teller|medium|witch|occultist|mystic|shaman/i, 'mystic', 'Occult, Awareness, Empathy', 'Mentor, Contacts'],
  [/farmer|ranger|trapper|sailor|fisherman|drifter|homeless|scavenger/i, 'survivor', 'Survival, Animal Ken, Alertness', 'Allies, Contacts'], [/lawyer|judge|diplomat|politician|con ?artist|gambler|salesman|bartender/i, 'face', 'Subterfuge, Etiquette, Law', 'Contacts, Influence, Resources'],
  [/manager|\bceo\b|banker|captain|mayor|noble|boss/i, 'leader', 'Leadership, Politics, Finance', 'Resources, Influence, Retainers'], [/boxer|bouncer|thug|brawler|gangster|fighter|wrestler|biker/i, 'bruiser', 'Brawl, Intimidation, Streetwise', 'Contacts, Allies'], [/driver|courier|pilot|racer/i, 'sneak', 'Drive, Streetwise, Alertness', 'Contacts, Resources']
];
export function jobOf(st) {
  const said = `${text(st, 'char_concept')} ${text(st, 'char_occupation')} ${text(st, 'char_life')}`;
  for (const [re, role, abis, backs] of JOBS) { const m = re.exec(said); if (m) return { word: m[0].toLowerCase().replace('ceo', 'CEO'), role, abis: split(abis), backs: split(backs) }; }
  return null;
}
/** What the dots look like, once enough of them are placed to say so. */
function looksLike(st) {
  const c = computeCreation(st);
  if (!c?.attributes.started || !c.abilities.started || c.abilities.left > 6) return '';
  const l = abilitiesOf(st), score = (r) => r.attr.reduce((s, g, i) => s + r.attrOrder[g].reduce((t, a, j) => t + Math.max(0, val(st, `${st.splat}_attr_${a}`) - 1) * (3 - i) * (3 - j), 0) / 3, 0) + r.picks.slice(0, 6).reduce((s, p, i) => s + (l.find(a => plain(a.name) === p)?.dots || 0) * (6 - i), 0);
  return [...QUICK_ROLES].map(r => [r, score(r)]).sort((a, b) => b[1] - a[1])[0][0].key;
}
/** { key, why }: the chosen type first, then the job, then the dots. */
export function kindOf(st, role = '') {
  const label = (k) => QUICK_ROLES.find(r => r.key === k)?.label;
  if (label(role)) return { key: role, why: `fits ${an(label(role))}` };
  const job = jobOf(st);
  if (job) return { key: job.role, why: `fits ${an(job.word)}` };
  const like = looksLike(st);
  return like ? { key: like, why: `your dots look like ${an(label(like))}` } : null;
}

const byRole = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, split(v.replace('Summoning, Binding, and Warding', 'Summoning')).map(x => (x === 'Summoning' ? 'Summoning, Binding, and Warding' : x))]));
const PATHS = byRole({ healer: 'Healing, Alchemy', bruiser: 'Hellfire, Shapeshifting', soldier: 'Hellfire, Conjuration', sneak: 'Illusion, Shadows, Conveyance', face: 'Fascination, Illusion', leader: 'Fascination, Fortune', investigator: 'Divination, Ephemera', mystic: 'Divination, Ephemera, Oneiromancy', tech: 'Enchantment, Conjuration, Necronics', artist: 'Illusion, Fascination', scholar: 'Alchemy, Summoning, Binding, and Warding, Fortune', survivor: 'Healing, Weather Control' });
const PHENOMENA = byRole({ healer: 'Psychic Healing, Biocontrol', bruiser: 'Psychokinesis, Biocontrol', soldier: 'Pyrokinesis, Precognition', sneak: 'Psychic Invisibility, Psychoportation', face: 'Psychic Hypnosis, Telepathy', leader: 'Telepathy, Psychic Hypnosis', investigator: 'Psychometry, Clairvoyance', mystic: 'Precognition, Clairvoyance', tech: 'Cyberkinesis, Psychokinesis', artist: 'Telepathy, Psychometry', scholar: 'Clairvoyance, Psychometry', survivor: 'Biocontrol, Precognition' });
const SPHERES = byRole({ healer: 'Life, Mind', bruiser: 'Forces, Life', soldier: 'Forces, Matter', sneak: 'Correspondence, Mind, Entropy', face: 'Mind, Entropy', leader: 'Mind, Entropy', investigator: 'Correspondence, Time, Mind', mystic: 'Spirit, Time', tech: 'Matter, Forces, Correspondence', artist: 'Mind, Prime', scholar: 'Prime, Matter', survivor: 'Life, Spirit' });
const ARTS = byRole({ healer: 'Primal, Spring', bruiser: 'Dragon’s Ire, Primal', soldier: 'Dragon’s Ire, Pyretics', sneak: 'Legerdemain, Wayfare, Chicanery', face: 'Chicanery, Sovereign', leader: 'Sovereign, Contract', investigator: 'Soothsay, Chronos', mystic: 'Soothsay, Oneiromancy', tech: 'Legerdemain, Naming', artist: 'Chicanery, Summer', scholar: 'Naming, Soothsay', survivor: 'Primal, Wayfare' });
const REALMS = byRole({ healer: 'Actor, Fae', bruiser: 'Actor, Fae', soldier: 'Actor, Prop', sneak: 'Prop, Actor', face: 'Actor, Fae', leader: 'Actor, Fae', investigator: 'Prop, Actor', mystic: 'Fae, Actor', tech: 'Prop, Actor', artist: 'Actor, Prop', scholar: 'Prop, Fae', survivor: 'Nature, Actor' });
export const GHOSTS = byRole({ healer: 'Embody, Castigate', bruiser: 'Outrage, Moliate', soldier: 'Outrage, Argos', sneak: 'Argos, Inhabit', face: 'Keening, Embody', leader: 'Keening, Castigate', investigator: 'Fatalism, Argos', mystic: 'Fatalism, Phantasm', tech: 'Inhabit, Outrage', artist: 'Keening, Phantasm', scholar: 'Fatalism, Lifeweb', survivor: 'Argos, Moliate' });
export const BACKGROUNDS = byRole({
  bruiser: 'allies, backup, contacts, resources, armory', face: 'contacts, fame, influence, resources, dreamers, retinue', sneak: 'contacts, arcane, resources, spies, allies', scholar: 'mentor, library, resources, remembrance, contacts', investigator: 'contacts, library, resources, allies', survivor: 'allies, mentor, contacts, resources',
  soldier: 'resources, armory, backup, allies, contacts', mystic: 'mentor, avatar, dream, guide, remembrance, contacts', artist: 'fame, dreamers, resources, contacts', leader: 'retainers, influence, allies, resources, retinue', healer: 'contacts, resources, mentor, allies', tech: 'resources, contacts, library, backup'
});

/* ---------- the ideas ---------- */

/** One from each source in turn, so that three ideas have three reasons where they can. */
function mix(sources, most = 3) {
  const out = [], lists = sources.map(s => [...s]);
  while (out.length < most && lists.some(l => l.length)) for (const l of lists) { let x; do x = l.shift(); while (x && out.some(o => plain(o.name) === plain(x.name))); if (x && out.length < most) out.push(x); }
  return out;
}
/** Whether a step still has a dot for this row, and the rules let it go there. */
function fitsRow(st, part, name) {
  const try_ = { ...st, inputs: { ...st.inputs }, dots: { ...st.dots } }, was = rowFor(st, part, name)?.dots || 0;
  if (was >= 5) return false;
  setRow(try_, part, rowFor(st, part, name)?.name || name, was + 1);
  const at = rowFor(try_, part, name)?.id;
  if (!at) return false;
  const r = startingLimit({ ...try_, dots: { ...try_.dots, [at]: was } }, at, was + 1, rowFor(st, part, name)?.name || name);
  return r.to > was && !r.note;
}
const fitsDot = (st, id, name) => { const was = val(st, id), r = startingLimit(st, id, was + 1, name); return r.to > was && !r.note; };
const left = (st, label) => computeCreation(st)?.traits.find(t => t.label === label)?.left || 0;
const expand = (names) => names.flatMap(n => GROUPS[n] || [n]);

/** traits: [{ id, name }] of the sheet. */
export function suitAttributes(st, { role = '' } = {}) {
  if (!computeCreation(st)?.attributes.left) return [];
  const kind = kindOf({ ...st, dots: {} }, role), type = QUICK_ROLES.find(r => r.key === kind?.key), home = kin(st);
  const word = Object.fromEntries(Object.entries(ATTRIBUTES).map(([n, k]) => [k, n])), order = type ? type.attr.flatMap(g => type.attrOrder[g].map(a => word[a])) : Object.keys(ATTRIBUTES);
  const sorted = (l) => [...l].sort((a, b) => order.indexOf(a) - order.indexOf(b));
  const uses = {}; // Attribute: the powers that lean on it
  const count = (names, table) => names.forEach(n => new Set((table[n] || []).map(p => p[0]).filter(Boolean)).forEach(a => (uses[a] ||= []).push(n)));
  if (st.splat === 'vampire') count(CLAN_DISCIPLINES[clanOf(st)] || [], DISCIPLINE);
  if (st.splat === 'werewolf') count([...new Set(giftSources(st).flatMap(giftNames))], GIFT);
  const powers = Object.entries(uses).filter(([, l]) => l.length > (st.splat === 'werewolf' ? 2 : 0)).sort((a, b) => b[1].length - a[1].length || order.indexOf(a[0]) - order.indexOf(b[0]))
    .map(([name, l]) => ({ name, why: st.splat === 'werewolf' ? `${l.length} of the Gifts you can start with use it` : `${list(l)} ${l.length > 1 ? 'use' : 'uses'} it` }));
  const cast = humanType(st)?.key === 'Sorcerer' && text(st, 'cast_attr');
  return mix([cast ? [{ name: cast, why: 'you cast your magic with it' }] : [], home ? sorted(expand(home.attrs)).map(name => ({ name, why: home.why })) : [], powers, type ? order.slice(0, 3).map(name => ({ name, why: kind.why })) : []]
    .map(l => l.filter(x => ATTRIBUTES[x.name] && attr(st, x.name) < 3 && fitsDot(st, `${st.splat}_attr_${ATTRIBUTES[x.name]}`, x.name)))).map(x => ({ ...x, id: `${st.splat}_attr_${ATTRIBUTES[x.name]}` }));
}

export function suitAbilities(st, { role = '', traits = [] } = {}) {
  if (!computeCreation(st)?.abilities.left) return [];
  const kind = kindOf(st, role), type = QUICK_ROLES.find(r => r.key === kind?.key), job = jobOf(st), home = kin(st), sheet = traits.filter(t => /_abi_/.test(t.id));
  const at = (n) => sheet.find(t => plain(t.name) === plain(n)), uses = {};
  if (st.splat === 'vampire') (CLAN_DISCIPLINES[clanOf(st)] || []).forEach(d => DISCIPLINE[d].filter(p => p[1] && attr(st, p[0]) >= 2).forEach(p => { if (!uses[p[1]]?.includes(d)) (uses[p[1]] ||= []).push(d); }));
  const powers = Object.entries(uses).sort((a, b) => b[1].length - a[1].length).map(([name, l]) => ({ name, why: `${list(l)} ${l.length > 1 ? 'use' : 'uses'} it` }));
  const spot = computeCreation(st).abilities.left <= 12 ? weakSpot(st, traits) : null; // half way, and still nothing to notice or dodge with
  return mix([spot ? [spot] : [], (job?.abis || []).map((name, i) => ({ name, why: `fits ${an(job.word)}`, most: i ? 2 : 3 })), powers, (home?.abis || []).map(name => ({ name, why: home.why })), type ? type.picks.slice(0, 6).map((name, i) => ({ name, why: kind.why, most: i ? 2 : 3 })) : []]
    .map(l => l.map(x => ({ ...x, id: at(x.name)?.id, name: at(x.name)?.name })).filter(x => x.id && val(st, x.id) < (x.most || 2) && fitsDot(st, x.id, x.name))));
}

export function suitBackgrounds(st, { role = '' } = {}) {
  const part = Object.keys(LISTS[st.splat] || {}).find(p => LISTS[st.splat][p][0] === 'Backgrounds');
  if (!part || !left(st, 'Backgrounds')) return [];
  const offered = choices(st, part).flatMap(g => g.items), kind = kindOf(st, role), job = jobOf(st), home = kin(st), needs = tribeRules(st)?.needs;
  const extra = { mage: ['Avatar', 'raises the Quintessence you start with'], wraith: ['Memoriam', 'raises the Pathos you start with'] }[st.splat];
  const all = [needs ? [{ name: needs[0], why: `your tribe needs ${needs[1]}`, need: needs[1] }] : [], (job?.backs || []).map(name => ({ name, why: `fits ${an(job.word)}` })), (home?.backs || []).map(name => ({ name, why: home.why })), extra ? [{ name: extra[0], why: extra[1] }] : [], kind ? BACKGROUNDS[kind.key].map(name => ({ name, why: kind.why })) : []];
  return mix(all.map(l => l.map(x => ({ ...x, name: offered.find(o => plain(o.name) === plain(x.name))?.name })).filter(x => x.name && (rowFor(st, part, x.name)?.dots || 0) < (x.need || 2) && !blockedNote(backgroundNote(st, x.name)) && !/discouraged|double|serve/.test(backgroundNote(st, x.name)) && fitsRow(st, part, x.name))))
    .map(x => ({ name: x.name, why: x.why, part }));
}

/** Disciplines, Numina, Arts and Arcanoi. Somebody with two of them is told to make those stronger, not to take a third. */
export function suitPowers(st, part, { role = '' } = {}) {
  const kindName = LISTS[st.splat]?.[part]?.[0], label = kindName;
  if (!['Disciplines', 'Numina', 'Arts', 'Arcanoi'].includes(kindName) || !left(st, label)) return [];
  const type = humanType(st)?.key, kind = kindOf(st, role), mine = rowsOn(st, part).filter(r => r.dots), group = choices(st, part), offered = (kindName === 'Disciplines' && group.length > 1 ? group.slice(0, 1) : group).flatMap(g => g.items.map(i => i.name));
  const name = (n) => offered.find(o => plain(o.replace(/\s*\(Hunters Hunted II\)$/, '')) === plain(n)), dice = (table) => offered.map(n => ({ name: n, ...lean(st, table[n.replace(/\s*\(Hunters Hunted II\)$/, '')]) })).filter(x => x.why).sort((a, b) => b.score - a.score);
  const taste = (table) => (kind ? table[kind.key].map(n => ({ name: name(n), why: kind.why })) : []);
  let sources = [], most = 3;
  if (kindName === 'Disciplines') { sources = [dice(DISCIPLINE)]; most = offered.length <= 3 ? 1 : 3; }
  else if (kindName === 'Arts') sources = [taste(ARTS)];
  else if (kindName === 'Arcanoi') sources = [taste(GHOSTS)];
  else if (type === 'Psychic') sources = [taste(PHENOMENA)];
  else if (type === 'Sorcerer') {
    const who = fellowshipOf(text(st, 'char_affiliation')), both = who && kind ? PATHS[kind.key].filter(p => who[3].includes(p)) : [];
    sources = who ? [both.map(n => ({ name: n, why: `taught by your society, and ${kind.why}` })), who[3].filter(n => !both.includes(n)).map(n => ({ name: n, why: 'taught by your society' }))] : [taste(PATHS)];
    most = who ? 2 : 3;
  } else sources = [dice(HUNTER)];
  if (mine.length >= 2) sources = [[...mine].sort((a, b) => b.dots - a.dots).filter(r => r.dots < 4).map(r => ({ name: kindName === 'Numina' ? r.name : r.name, why: 'you have it: one strong power beats two weak ones' }))], most = 1;
  return mix(sources.map(l => l.filter(x => x.name && (rowFor(st, part, x.name)?.dots || 0) < 4 && (type === 'Sorcerer' && !rowFor(st, part, x.name) ? true : fitsRow(st, part, x.name)))), most).map(x => ({ name: x.name, why: x.why, part }));
}

/** The Gifts of one source that suit somebody best: { name: why }. */
export function suitGifts(st, names) {
  return Object.fromEntries(names.map(n => ({ n, ...lean(st, GIFT[n]) })).filter(x => x.why).sort((a, b) => b.score - a.score).slice(0, 2).map(x => [x.n, x.why]));
}

export function suitSpheres(st, { role = '' } = {}) {
  if (st.splat !== 'mage' || !left(st, 'Spheres')) return [];
  const aff = affinityOf(st), kind = kindOf(st, role), id = (n) => `mage_adv_0_${plain(n)}`, high = (n) => n.replace(/^./, x => x.toUpperCase());
  const own = Array.isArray(aff) ? aff.map(n => ({ name: high(n), why: 'an Affinity Sphere of your group, and you need a dot in one' })) : [];
  const need = own.length > 0 && !own.some(x => val(st, id(x.name)));
  return mix([need ? own : [], kind && !need ? SPHERES[kind.key].map(n => ({ name: n, why: kind.why })) : []].map(l => l.filter(x => id(x.name) in st.dots && val(st, id(x.name)) < 3 && !(isBatini(st) && x.name === 'Entropy') && fitsDot(st, id(x.name), x.name)))).map(x => ({ ...x, id: id(x.name) }));
}
export function suitRealms(st, { role = '' } = {}) {
  if (st.splat !== 'changeling' || !left(st, 'Realms')) return [];
  const kith = Object.keys(REALM).find(k => plain(text(st, 'char_kith')) === plain(k)), kind = kindOf(st, role), id = (n) => `changeling_adv_2_${plain(n)}`;
  return mix([kith ? [{ name: REALM[kith][0], why: `your kith\u2019s own, so it is easier for you (C20 p.${REALM[kith][1]})` }] : [], kind ? REALMS[kind.key].map(n => ({ name: n, why: kind.why })) : []].map(l => l.filter(x => id(x.name) in st.dots && val(st, id(x.name)) < 3 && fitsDot(st, id(x.name), x.name)))).map(x => ({ ...x, id: id(x.name) }));
}

/** Societies that cast with what somebody is best at (M20 Sorcerer p.80-95). */
export function suitSocieties(st, { role = '' } = {}) {
  if (text(st, 'char_affiliation')) return [];
  const best = Math.max(...Object.keys(ATTRIBUTES).map(a => attr(st, a))), kind = kindOf(st, role), likes = kind ? PATHS[kind.key] : [];
  if (best < 3) return [];
  return FELLOWSHIPS.map(f => { const own = f[2].filter(a => attr(st, a) === best), paths = likes.filter(p => f[3].includes(p)); return { name: f[0], own, paths, score: own.length * 2 + paths.length * 1.5 }; }).filter(x => x.own.length).sort((a, b) => b.score - a.score).slice(0, 3)
    .map(x => ({ name: x.name, why: `casts with ${list(x.own)}, your best${x.paths.length ? `, and teaches ${x.paths[0]}` : ''}` }));
}
/** Practices whose Abilities somebody really has. A long list in the book earns no extra points. */
export function suitPractices(st, { role = '', most = 3 } = {}) {
  const likes = QUICK_ROLES.find(r => r.key === kindOf(st, role)?.key)?.picks || [], at = (a) => { const i = likes.indexOf(plain(a.name)); return i < 0 ? 99 : i; };
  const strong = abilitiesOf(st).filter(a => a.dots >= 2).sort((a, b) => b.dots - a.dots || at(a) - at(b));
  return Object.keys(PRACTICE_ABILITIES).map(name => { const mine = strong.filter(a => suits(name, a.name)); return { name, mine, score: mine.reduce((s, a) => s + a.dots * (at(a) < 3 ? 2 : 1), 0) / Math.sqrt(PRACTICE_ABILITIES[name][1].length) }; })
    .filter(x => x.mine.length > 1 || x.mine[0]?.dots >= 3).sort((a, b) => b.score - a.score || a.name.localeCompare(b.name)).slice(0, most).map(x => ({ name: x.name, why: `uses your ${list(x.mine.slice(0, 2).map(a => a.name))}` }));
}

/* ---------- Merits and Flaws ---------- */

const rows = (s) => s.split('; ').map(r => { const [name, cost, page, tags] = r.split('|'); return { name, cost: Number(cost), page: Number(page), tags: split(tags) }; });
/** Name, cost, page, and the traits or types it goes with. A few that are easy to use, not the whole list. */
const MERITS = {
  V20: rows('Acute Sense|1|479|Perception; Catlike Balance|1|480|Dexterity,Athletics; Bruiser|1|480|Intimidation; Friendly Face|1|480|Empathy,Charisma; Enchanting Voice|2|480|Performance,Leadership; Daredevil|3|480|Athletics; Concentration|1|484|Intelligence; Computer Aptitude|2|484|Computer; Eidetic Memory|2|484|Academics,Investigation; Natural Leader|1|487|Leadership; Common Sense|1|484|new'),
  W20: rows('Acute Sense|1|472|Perception; Perfect Balance|1|472|Dexterity,Athletics; Physically Impressive|2|472|Intimidation,Strength; Long-Distance Runner|3|472|Stamina; Computer Aptitude|1|474|Computer; Concentration|1|475|Intelligence; Expert Driver|1|475|Drive; Mechanical Aptitude|1|475|Crafts; Eidetic Memory|2|476|Academics,Investigation; Natural Leader|2|480|Leadership; Animal Magnetism|2|480|Appearance,Charisma; Danger Sense|3|483|Alertness; Common Sense|1|474|new'),
  C20: rows('Acute Sense|1|176|Perception; Wheelman|1|177|Drive; Friendly Face|1|177|Charisma; Crack Shot|2|177|Firearms; Surreal Beauty|2|177|Appearance; Murderous Mien|2|177|Intimidation; Perfect Balance|3|178|Dexterity,Athletics; Mechanical Aptitude|1|180|Crafts; Eidetic Memory|2|180|Academics,Investigation; Good Listener|1|183|Empathy; Natural Leader|1|183|Leadership; Voice of a Songbird|2|184|Performance; Danger Sense|2|186|Alertness; Common Sense|1|180|new'),
  'Book of Secrets': rows('Acute Senses|1|35|Perception; Catlike Balance|1|36|Dexterity,Athletics; Physically Impressive|2|37|Strength,Intimidation; Artistically Gifted|1|43|Art,Expression; Computer Aptitude|1|43|Computer; Concentration|1|43|Intelligence; Expert Driver|1|44|Drive; Mechanical Aptitude|1|44|Crafts; Eidetic Memory|2|44|Academics,Investigation; Unobtrusive|1|54|Stealth; Animal Magnetism|2|54|Appearance,Charisma; Natural Leader|2|56|Leadership; Perfect Liar|2|56|Subterfuge; Danger Sense|3|70|Alertness; Common Sense|1|43|new')
};
const FLAWS = {
  V20: rows('Shy|1|485|weak; Nightmares|1|485|mystic,survivor; Short Fuse|2|486|bruiser,soldier; Soft-Hearted|1|485|healer,artist; Dark Secret|1|489|sneak,face; Impatient|1|485|tech,leader,investigator; Phobia|2|486|scholar'),
  W20: rows('Shy|1|477|weak; Nightmares|1|477|mystic,survivor; Short Fuse|2|478|bruiser,soldier; Soft-Hearted|1|477|healer,artist; Dark Secret|1|480|sneak,face; Overconfident|1|477|leader; Curiosity|2|477|investigator,scholar,tech'),
  C20: rows('Shrinking Violet|2|185|weak; Nightmares|1|181|mystic,survivor; Short Fuse|2|182|bruiser,soldier; Soft-Hearted|2|182|healer,artist; Dark Secret|1|184|sneak,face; Impatient|1|181|leader; Curiosity|2|182|investigator,scholar,tech'),
  'Book of Secrets': rows('Shy|1|48|weak; Nightmares|1|47|mystic,survivor; Short Fuse|2|50|bruiser,soldier; Soft-Hearted|1|48|healer,artist; Dark Secret|1|61|sneak,face; Overconfident|1|48|leader; Curiosity|2|48|investigator,scholar,tech')
};
const BOOK = { mortal: 'V20', mortal_numina: 'Book of Secrets', vampire: 'V20', werewolf: 'W20', mage: 'Book of Secrets', changeling: 'C20' };
export const meritList = () => ({ MERITS, FLAWS });
/** Up to two Merits that build on a strength, one that helps a new player, and one Flaw. [{ name, cost, why, page, flaw }] */
export function suitMerits(st, { role = '' } = {}) {
  const book = BOOK[rulesKey(st)], c = computeCreation(st), kind = kindOf(st, role);
  if (!book || !c || c.freebies.left <= 0) return [];
  const have = Object.keys(st.inputs).filter(k => /_(merit|flaw)_\d+_name$/.test(k)).map(k => plain(st.inputs[k])), all = abilitiesOf(st), free = (m) => !have.includes(plain(m.name)), page = (m) => `${book} p.${m.page}`;
  const level = (t) => (ATTRIBUTES[t] ? Math.max(0, attr(st, t) - 1) : all.find(a => plain(a.name) === plain(t))?.dots || 0);
  const strong = MERITS[book].filter(m => free(m) && m.cost <= c.freebies.left).map(m => { const t = [...m.tags].sort((a, b) => level(b) - level(a))[0]; return { m, t, score: level(t) }; }).filter(x => x.score >= 2).sort((a, b) => b.score - a.score).slice(0, 2).map(({ m, t }) => ({ name: m.name, cost: m.cost, why: `builds on your ${t}`, page: page(m) }));
  const sense = MERITS[book].find(m => m.tags[0] === 'new' && free(m) && m.cost <= c.freebies.left);
  const flawed = Object.keys(st.inputs).filter(k => /_flaw_\d+_cost$/.test(k)).reduce((s, k) => s + (parseInt(st.inputs[k], 10) || 0), 0);
  const flaw = FLAWS[book].filter(f => free(f) && f.cost + flawed <= 7).find(f => (f.tags[0] === 'weak' ? attr(st, 'Charisma') === 1 : kind && f.tags.includes(kind.key)));
  return [...strong, ...(sense ? [{ name: sense.name, cost: sense.cost, why: 'kind to a new player', page: page(sense) }] : []), ...(flaw ? [{ name: flaw.name, cost: flaw.cost, why: flaw.tags[0] === 'weak' ? 'goes with your low Charisma' : kind.why, page: page(flaw), flaw: true }] : [])];
}
/** The Ability somebody will miss at the table. */
export function weakSpot(st, traits = []) {
  const zero = (n) => traits.find(t => /_abi_/.test(t.id) && plain(t.name) === n && !val(st, t.id));
  const t = zero('alertness') || zero('athletics') || (abilitiesOf(st).some(a => /^(subterfuge|empathy|persuasion|leadership|expression|intimidation|streetwise|etiquette)$/.test(plain(a.name))) ? null : zero('empathy') || zero('subterfuge'));
  return t ? { id: t.id, name: t.name, why: 'covers a weak spot: you have none yet' } : null;
}
