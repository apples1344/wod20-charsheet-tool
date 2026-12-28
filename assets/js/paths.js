/**
 * paths.js: what the player builds a power from. Practices with the Abilities that suit them, the Aspects of each Path,
 * Hellfire's Special Effects, the paths of blood magic, and the count of a spell. Names, pages and numbers only: what
 * each level of anything does stays in the book. No DOM.
 * Pages: Sorc = M20 Sorcerer, M20, BoS = M20 Book of Secrets, V20.
 */
const same = (s) => s.split(', ');

/* ---------- names that mean the same Ability ---------- */

const ALIAS = { animalkinship: 'animalken', academia: 'academics', arts: 'art', computers: 'computer', occultism: 'occult', firearm: 'firearms', craft: 'crafts' };
const bare = (s) => String(s || '').toLowerCase().replace(/[^a-z]/g, '');
/** "Esoterica (Alchemy)" is Esoterica, and M20's Animal Kinship is V20's Animal Ken. */
export const abilityKey = (name) => { const k = bare(String(name || '').replace(/\(.*$/, '')) || bare(name); return ALIAS[k] || k; };

/* ---------- practices ---------- */

/** { practice: [page, [Abilities the book lists with it]] }. */
export const PRACTICE_ABILITIES = Object.fromEntries(Object.entries({
  Alchemy: ['M20 p.573', 'Art, Crafts, Cryptography, Enigmas, Esoterica, Medicine, Pharmacopeia, Science'],
  'Art of Desire': ['M20 p.574', 'Academics, Athletics, Awareness, Carousing, Etiquette, Expression, Finance, Intimidation, Leadership, Martial Arts, Media, Politics, Seduction, Subterfuge'],
  'Chaos Magick': ['M20 p.574', 'Art, Awareness, Carousing, Computer, Esoterica, Expression, Lucid Dreaming, Meditation, Pharmacopeia, Streetwise, Technology'],
  Craftwork: ['M20 p.576', 'Academics, Art, Computer, Crafts, Energy Weapons, Esoterica, Hypertech, Research, Science, Technology'],
  'Crazy Wisdom': ['M20 p.576', 'Art, Athletics, Carousing, Esoterica, Lucid Dreaming, Meditation, Pharmacopeia, Survival'],
  Cybernetics: ['M20 p.576', 'Academics, Biotech, Computer, Crafts, Energy Weapons, Hypertech, Media, Politics, Science, Technology'],
  Dominion: ['M20 p.577', 'Academics, Art, Belief Systems, Empathy, Expression, Intimidation, Leadership, Media, Politics, Seduction, Technology'],
  Faith: ['M20 p.577', 'Academics, Awareness, Belief Systems, Cosmology, Empathy, Enigmas, Esoterica, Expression, Medicine'],
  'Gutter Magick': ['M20 p.578', 'Animal Kinship, Area Knowledge, Art, Crafts, Expression, Firearms, Intimidation, Pharmacopeia, Streetwise, Survival, Technology'],
  'High Ritual Magick': ['M20 p.579', 'Academics, Belief Systems, Cosmology, Crafts, Expression, Esoterica, Investigation, Leadership, Meditation, Occult, Research'],
  Hypertech: ['M20 p.579', 'Academics, Computer, Crafts, Hypertech, Investigation, Medicine, Research, Science, Technology'],
  Maleficia: ['M20 p.580', 'Cosmology, Enigmas, Esoterica, Expression, Intimidation, Melee, Occult, Pharmacopeia, Seduction, Torture'],
  'Martial Arts': ['M20 p.581', 'Acrobatics, Alertness, Athletics, Awareness, Esoterica, Etiquette, Intimidation, Martial Arts, Medicine, Meditation, Melee'],
  'Medicine-Work': ['M20 p.581', 'Academics, Art, Awareness, Empathy, Esoterica, Medicine, Meditation, Pharmacopeia, Science, Technology'],
  'Reality Hacking': ['M20 p.582', 'Academics, Art, Belief Systems, Computer, Expression, Government, Media, Politics, Science, Subterfuge, Technology'],
  Shamanism: ['M20 p.583', 'Alertness, Art, Cosmology, Enigmas, Esoterica, Expression, Lucid Dreaming, Medicine, Pharmacopeia, Streetwise, Survival'],
  Voudoun: ['M20 p.583', 'Art, Athletics, Awareness, Belief Systems, Carousing, Crafts, Empathy, Intimidation, Lucid Dreaming, Medicine, Meditation, Streetwise'],
  'Weird Science': ['M20 p.584', 'Academics, Crafts, Esoterica, Energy Weapons, Hypertech, Research, Science, Technology'],
  Witchcraft: ['M20 p.585', 'Academics, Animal Kinship, Art, Awareness, Crafts, Medicine, Meditation, Occult, Pharmacopeia'],
  Yoga: ['M20 p.586', 'Athletics, Awareness, Enigmas, Esoterica, Expression, Medicine, Meditation, Survival'],
  Animalism: ['Book of Secrets p.199', 'Athletics, Awareness, Brawl, Crafts, Esoterica, Hunting, Martial Arts, Stealth, Survival'],
  Bardism: ['Book of Secrets p.200', 'Academics, Art, Awareness, Cosmology, Crafts, Empathy, Enigmas, Expression, Seduction, Technology'],
  Elementalism: ['Book of Secrets p.201', 'Art, Athletics, Awareness, Crafts, Empathy, Esoterica, Meditation, Survival'],
  'God-Bonding': ['Book of Secrets p.201', 'Awareness, Belief Systems, Cosmology, Empathy, Enigmas, Esoterica, Expression, Lucid Dreaming, Medicine, Meditation'],
  Invigoration: ['Book of Secrets p.202', 'Athletics, Biotech, Brawl, Esoterica, Lucid Dreaming, Martial Arts, Medicine, Meditation, Science'],
  Mediumship: ['Book of Secrets p.203', 'Awareness, Belief Systems, Cosmology, Empathy, Enigmas, Esoterica, Expression, Intimidation, Investigation, Linguistics, Lucid Dreaming, Meditation, Occult, Research'],
  Psionics: ['Book of Secrets p.204', 'Alertness, Awareness, Empathy, Enigmas, Esoterica, Intimidation, Lucid Dreaming, Martial Arts, Meditation']
}).map(([k, [page, list]]) => [k, [page, same(list)]]));
const practiceName = (text) => Object.keys(PRACTICE_ABILITIES).find(p => bare(p) === bare(text)) || '';
/** Whether the book lists this Ability with this practice. null: a practice of the player's own, which the book allows too. */
export function suits(practice, ability) {
  const p = practiceName(practice);
  const own = abilityKey(ability) === 'performance' ? 'art' : abilityKey(ability); // the Mage book has Art where the hunters' sheet has Performance
  return p ? PRACTICE_ABILITIES[p][1].some(a => abilityKey(a) === own) : null;
}
/** The Practice line: "Witchcraft; Alchemy: Alchemy" is Witchcraft for everything but the Path of Alchemy. */
export function practices(text) {
  const out = { all: '', own: {} };
  for (const part of String(text || '').split(';').map(s => s.trim()).filter(Boolean)) {
    const m = part.match(/^(.+?):\s*(.+)$/);
    if (m) out.own[bare(m[1])] = m[2].trim(); else out.all ||= part;
  }
  return out;
}
export const practiceOf = (text, path) => { const p = practices(text); return p.own[bare(path)] || p.all; };
/** The same line with one Path worked another way, or with '' the usual way again. */
export function withPractice(text, path, practice) {
  const rest = String(text || '').split(';').map(s => s.trim()).filter(s => s && bare(s.split(':')[0]) !== bare(path) || (s && !s.includes(':')));
  return [...rest, ...(practice ? [`${path}: ${practice}`] : [])].join('; ');
}
export const withUsual = (text, practice) => [practice, ...String(text || '').split(';').map(s => s.trim()).filter(s => s.includes(':'))].filter(Boolean).join('; ');
/** The practice whose Abilities cover most of what this person works with. */
export function practiceFor(abilities, rng = () => 0) {
  const list = abilities.filter(Boolean), score = (p) => list.filter(a => suits(p, a)).length;
  const FIRST = ['High Ritual Magick', 'Medicine-Work', 'Craftwork', 'Witchcraft', 'Chaos Magick', 'Gutter Magick', 'Art of Desire', 'Hypertech', 'Reality Hacking', 'Shamanism', 'Martial Arts', 'Bardism'];
  const top = Math.max(...FIRST.map(score));
  return FIRST.filter(p => score(p) === top)[Math.floor(rng() * 0.999)] || FIRST[0];
}
/** Abilities the Mage book has and the hunters' sheet does not: [name, column]. A sorcerer uses that book's list (Sorc p.103). */
export const MAGE_ABILITIES = [['Art', 0], ['Lucid Dreaming', 0], ['Seduction', 0], ['Martial Arts', 1], ['Meditation', 1], ['Research', 1], ['Hypertech', 1], ['Biotech', 1], ['Cosmology', 2], ['Enigmas', 2], ['Esoterica', 2], ['Belief Systems', 2], ['Pharmacopeia', 2]];

/* ---------- the Paths ---------- */

const std = { 'Number of Targets': 'Targets' };
/** Aspects of each Path, by name (Sorc p.12-14, 18-50). A Path without any has only rituals. */
export const ASPECTS = Object.fromEntries(Object.entries({
  Conjuration: 'Distance, Number of Targets, Weight', Conveyance: 'Distance, Travel Speed, Passengers', Divination: 'Time Period, Accuracy, Query', Ephemera: 'Metaphysical Weight, Spiritual Reach',
  Fascination: 'Number of Targets, Range, Sympathetic Connection, Allure, Willbending', Fortune: 'Duration, Number of Targets, Severity', Healing: 'Damage/Healing', Hellfire: 'Damage, Range, Area',
  Illusion: 'Duration, Number of Targets, Senses, Realism', Maelstroms: 'Area, Duration, Intensity', 'Mortal Necromancy': 'Duration, Ghost Binding', Necronics: 'Area, Duration, Impedance, Damage, Range', Oneiromancy: 'Sympathetic Connection, Dreamwalking',
  'Quintessence Manipulation': 'Area, Duration, Flow', Shadows: 'Area, Distance, Duration, Number of Targets, Shadowgrip', Shapeshifting: 'Scale, Subject, Disparity', Starlight: 'Duration, Passengers, Wending',
  'Summoning, Binding, and Warding': 'Duration, Metaphysical Weight, Number of Targets, Binding Intensity, Warding Strength', 'Weather Control': 'Distance, Duration, Intensity'
}).map(([k, v]) => [k, same(v)]));
export const aspectLabel = (a) => std[a] || a;
/** What sets a Path apart from the usual rule: { spells, rituals, page, note }. */
const ODD = {
  Alchemy: { spells: false, page: 18, note: 'Alchemy has no spells. Everything in it is a ritual, called a recipe.' },
  Enchantment: { spells: false, page: 26, note: 'Enchantment has no spells, only rituals.' },
  'Summoning, Binding, and Warding': { spells: false, page: 49, note: 'All of this Path is rituals, one for each kind of being. Summoning, binding and warding each use their own Aspects.' },
  'Weather Control': { rituals: false, page: 50, note: 'Weather Control works through spells and has no rituals of its own.' },
  Necronics: { page: 41, note: 'From level 4, Damage and Range take the place of Area and Duration.' }
};
export const pathFacts = (path) => { const k = Object.keys(ODD).find(p => bare(p) === bare(path)); return { spells: true, rituals: true, page: 0, note: '', ...(k ? ODD[k] : {}) }; };
export const aspectsOf = (path) => ASPECTS[Object.keys(ASPECTS).find(p => bare(p) === bare(path))] || [];
/**
 * What a spell takes: { level, difficulty, needed, turns } (Sorc p.12-13). `levels`: the level chosen for each Aspect.
 * `extra`: successes the Path's own page asks for on top. A ritual counts the same way and takes ten minutes a level.
 */
export function spellCount({ levels = [], extra = 0, modifier = 0, saved = 0 } = {}) {
  const l = levels.map(n => Math.max(0, Math.trunc(Number(n)) || 0)), level = Math.max(0, ...l), quick = Math.max(0, Math.min(Math.max(0, level - 1), Math.trunc(Number(saved)) || 0));
  if (!level) return { level: 0, difficulty: 0, needed: 0, turns: 0 };
  return { level, difficulty: Math.min(10, Math.max(2, level + 4 + (Math.trunc(Number(modifier)) || 0) + quick)), needed: 1 + l.reduce((s, n) => s + n, 0) + Math.max(0, Math.trunc(Number(extra)) || 0), turns: level - quick };
}

/* ---------- Hellfire's Special Effects (Sorc p.34) ---------- */

/** [name, dots]. Each is bought once, for its dots + 1. */
export const EFFECTS = [['Decay', 1], ['Dust Storm', 1], ['Sleet', 1], ['Smoke', 1], ['Earthquake', 2], ['Lightning', 2], ['Tanglewood', 2], ['Drowning Tide', 4]];
export const NEEDS_AREA = ['Dust Storm', 'Smoke'];
export const effectCost = ([, dots]) => dots + 1;
export const effectsIn = (text) => EFFECTS.filter(([n]) => String(text || '').split(/[,;\n]+/).some(s => bare(s) === bare(n)));

/* ---------- blood magic: a vampire's paths (V20 p.159-229) ---------- */

export const BLOOD_PATHS = {
  Thaumaturgy: [['Path of Blood', 213], ['Elemental Mastery', 214], ['The Green Path', 215], ['Hands of Destruction', 217], ['The Lure of Flames', 218], ['Neptune’s Might', 218], ['Movement of the Mind', 220], ['The Path of Conjuring', 220], ['The Path of Corruption', 221], ['The Path of Mars', 224], ['The Path of Technomancy', 224], ['The Path of the Father’s Vengeance', 226], ['Weather Control', 228], ['Awakening of the Steel', 440]],
  Necromancy: [['The Sepulchre Path', 160], ['The Ash Path', 163], ['The Bone Path', 164], ['The Cenotaph Path', 166], ['The Corpse in the Monster', 168], ['The Grave’s Decay', 171], ['Path of the Four Humors', 173], ['The Vitreous Path', 174]]
};
/** Assamite Sorcery works exactly like Thaumaturgy (V20 p.440). These are taught in it; any other costs half as much XP again. */
export const ASSAMITE_PATHS = ['Awakening of the Steel', 'Path of Blood', 'The Lure of Flames', 'Movement of the Mind', 'The Path of Conjuring', 'Hands of Destruction'];
const SORCERY = /^\s*assamite sorcery/i;
/** Which kind of blood magic a Discipline on the sheet is, whatever it is called: 'Thaumaturgy', 'Necromancy' or ''. */
export const magicOf = (name) => (SORCERY.test(name) ? 'Thaumaturgy' : Object.keys(BLOOD_PATHS).find(d => new RegExp(`^\\s*${d}`, 'i').test(name)) || '');
export const isAssamite = (name) => SORCERY.test(name);
const pathKey = (s) => bare(String(s || '').replace(/^the\s+/i, '').replace(/\bpath\b( of( the)?)?/ig, ''));
/** The Discipline a path belongs to, or ''. */
export const bloodPath = (name) => Object.keys(BLOOD_PATHS).find(d => BLOOD_PATHS[d].some(([n]) => pathKey(n) === pathKey(name))) || '';
/** "Path of Blood 3, The Lure of Flames 2": the first of each Discipline is its primary path. */
export const readPaths = (text) => String(text || '').split(/[,;\n]+/).map(s => s.trim().match(/^(.+?)\s+(\d)$/)).filter(Boolean).map(m => ({ name: m[1].trim(), dots: Number(m[2]), of: bloodPath(m[1]) || 'Thaumaturgy' }));
export const writePaths = (list) => list.filter(p => p.dots > 0).map(p => `${p.name} ${p.dots}`).join(', ');
/** What the paths of one Discipline break: [{ key, text }]. `dots`: the Discipline's own rating. */
export function pathProblems(list, discipline, dots) {
  const mine = list.filter(p => p.of === discipline), [first, ...rest] = mine, out = [];
  if (!first) return out;
  const say = (key, text) => out.push({ key: `${key}:${discipline}`, text });
  const top = Math.min(5, dots); // the first path rises with its Discipline
  if (discipline === 'Thaumaturgy') {
    if (rest.length && top < 2) say('second', `A second path opens when ${first.name} is at 2.`);
    const high = top < 5 && rest.find(p => p.dots >= top);
    if (high && top >= 2) say('below', `${high.name} has to stay below ${first.name} until that one is at 5.`);
  } else {
    if (rest.length && top < 3) say('second', `A second path opens when ${first.name} is at 3.`);
    if (rest.length > 1 && top < 5) say('third', `A third path opens when ${first.name} is at 5.`);
  }
  return out;
}
export const PATH_PAGE = { Thaumaturgy: 'V20 p.212', Necromancy: 'V20 p.160' };

/* ---------- what the Storyteller agreed to ---------- */

/** Rules this table plays another way, kept with the character as "cap:Fortune | sphere:forces". */
export const agreements = (st) => new Set(String(st?.inputs?.[`${st?.splat}_agreed`] || '').split('|').map(s => s.trim()).filter(Boolean));
export function agree(st, key, on = true) {
  const set = agreements(st);
  if (on) set.add(key.replace(/\|/g, '/')); else set.delete(key.replace(/\|/g, '/'));
  st.inputs[`${st.splat}_agreed`] = [...set].join(' | ');
}
