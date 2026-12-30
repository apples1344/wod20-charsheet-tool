/**
 * suggest.js: "Suits you". Up to three ideas for the step that is open, each with the reason it is there. No DOM.
 * It reads who the character is and what they have so far. It never picks, hides or limits anything, it leaves out what a
 * clan, tribe or society can't take, and with no real reason it says nothing.
 * Reasons come from this character before they come from a type: clan, tribe, group, kith, society, family or job, then the
 * dots that are there, then the type. "Goes with" is said where a trait fits a power by theme and the dice don't use it.
 * Names, traits and pages only. What a power does and how it is rolled in full stays in the book.
 */
import { CLAN_DISCIPLINES, listsOn, ownDisciplines, choices, clanOf, giftSources, giftNames, rowsOn, rowFor, setRow } from './lists.js';
import { addonOf, typeOf, hasVitae, donorClan, familyOf, kinTribe, heritageOf, isRealm, KITH_REALM, FOMOR_COMMON, DELIRIUM, PHYSICAL, hasPower } from './addons.js';
import { abilitiesOf, affinityOf, backgroundNote, blockedNote, isBatini, pathParts, tribeRules } from './course.js';
import { computeCreation } from './creation.js';
import { startingLimit } from './starting.js';
import { humanType, rulesKey } from './human.js';
import { QUICK_ROLES } from './quickstart.js';
import { FELLOWSHIPS, fellowshipOf } from './starters.js';
import { PRACTICE_ABILITIES, suits, practices } from './paths.js';
import { MAGIC_ABILITIES } from './course.js';
import { wordsFor } from './words.js';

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
/** What each kith's Birthrights use, or never botch (C20 p.89-113). Dots a kith gives for free are left out. */
const KITH = {
  Boggan: [89, 'Perception', 'Crafts, Empathy', ''], Clurichaun: [91, '', '', ''], Eshu: [93, '', 'Performance, Empathy', ''], Nocker: [95, 'Intelligence', 'Crafts, Intimidation', ''], Piskie: [97, '', '', ''], Pooka: [99, 'Perception', 'Empathy, Subterfuge', ''], Redcap: [101, 'Dexterity', 'Intimidation, Brawl', ''],
  Satyr: [103, '', 'Athletics', ''], Selkie: [105, 'Dexterity', '', ''], 'Arcadian Sidhe': [107, 'Appearance', '', ''], 'Autumn Sidhe': [109, 'Appearance', 'Etiquette, Politics', ''], Sluagh: [111, 'Perception, Dexterity', 'Athletics, Kenning, Alertness', ''], Troll: [113, '', 'Athletics, Alertness', '']
};
/** What a clan looks for in a ghoul, and what the revenant families are like (Ghouls & Revenants p.55-112). */
const GHOUL = {
  Assamite: [55, '', 'Brawl, Melee', ''], Brujah: [57, 'Social, Physical', '', 'Allies, Contacts'], 'Followers of Set': [59, 'Social', '', ''], Gangrel: [61, 'Physical', 'Animal Ken', 'Allies, Resources'], Giovanni: [63, '', '', ''], Lasombra: [65, '', '', ''], Malkavian: [67, 'Mental', '', ''],
  Nosferatu: [69, 'Social', '', 'Allies, Contacts'], Ravnos: [71, '', '', 'Resources, Retainers, Contacts'], Toreador: [73, 'Appearance, Charisma, Manipulation', '', ''], Tremere: [75, 'Mental', '', 'Mentor'], Tzimisce: [77, 'Mental, Physical', '', ''], Ventrue: [79, 'Mental, Social', '', 'Resources, Influence']
};
const FAMILY = {
  Bratovich: [90, 'Physical, Mental', '', 'Retainers'], 'D’Habi': [92, 'Physical, Mental', 'Occult', ''], Ducheski: [94, '', 'Crafts, Technology, Science, Occult', ''], Enrathi: [96, '', '', ''], Grimaldi: [98, '', '', 'Allies, Contacts, Influence, Fame, Resources, Retainers'], 'Kairouan Brotherhood': [100, '', '', ''],
  Obertus: [102, 'Mental', 'Occult, Academics, Investigation', ''], Oprichniki: [104, 'Physical', 'Brawl, Melee, Firearms', ''], Rafastio: [106, 'Mental', 'Occult', ''], Rossellini: [108, 'Mental', '', 'Contacts, Mentor, Resources'], 'Servants of Anushin-Rawan': [110, '', '', ''], Zantosa: [112, 'Charisma', 'Performance', '']
};
const same = (table, name) => Object.keys(table).find(t => name && plain(t) === plain(name)) || '';
function kin(st) {
  const type = typeOf(st), pack = (row, why) => { const [, a, b, c] = row; return { why, attrs: split(a), abis: split(b), backs: split(c) }; };
  if (st.splat === 'vampire') { const c = clanOf(st); return CLAN[c] ? pack(CLAN[c], `common among the ${c} (V20 p.${CLAN[c][0]})`) : null; }
  const tribe = st.splat === 'werewolf' ? same(TRIBE, text(st, 'char_tribe')) : (type === 'Kinfolk' ? same(TRIBE, text(st, 'char_kin')) : '');
  if (tribe) return pack(TRIBE[tribe], `common among the ${tribe} (W20 p.${TRIBE[tribe][0]})`);
  const kith = st.splat === 'changeling' ? same(KITH, text(st, 'char_kith')) : heritageOf(st);
  if (kith) return pack(KITH[kith], `helps with what ${/^[AEIOU]/.test(kith) ? 'an' : 'a'} ${kith} is born with (C20 p.${KITH[kith][0]})`);
  const family = familyOf(st), clan = donorClan(st);
  if (family) return pack(FAMILY[family], `common in your family (Ghouls & Revenants p.${FAMILY[family][0]})`);
  if (clan) return pack(GHOUL[clan], `what the ${clan} look for in a ghoul (Ghouls & Revenants p.${GHOUL[clan][0]})`);
  return null;
}

/* ---------- how a mage's or sorcerer's people work ---------- */

/** The practices each group is built on, most central first (M20 p.149-223). */
const GROUP_PRACTICES = [
  [/akash/i, 149, 'Martial Arts, Yoga, Craftwork, Faith'], [/celestial|chorus/i, 151, 'Faith, High Ritual Magick'], [/ecstasy|sahajiya/i, 153, 'Crazy Wisdom, Gutter Magick, Yoga, Martial Arts'], [/dreamspeak|kha.?vadi/i, 155, 'Shamanism, Medicine-Work, Craftwork, Crazy Wisdom'], [/euthanat|chakravanti/i, 157, 'Yoga, High Ritual Magick, Medicine-Work, Faith'],
  [/hermes|hermetic/i, 159, 'High Ritual Magick, Alchemy, Dominion'], [/ether/i, 161, 'Weird Science, Craftwork, Hypertech'], [/verbena/i, 163, 'Witchcraft'], [/virtual|adept|mercurial/i, 165, 'Reality Hacking, Hypertech'], [/iteration/i, 187, 'Cybernetics, Craftwork, Hypertech'], [/new world/i, 189, 'Dominion, Martial Arts'], [/progenitor/i, 191, 'Medicine-Work, Hypertech, Cybernetics'],
  [/syndicate/i, 193, 'Art of Desire'], [/void/i, 195, 'Hypertech, Cybernetics, Craftwork, Weird Science'], [/batin/i, 203, 'Faith, Crazy Wisdom, Alchemy, High Ritual Magick'], [/bata.?a/i, 205, 'Voudoun, Faith, Medicine-Work, Craftwork'], [/children of knowledge|solificat/i, 207, 'Alchemy, Craftwork, Crazy Wisdom'], [/hollow/i, 209, 'Gutter Magick, Chaos Magick'],
  [/ngoma/i, 213, 'High Ritual Magick, Faith'], [/orphan/i, 215, 'Gutter Magick'], [/hippolyta/i, 217, 'Medicine-Work, Witchcraft, Shamanism, Martial Arts'], [/taft/i, 219, 'Alchemy, Craftwork, High Ritual Magick'], [/templar/i, 221, 'Faith, Martial Arts'], [/wu lung/i, 223, 'Alchemy, High Ritual Magick, Dominion']
];
/** { names, page, own }: the practice somebody chose, or else those of their group. */
export function waysOf(st) {
  const type = typeOf(st), chosen = st.splat === 'mage' ? text(st, 'focus_practice') : (type === 'Sorcerer' ? practices(text(st, 'practice')).all : ''), known = same(PRACTICE_ABILITIES, chosen);
  if (known) return { names: [known], own: true, page: PRACTICE_ABILITIES[known][0] };
  const g = st.splat === 'mage' || ['Consor', 'Acolyte'].includes(type) ? GROUP_PRACTICES.find(([re]) => re.test(`${text(st, 'char_affiliation')} ${text(st, 'char_sect')}`)) : null;
  return g ? { names: split(g[2]), own: false, page: `M20 p.${g[1]}` } : null;
}
/** Abilities those practices are worked with, the most shared first: [{ name, why, way }]. */
function wayAbilities(st, likes = []) {
  const w = waysOf(st);
  if (!w) return [];
  const all = {};
  w.names.forEach((n, i) => PRACTICE_ABILITIES[n][1].forEach(a => { (all[a] ||= { score: 0, way: n }).score += 3 - i * 0.6; }));
  const at = (n) => { const i = likes.indexOf(plain(n)); return i < 0 ? 0 : 2 - i * 0.2; };
  return Object.entries(all).map(([name, x]) => ({ name, way: x.way, score: x.score + at(name) + (/^(esoterica|occult|martialarts|science|computer|technology|medicine|leadership)$/.test(plain(name)) ? 0.5 : 0), why: `${x.way} ${/s$/.test(x.way) && x.way !== 'Cybernetics' ? 'use' : 'uses'} it, ${w.own ? 'and that is how you work' : `the way of your group (${w.page})`}` })).sort((a, b) => b.score - a.score);
}

/** The Attributes an Ability is usually rolled with, from the everyday rolls in the books. */
const WITH = Object.fromEntries('Academics:Intelligence; Alertness:Perception,Wits; Animal Ken:Charisma,Manipulation; Art:Perception,Charisma; Athletics:Dexterity,Strength,Stamina; Awareness:Perception; Brawl:Dexterity,Strength; Bureaucracy:Intelligence,Manipulation; Computer:Intelligence,Wits; Cosmology:Intelligence; Crafts:Dexterity,Intelligence; Drive:Dexterity,Wits; Empathy:Perception,Charisma; Enigmas:Intelligence,Wits; Esoterica:Intelligence; Etiquette:Charisma,Manipulation; Expression:Charisma,Perception,Manipulation; Finance:Intelligence; Firearms:Dexterity; Gremayre:Intelligence; Hypertech:Intelligence; Intimidation:Manipulation,Charisma,Strength; Investigation:Perception,Intelligence; Kenning:Perception; Larceny:Dexterity,Wits; Law:Intelligence; Leadership:Charisma; Martial Arts:Dexterity; Medicine:Intelligence,Dexterity; Meditation:Wits; Melee:Dexterity; Occult:Intelligence,Perception; Performance:Charisma,Dexterity; Persuasion:Charisma; Politics:Intelligence,Manipulation; Primal-Urge:Perception,Stamina; Research:Intelligence; Rituals:Wits,Intelligence; Science:Intelligence; Stealth:Dexterity,Wits; Streetwise:Charisma,Wits; Subterfuge:Manipulation,Appearance,Wits; Survival:Perception,Wits; Technology:Intelligence,Dexterity'.split('; ').map(r => { const [a, l] = r.split(':'); return [plain(a), split(l)]; }));
const withOf = (ability) => WITH[plain(ability)] || [];
/** Attributes a list of Abilities leans on, most leaned on first: [{ name, by }]. */
function leanedOn(names) {
  const all = {};
  names.forEach((n, i) => withOf(n).forEach((a, j) => { const x = (all[a] ||= { score: 0, by: [] }); x.score += (3 - j) / (1 + i * 0.15); if (j < 2) x.by.push(n); }));
  return Object.entries(all).filter(([, x]) => x.by.length).sort((a, b) => b[1].score - a[1].score).map(([name, x]) => ({ name, by: x.by.slice(0, 2) }));
}
const uses_ = (by) => `${list(by)} ${by.length > 1 ? 'use' : 'uses'} it`;

/* ---------- what goes with a trait by theme: this project's own, never a claim about dice ---------- */

const themes = (s) => Object.fromEntries(s.split('; ').map(r => { const [k, l] = r.split(':'); return [k, split(l)]; }));
const GOES = {
  Backgrounds: themes('Contacts:Streetwise,Investigation,Etiquette,Subterfuge,Computer; Allies:Empathy,Leadership,Persuasion,Animal Ken; Resources:Finance,Law,Crafts,Science; Influence:Politics,Law,Etiquette,Leadership; Fame:Performance,Expression,Art; Mentor:Occult,Academics,Meditation,Rituals,Gremayre,Medicine; Library:Research,Academics,Occult,Esoterica; Retainers:Leadership,Intimidation,Etiquette; Armory:Firearms,Melee; Backup:Firearms,Leadership; Alternate Identity:Subterfuge,Larceny; Arcane:Stealth; Spies:Stealth,Subterfuge; Herd:Streetwise,Empathy,Performance; Domain:Streetwise,Survival; Status:Etiquette,Politics; Sanctum:Science,Esoterica,Technology,Crafts; Chantry:Etiquette,Cosmology; Cult:Expression,Leadership,Performance; Rites:Rituals,Occult; Kinfolk:Empathy,Animal Ken,Leadership; Fetish:Occult,Crafts; Spirit Heritage:Enigmas,Animal Ken; Dreamers:Performance,Expression,Empathy; Retinue:Leadership,Etiquette; Title:Etiquette,Politics; Holdings:Gremayre,Etiquette,Survival; Chimera:Kenning,Animal Ken,Crafts; Treasures:Crafts,Larceny,Gremayre; Remembrance:Gremayre,Academics,Enigmas; Majordomo:Leadership,Etiquette; Double Life:Subterfuge,Empathy; Equipment:Crafts,Technology,Firearms; Artifact:Occult,Crafts; Haunt:Occult; Eidolon:Meditation; Base of Operations:Technology,Crafts,Survival; Guide:Occult,Awareness; Wonder:Crafts,Esoterica; Node:Cosmology,Awareness; Certification:Law,Firearms,Medicine; Faerie Blood:Awareness'),
  Spheres: themes('Correspondence:Computer,Drive,Streetwise,Stealth; Entropy:Occult,Streetwise,Investigation; Forces:Science,Technology,Firearms,Martial Arts; Life:Medicine,Survival,Athletics; Matter:Crafts,Technology,Science; Mind:Empathy,Subterfuge,Expression,Leadership,Intimidation; Prime:Esoterica,Occult,Meditation; Spirit:Cosmology,Occult,Awareness; Time:Meditation,Art,Research,Alertness'),
  Arts: themes('Autumn:Intimidation,Survival; Chicanery:Subterfuge,Larceny; Chronos:Enigmas,Science; Contract:Law,Politics,Etiquette; Dragon’s Ire:Melee,Brawl,Firearms; Legerdemain:Larceny,Crafts,Technology; Metamorphosis:Animal Ken,Performance; Naming:Gremayre,Academics,Occult; Oneiromancy:Kenning,Empathy; Primal:Animal Ken,Survival,Medicine; Pyretics:Crafts,Science; Skycraft:Survival,Science; Soothsay:Enigmas,Empathy,Investigation,Occult; Sovereign:Leadership,Intimidation,Etiquette; Spring:Medicine,Empathy; Summer:Performance,Expression; Wayfare:Athletics,Stealth,Drive; Winter:Intimidation,Stealth'),
  Numina: themes('Alchemy:Science,Medicine,Crafts; Conjuration:Occult,Larceny; Conveyance:Drive,Athletics; Divination:Occult,Awareness,Empathy; Ephemera:Occult,Awareness; Enchantment:Crafts,Technology; Fascination:Subterfuge,Expression,Empathy; Fortune:Occult,Finance,Streetwise; Healing:Medicine,Empathy; Hellfire:Science,Occult,Intimidation; Illusion:Expression,Performance,Subterfuge; Mortal Necromancy:Occult,Medicine; Necronics:Technology,Computer; Oneiromancy:Empathy,Occult; Shadows:Stealth,Occult; Shapeshifting:Animal Ken,Survival; Weather Control:Survival,Science; Animal Psychics:Animal Ken; Astral Projection:Awareness,Occult; Biocontrol:Athletics,Medicine; Clairvoyance:Alertness,Investigation; Cyberkinesis:Computer,Technology; Cyberpathy:Computer; Precognition:Awareness,Occult; Psychic Healing:Medicine,Empathy; Psychic Hypnosis:Subterfuge,Leadership,Intimidation; Psychic Invisibility:Stealth; Psychokinesis:Brawl,Athletics; Psychometry:Investigation,Awareness; Psychoportation:Larceny,Stealth; Pyrokinesis:Science,Intimidation,Firearms; Telepathy:Empathy,Subterfuge'),
  Arcanoi: themes('Argos:Athletics,Stealth; Castigate:Empathy,Medicine; Embody:Expression,Performance; Fatalism:Occult,Enigmas,Investigation; Inhabit:Technology,Crafts,Computer; Keening:Performance,Expression; Lifeweb:Investigation,Awareness; Moliate:Crafts,Medicine; Outrage:Brawl,Athletics,Melee; Pandemonium:Intimidation,Occult; Phantasm:Expression,Empathy; Puppetry:Subterfuge,Persuasion; Usury:Bureaucracy,Politics'),
  Powers: themes('Claws and Fangs:Brawl; Body-Barbs:Brawl; Extra Limbs:Brawl; Lashing Tail:Brawl; Chameleon Coloration:Stealth; Footpads:Stealth; Shadowplay:Stealth; Invisibility:Stealth; Animal Control:Animal Ken; Deception:Subterfuge; Echoes of Wrath:Intimidation; Eyes of the Wyrm:Intimidation; Roar of the Wyrm:Intimidation; Frog Tongue:Athletics; Nimbleness:Athletics; Mind Blast:Alertness; Sense the Unnatural:Occult; Noxious Breath:Medicine; Infectious Touch:Melee; Rat Head:Larceny; Extra Speed:Firearms; Regeneration:Survival'),
  Bestowments: themes('Tinker:Crafts,Technology; Heart of Fear:Intimidation; Animal Speech:Animal Ken; Incredible Might:Brawl,Melee,Athletics; Courtly Grace:Etiquette,Performance; This Is True:Subterfuge,Leadership,Law; Soothing Aura:Empathy,Medicine; Just In Time:Drive,Streetwise; Cry For Aid:Stealth')
};
/** What goes best with the Abilities somebody is good at: [{ name, why }]. */
export function goesWith(st, kind, offered = Object.keys(GOES[kind] || {})) {
  const all = abilitiesOf(st).filter(a => a.dots >= 2), at = (n) => all.find(a => plain(a.name) === plain(n));
  return offered.map((name, i) => { const l = Object.entries(GOES[kind] || {}).find(([k]) => plain(k) === plain(name))?.[1] || [], best = l.map((n, j) => ({ a: at(n), s: (at(n)?.dots || 0) - j * 0.3 })).filter(x => x.a).sort((a, b) => b.s - a.s)[0]; return best ? { name, i, s: best.s, why: `goes with your ${best.a.name} ${best.a.dots}` } : null; })
    .filter(Boolean).sort((a, b) => b.s - a.s || a.i - b.i);
}

/** A kith's own Realm is 1 easier (C20 p.89-113). */
const REALM = KITH_REALM;

/* ---------- who somebody is: the type they chose, their job, or what their dots look like ---------- */

/** [words in the concept, type, Abilities, Backgrounds, Attributes the work needs]. This project's own. */
const JOBS = [
  [/con[ -]?artist/i, 'face', 'Subterfuge, Etiquette, Law', 'Contacts, Influence, Resources', 'Manipulation, Wits'],
  [/journalist|reporter|blogger|photographer/i, 'investigator', 'Investigation, Subterfuge, Expression', 'Contacts, Fame', 'Perception, Manipulation'], [/detective|police|\bcop\b|sheriff|inspector|investigator|private eye/i, 'investigator', 'Investigation, Firearms, Law', 'Contacts, Backup, Allies', 'Perception, Wits'],
  [/doctor|nurse|medic\b|paramedic|surgeon|vet\b|midwife|healer|pharmacist|counselor/i, 'healer', 'Medicine, Science, Empathy', 'Contacts, Resources', 'Intelligence, Dexterity'], [/soldier|marine|veteran|\bguard|mercenary|sniper|reservist/i, 'soldier', 'Firearms, Alertness, Melee', 'Allies, Backup, Contacts', 'Stamina, Dexterity'],
  [/thief|burglar|smuggler|spy|assassin|pickpocket|locksmith|runaway/i, 'sneak', 'Stealth, Larceny, Alertness', 'Contacts, Alternate Identity', 'Dexterity, Wits'], [/hacker|programmer|developer|engineer|mechanic|technician|inventor|repairer|repairman/i, 'tech', 'Computer, Crafts, Technology, Science', 'Resources, Contacts', 'Intelligence, Dexterity'],
  [/professor|teacher|student|scholar|librarian|historian|scientist|researcher|archaeologist|curator/i, 'scholar', 'Academics, Science, Occult', 'Library, Mentor, Contacts', 'Intelligence, Perception'],
  [/painter|sculptor|illustrator|designer|tattoo artist|potter|\bartist\b/i, 'artist', 'Expression, Crafts, Art', 'Fame, Contacts, Dreamers', 'Perception, Dexterity'], [/poet|writer|novelist|author/i, 'artist', 'Expression, Academics, Empathy', 'Fame, Contacts, Dreamers', 'Intelligence, Perception'], [/dancer/i, 'artist', 'Performance, Athletics, Expression', 'Fame, Contacts, Dreamers', 'Dexterity, Stamina'],
  [/singer|musician|pianist|guitarist|actor|actress|bard/i, 'artist', 'Performance, Expression, Art', 'Fame, Contacts, Dreamers', 'Charisma, Manipulation'],
  [/priest|nun\b|monk|pastor|preacher|cultist|prophet|chaplain/i, 'mystic', 'Occult, Empathy, Expression', 'Allies, Mentor', 'Charisma, Wits'], [/fortune.?teller|medium|witch|occultist|mystic|shaman|tarot reader|psychic/i, 'mystic', 'Occult, Awareness, Empathy', 'Mentor, Contacts', 'Perception, Manipulation'],
  [/farmer|ranger|trapper|sailor|fisherman|drifter|homeless|scavenger|hitchhiker|storm chaser|prepper/i, 'survivor', 'Survival, Animal Ken, Alertness', 'Allies, Contacts', 'Stamina, Perception'], [/lawyer|judge|diplomat|politician|con ?artist|gambler|salesman|car dealer|bartender|radio host|publicist|promoter|socialite/i, 'face', 'Subterfuge, Etiquette, Law', 'Contacts, Influence, Resources', 'Manipulation, Wits'],
  [/manager|\bceo\b|banker|captain|mayor|noble|boss|organizer|coach|owner|activist/i, 'leader', 'Leadership, Politics, Finance', 'Resources, Influence, Retainers', 'Charisma, Manipulation'], [/boxer|bouncer|thug|brawler|gangster|fighter|wrestler|biker|dock worker|bodyguard|vigilante/i, 'bruiser', 'Brawl, Intimidation, Streetwise', 'Contacts, Allies', 'Strength, Stamina'], [/driver|courier|pilot|racer/i, 'sneak', 'Drive, Streetwise, Alertness', 'Contacts, Resources', 'Dexterity, Wits']
];
export function jobOf(st) {
  const said = `${text(st, 'char_concept')} ${text(st, 'char_occupation')} ${text(st, 'char_life')}`;
  for (const [re, role, abis, backs, attrs] of JOBS) { const m = re.exec(said); if (m) return { word: m[0].toLowerCase().replace('ceo', 'CEO'), role, attrs: split(attrs), abis: split(abis), backs: split(backs) }; }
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
export const PATHS = byRole({ healer: 'Healing, Alchemy, Divination', bruiser: 'Hellfire, Shapeshifting', soldier: 'Hellfire, Conjuration', sneak: 'Illusion, Shadows, Conveyance', face: 'Fascination, Illusion', leader: 'Fascination, Fortune', investigator: 'Divination, Ephemera', mystic: 'Divination, Ephemera, Oneiromancy', tech: 'Enchantment, Conjuration, Necronics', artist: 'Illusion, Fascination', scholar: 'Alchemy, Summoning, Binding, and Warding, Fortune, Divination', survivor: 'Healing, Weather Control, Shapeshifting' });
export const PHENOMENA = byRole({ healer: 'Psychic Healing, Biocontrol, Telepathy', bruiser: 'Psychokinesis, Biocontrol, Pyrokinesis', soldier: 'Pyrokinesis, Precognition, Psychokinesis', sneak: 'Psychic Invisibility, Psychoportation, Clairvoyance', face: 'Psychic Hypnosis, Telepathy, Precognition', leader: 'Telepathy, Psychic Hypnosis, Clairvoyance', investigator: 'Psychometry, Clairvoyance, Telepathy', mystic: 'Precognition, Clairvoyance, Telepathy', tech: 'Cyberkinesis, Psychokinesis, Clairvoyance', artist: 'Telepathy, Psychometry, Precognition', scholar: 'Clairvoyance, Psychometry, Telepathy', survivor: 'Biocontrol, Precognition, Psychokinesis' });
/** For a fomor and for somebody enchanted. */
export const FREAKS = byRole({ healer: 'Regeneration, Numbing', bruiser: 'Claws and Fangs, Regeneration, Extra Speed', soldier: 'Extra Speed, Regeneration, Darksight', sneak: 'Chameleon Coloration, Footpads, Shadowplay', face: 'Deception, Echoes of Wrath', leader: 'Echoes of Wrath, Deception', investigator: 'Sense the Unnatural, Darksight', mystic: 'Sense the Unnatural, Mind Blast', tech: 'Darksight, Numbing', artist: 'Deception, Mind Blast', scholar: 'Sense the Unnatural, Mind Blast', survivor: 'Animal Control, Darksight, Regeneration' });
export const BOONS = byRole({ healer: 'Soothing Aura', bruiser: 'Incredible Might, Heart of Fear', soldier: 'Incredible Might, Just In Time', sneak: 'Cry For Aid, Just In Time', face: 'Courtly Grace, This Is True', leader: 'This Is True, Courtly Grace', investigator: 'This Is True, Just In Time', mystic: 'Animal Speech, Soothing Aura', tech: 'Tinker', artist: 'Courtly Grace, Soothing Aura', scholar: 'This Is True, Tinker', survivor: 'Animal Speech, Cry For Aid' });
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

const OWN = (st) => (st.splat === 'vampire' ? CLAN_DISCIPLINES[clanOf(st)] || [] : (hasVitae(st) ? ownDisciplines(st).filter(d => DISCIPLINE[d]) : []));
/** Attributes and Abilities by what this character is, in the order the reasons count. The type comes last. */
function attributeIdeas(st, role) {
  const kind = kindOf({ ...st, dots: {} }, role), type = QUICK_ROLES.find(r => r.key === kind?.key), home = kin(st), job = jobOf(st);
  const word = Object.fromEntries(Object.entries(ATTRIBUTES).map(([n, k]) => [k, n])), order = type ? type.attr.flatMap(g => type.attrOrder[g].map(a => word[a])) : Object.keys(ATTRIBUTES);
  const sorted = (l) => [...l].sort((a, b) => order.indexOf(a) - order.indexOf(b));
  const uses = {}; // Attribute: the powers that lean on it
  const count = (names, table) => names.forEach(n => new Set((table[n] || []).map(p => p[0]).filter(Boolean)).forEach(a => (uses[a] ||= []).push(n)));
  count(OWN(st), DISCIPLINE);
  if (st.splat === 'werewolf') count([...new Set(giftSources(st).flatMap(giftNames))], GIFT);
  const powers = Object.entries(uses).filter(([, l]) => l.length > (st.splat === 'werewolf' ? 2 : 0)).sort((a, b) => b[1].length - a[1].length || order.indexOf(a[0]) - order.indexOf(b[0]))
    .map(([name, l]) => ({ name, why: st.splat === 'werewolf' ? `${l.length} of the Gifts you can start with use it` : uses_(l) }));
  const who = typeOf(st) === 'Sorcerer' ? fellowshipOf(text(st, 'char_affiliation')) : null, cast = typeOf(st) === 'Sorcerer' && text(st, 'cast_attr');
  const casts = cast ? [{ name: cast, why: 'you cast your magic with it' }] : (who ? sorted(who[2]).map(name => ({ name, why: `your society casts with it (M20 Sorcerer p.${who[1]})` })) : []);
  const w = waysOf(st), ways = w ? leanedOn(wayAbilities(st, type?.picks).slice(0, 6).map(a => a.name)).map(x => ({ name: x.name, why: `${uses_(x.by)}, and your ${w.own ? 'practice' : 'group'} needs ${x.by.length > 1 ? 'them' : 'it'} (${w.page})` })) : [];
  const good = abilitiesOf(st).filter(a => a.dots >= 3), dots = leanedOn(good.map(a => a.name)).map(x => ({ name: x.name, why: `your ${uses_(x.by)}` }));
  const mine = typeOf(st) === 'Sorcerer' && !casts.length ? sorted(['Intelligence', 'Wits', 'Perception', 'Charisma', 'Manipulation']).slice(0, 1).map(name => ({ name, why: 'you can cast with it, so one high one is worth a lot' })) : [];
  return { type: type ? order.slice(0, 3).map(name => ({ name, why: kind.why })) : [], own: [casts, home ? sorted(expand(home.attrs)).map(name => ({ name, why: home.why })) : [], powers, ways, mine, (job?.attrs || []).map(name => ({ name, why: `${an(job.word)} needs it` })), dots] };
}
function abilityIdeas(st, role, sheet, traits) {
  const kind = kindOf(st, role), type = QUICK_ROLES.find(r => r.key === kind?.key), job = jobOf(st), home = kin(st), likes = type?.picks || [], uses = {};
  OWN(st).forEach(d => DISCIPLINE[d].filter(p => p[1] && attr(st, p[0]) >= 2).forEach(p => { if (!uses[p[1]]?.includes(d)) (uses[p[1]] ||= []).push(d); }));
  if (st.splat === 'werewolf') [...new Set(giftSources(st).flatMap(giftNames))].forEach(g => (GIFT[g] || []).filter(p => p[1] && (!p[0] || attr(st, p[0]) >= 3)).forEach(p => (uses[p[1]] ||= []).push(g)));
  const powers = Object.entries(uses).sort((a, b) => b[1].length - a[1].length).map(([name, l]) => ({ name, why: `${uses_(l.slice(0, 2))}${st.splat === 'werewolf' && l.length > 2 ? `, and ${l.length - 2} more` : ''}` }));
  const at = (n) => { const i = likes.indexOf(plain(n)); return i < 0 ? 9 : i; };
  const magic = typeOf(st) === 'Sorcerer' && !abilitiesOf(st).some(a => a.dots >= 3 && MAGIC_ABILITIES.includes(a.name)) ? [...(waysOf(st) ? [] : MAGIC_ABILITIES)].sort((a, b) => at(a) - at(b)).slice(0, 3).map(name => ({ name, why: 'a Path can rest on it, and no Path goes above it (M20 Sorcerer p.12)', most: 3 })) : [];
  const top = Object.keys(ATTRIBUTES).filter(a => attr(st, a) >= 3).sort((a, b) => attr(st, b) - attr(st, a));
  const dots = sheet.map(t => ({ name: t.name, a: top.find(a => withOf(t.name)[0] === a) })).filter(x => x.a).sort((x, y) => attr(st, y.a) - attr(st, x.a) || at(x.name) - at(y.name)).map(x => ({ name: x.name, why: `goes with your ${x.a} ${attr(st, x.a)}` }));
  const faith = typeOf(st) === 'Kinain' ? [{ name: 'Awareness', why: 'you see things others can\u2019t' }] : (typeOf(st) === 'Ghoul' ? [{ name: 'Occult', why: 'you have to know what feeds you' }] : []);
  const kenning = st.splat === 'changeling' ? [{ name: 'Kenning', why: 'without it you miss most things fae' }] : [];
  const spot = computeCreation(st).abilities.left <= 12 ? weakSpot(st, traits) : null; // half way, and still nothing to notice or dodge with
  return { type: type ? type.picks.slice(0, 6).map((name, i) => ({ name, why: kind.why, most: i ? 2 : 3 })) : [], own: [spot ? [spot] : [], magic, wayAbilities(st, likes), (job?.abis || []).map((name, i) => ({ name, why: `${an(job.word)} needs it`, most: i ? 2 : 3 })), powers, (home?.abis || []).map(name => ({ name, why: home.why })), kenning, faith, dots] };
}
/** What this character leans to, for "Do the rest for me": { attrs: { str: weight }, abis: { plainname: weight } }. */
export function leanings(st, role = '', traits = []) {
  const sheet = traits.filter(t => /_abi_/.test(t.id)), out = { attrs: {}, abis: {} };
  attributeIdeas(st, role).own.forEach(l => l.slice(0, 3).forEach((x, i) => { const k = ATTRIBUTES[x.name]; if (k) out.attrs[k] = (out.attrs[k] || 0) + 1.5 - i * 0.4; }));
  abilityIdeas(st, role, sheet, traits).own.forEach(l => l.slice(0, 4).forEach((x, i) => { const k = plain(x.name); out.abis[k] = (out.abis[k] || 0) + 3 - i * 0.6; }));
  return out;
}
/** Reasons of this character's own first; the type fills what is left, and always keeps a place for itself. */
function blend(own, type) {
  const mine = own.filter(l => l.length);
  if (!type.length) return mix(mine);
  const two = mix(mine, 2), more = type.find(t => !two.some(o => plain(o.name) === plain(t.name)));
  return mix([two, more ? [more] : [], ...mine, type].map((l, i) => (i < 2 ? l : l.filter(x => !two.includes(x)))), 3);
}

/** traits: [{ id, name }] of the sheet. */
export function suitAttributes(st, { role = '' } = {}) {
  if (!computeCreation(st)?.attributes.left) return [];
  const { own, type } = attributeIdeas(st, role), id = (n) => `${st.splat}_attr_${ATTRIBUTES[n]}`, able = (l) => l.filter(x => ATTRIBUTES[x.name] && attr(st, x.name) < 3 && fitsDot(st, id(x.name), x.name));
  return blend(own.map(able), able(type)).map(x => ({ ...x, id: id(x.name) }));
}

export function suitAbilities(st, { role = '', traits = [] } = {}) {
  if (!computeCreation(st)?.abilities.left) return [];
  const sheet = traits.filter(t => /_abi_/.test(t.id)), at = (n) => sheet.find(t => plain(t.name) === plain(n)), { own, type } = abilityIdeas(st, role, sheet, traits);
  const able = (l) => l.map(x => ({ ...x, id: at(x.name)?.id, name: at(x.name)?.name })).filter(x => x.id && val(st, x.id) < (x.most || 2) && fitsDot(st, x.id, x.name));
  return blend(own.map(able), able(type)).map(({ name, why, id, most }) => ({ name, why, id, ...(most ? { most } : {}) }));
}

export function suitBackgrounds(st, { role = '' } = {}) {
  const lists = listsOn(st), part = Object.keys(lists).find(p => lists[p][0] === 'Backgrounds');
  if (!part || !left(st, 'Backgrounds')) return [];
  const offered = choices(st, part).flatMap(g => g.items), kind = kindOf(st, role), job = jobOf(st), home = kin(st), needs = tribeRules(st)?.needs || { 'Silver Fangs': ['Pure Breed', 1] }[kinTribe(st)];
  const extra = { mage: ['Avatar', 'raises the Quintessence you start with'], wraith: ['Memoriam', 'raises the Pathos you start with'], Consor: ['Mentor', 'a consor needs 1: the mage you work with'], Kinain: ['Faerie Blood', 'lets you learn more Arts later'], Ghoul: ['Domitor', 'says who feeds you'] }[typeOf(st) || st.splat];
  const own = [needs ? [{ name: needs[0], why: `your tribe needs ${needs[1]}`, need: needs[1] }] : [], (home?.backs || []).map(name => ({ name, why: home.why })), extra ? [{ name: extra[0], why: extra[1] }] : [], (job?.backs || []).map(name => ({ name, why: `${an(job.word)} would have it` })), goesWith(st, 'Backgrounds', offered.map(o => o.name))];
  const able = (l) => l.map(x => ({ ...x, name: offered.find(o => plain(o.name) === plain(x.name))?.name })).filter(x => x.name && (rowFor(st, part, x.name)?.dots || 0) < (x.need || 2) && !blockedNote(backgroundNote(st, x.name)) && !/discouraged|double|serve|animals/.test(backgroundNote(st, x.name)) && fitsRow(st, part, x.name));
  return blend(own.map(able), able(kind ? BACKGROUNDS[kind.key].map(name => ({ name, why: kind.why })) : [])).map(x => ({ name: x.name, why: x.why, part }));
}

/** Disciplines, Numina, Arts and Arcanoi. Somebody with two of them sees both ways on: raise one, or start another. */
export function suitPowers(st, part, { role = '' } = {}) {
  const kindName = listsOn(st)[part]?.[0], label = kindName;
  if (!['Disciplines', 'Numina', 'Arts', 'Arcanoi', 'Powers', 'Bestowments'].includes(kindName)) return [];
  const type = humanType(st)?.key, kind = kindOf(st, role), group = choices(st, part), offered = (kindName === 'Disciplines' && group.length > 1 ? group.slice(0, 1) : group).flatMap(g => g.items.map(i => i.name));
  if (type === 'Kinain' && !left(st, 'Arts')) return kinainRealms(st, part, kind);
  if (!left(st, label)) return [];
  const mine = rowsOn(st, part).filter(r => r.dots && !(kindName === 'Arts' && isRealm(r.name)));
  const name = (n) => offered.find(o => plain(o.replace(/\s*\(Hunters Hunted II\)$/, '')) === plain(n)), dice = (table) => offered.map(n => ({ name: n, ...lean(st, table[n.replace(/\s*\(Hunters Hunted II\)$/, '')]) })).filter(x => x.why).sort((a, b) => b.score - a.score);
  const taste = (table) => (kind ? table[kind.key].map(n => ({ name: name(n), why: kind.why })) : []), goes = () => goesWith(st, kindName, offered.map(o => o));
  let own = [], typed = [], most = 3;
  if (kindName === 'Disciplines') { own = [dice(DISCIPLINE)]; most = st.splat === 'vampire' && offered.length <= 3 ? 1 : 2; if (addonOf(st)) own[0] = own[0].filter(x => plain(x.name) !== 'potence' && (ownDisciplines(st).length || PHYSICAL.includes(x.name))); if (!own[0].length && addonOf(st)) own = [[{ name: 'Fortitude', why: 'any ghoul can learn it, and it keeps you alive' }, { name: 'Celerity', why: 'any ghoul can learn it' }].filter(x => offered.includes(x.name))]; }
  else if (kindName === 'Powers') { own = [FOMOR_COMMON.some(n => hasPower(st, n)) ? [] : [{ name: 'Armored Skin', why: 'you need one of three, and this one is always useful (W20 p.429)' }], hasPower(st, DELIRIUM) ? [] : [{ name: DELIRIUM, why: 'nearly every fomor has it (W20 p.429)' }], goes()]; typed = taste(FREAKS); }
  else if (kindName === 'Bestowments') { own = [goes()]; typed = taste(BOONS); }
  else if (kindName === 'Arts') { own = [goes()]; typed = taste(ARTS); }
  else if (kindName === 'Arcanoi') { own = [goes()]; typed = taste(GHOSTS); }
  else if (type === 'Psychic') { own = [goes()]; typed = taste(PHENOMENA); }
  else if (type === 'Sorcerer') {
    const who = fellowshipOf(text(st, 'char_affiliation')), g = goes();
    const both = who ? taste(PATHS).filter(x => who[3].includes(x.name)).map(x => ({ ...x, why: `taught by your society, and ${x.why}` })) : [];
    own = who ? [[...both, ...g.filter(x => who[3].includes(x.name)).map(x => ({ name: x.name, why: `taught by your society, and ${x.why}` })), ...who[3].filter(n => !g.some(x => x.name === n)).map(n => ({ name: n, why: 'taught by your society' }))]] : [g];
    typed = who ? [] : taste(PATHS);
  } else own = [dice(HUNTER)];
  if (mine.length >= 2 && !['Powers', 'Bestowments'].includes(kindName) && !hasVitae(st)) { // neither is better than the other, so both are shown with what they give
    const has = (x) => mine.some(r => plain(pathParts(r.name).path) === plain(x.name)), says = (n) => wordsFor(kindName, n).replace(/\.$/, '');
    const fresh = [...typed, ...own.flat()].filter(x => x.name && !has(x)).map(x => ({ ...x, why: says(x.name) ? `new for you: ${says(x.name).replace(/^./, c => c.toLowerCase())}` : x.why }));
    own = [[...mine].sort((a, b) => a.dots - b.dots).filter(r => r.dots < 4).map(r => ({ name: r.name, why: 'you have it, and one more dot opens its next power' })).slice(0, 2), fresh.length ? fresh : offered.filter(n => !has({ name: n })).slice(0, 3).map(n => ({ name: n, why: `new for you: ${says(n).replace(/^./, c => c.toLowerCase())}` }))];
    typed = []; most = 3;
  }
  const able = (l) => l.filter(x => x.name && (rowFor(st, part, x.name)?.dots || 0) < 4 && (type === 'Sorcerer' && !rowFor(st, part, x.name) ? true : fitsRow(st, part, x.name)));
  return blend(own.map(able), able(typed)).slice(0, most).map(x => ({ name: x.name, why: x.why, part }));
}
/** A kinain's two Realm dots are lines of the same list. */
function kinainRealms(st, part, kind) {
  if (!left(st, 'Realms')) return [];
  const h = heritageOf(st), has = h && hasPower(st, REALM[h][0]);
  return mix([h && !has ? [{ name: REALM[h][0], why: `your heritage\u2019s own, so it needs your first dot (C20 p.${REALM[h][1]})` }] : [], has || !h ? (kind ? REALMS[kind.key].map(n => ({ name: n, why: kind.why })) : [{ name: 'Actor', why: 'reaches people, so your Art works on them' }]) : []].map(l => l.filter(x => fitsRow(st, part, x.name)))).map(x => ({ name: x.name, why: x.why, part }));
}

/* ---------- what "Do the rest for me" leans on ---------- */

const DISCIPLINES = byRole({ healer: 'Auspex, Presence, Fortitude', bruiser: 'Potence, Fortitude, Celerity', soldier: 'Celerity, Fortitude, Potence', sneak: 'Obfuscate, Celerity, Auspex', face: 'Presence, Dominate, Auspex', leader: 'Dominate, Presence, Fortitude', investigator: 'Auspex, Obfuscate, Dominate', mystic: 'Auspex, Obfuscate, Animalism', tech: 'Auspex, Obfuscate, Fortitude', artist: 'Presence, Auspex, Celerity', scholar: 'Auspex, Dominate, Fortitude', survivor: 'Fortitude, Animalism, Protean' });
/** Three Disciplines that go with a type, best first. */
export const suitDisciplines = (st, role) => DISCIPLINES[kindOf(st, role)?.key] || ['Celerity', 'Fortitude', 'Auspex'];
/** Arts that go with a type first, then with the Abilities. */
export const likedArts = (st, role) => [...new Set([...(kindOf(st, role) ? ARTS[kindOf(st, role).key] : []), ...goesWith(st, 'Arts').slice(0, 2).map(x => x.name)])];
/** Spheres by the group's own, the type, and what goes with the Abilities: plain names, best first, without repeats. */
export function likedSpheres(st, role) {
  const aff = affinityOf(st), kind = kindOf(st, role), by = kind ? SPHERES[kind.key] : [];
  return [...new Set([...(Array.isArray(aff) ? by.filter(n => aff.includes(plain(n))) : []), ...by, ...goesWith(st, 'Spheres').slice(0, 2).map(x => x.name)].map(plain))];
}
/** The kith's own Realm, Actor, and what the type works on. */
export function likedRealms(st, role) {
  const kith = Object.keys(REALM).find(k => plain(text(st, 'char_kith')) === plain(k)), kind = kindOf(st, role);
  return [...new Set([...(kith ? [REALM[kith][0]] : []), 'Actor', ...(kind ? REALMS[kind.key] : [])])].slice(0, 3);
}
/** The most Resources somebody's work explains: 3 for the well paid, 1 for people with next to nothing, otherwise 2. */
export function meansOf(st) {
  const said = `${text(st, 'char_concept')} ${text(st, 'char_occupation')} ${text(st, 'char_life')}`;
  if (/runaway|drifter|homeless|scavenger|hitchhiker|street|struggling|starving|student|squatter|refugee|fallen|crooked|monk|\bnun\b/i.test(said)) return 1;
  return /\bceo\b|banker|lawyer|judge|surgeon|doctor|socialite|politician|diplomat|noble|mayor|owner|publicist|architect|executive|dealer|celebrity|gangster|boss|heir|collector/i.test(said) ? 3 : 2;
}
/** Abilities the first powers are rolled with: [{ power, any: [plain names] }]. Vampires only, who have theirs before they place Abilities. */
export function powerNeeds(st) {
  if (st.splat !== 'vampire') return [];
  const mine = rowsOn(st, 'adv_0').filter(r => r.dots).map(r => same(DISCIPLINE, r.name)).filter(Boolean), names = mine.length ? mine : OWN(st);
  return names.map(power => ({ power, any: plain((DISCIPLINE[power]?.[0] || [])[1]) })).filter(x => x.any).map(x => ({ ...x, any: [x.any] }));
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
  const able = (l) => l.filter(x => id(x.name) in st.dots && val(st, id(x.name)) < 3 && !(isBatini(st) && x.name === 'Entropy') && fitsDot(st, id(x.name), x.name));
  return (need ? mix([able(own)]) : blend([able(own.filter(x => val(st, id(x.name)))).map(x => ({ ...x, why: 'your group\u2019s Affinity, and you have a start in it' })), able(goesWith(st, 'Spheres'))], able(kind ? SPHERES[kind.key].map(n => ({ name: n, why: kind.why })) : []))).map(x => ({ name: x.name, why: x.why, id: id(x.name) }));
}
export function suitRealms(st, { role = '' } = {}) {
  if (st.splat !== 'changeling' || !left(st, 'Realms')) return [];
  const kith = Object.keys(REALM).find(k => plain(text(st, 'char_kith')) === plain(k)), kind = kindOf(st, role), id = (n) => `changeling_adv_2_${plain(n)}`;
  return mix([kith ? [{ name: REALM[kith][0], why: `your kith\u2019s own, so it is easier for you (C20 p.${REALM[kith][1]})` }] : [], val(st, id('actor')) + val(st, id('fae')) ? [] : [{ name: 'Actor', why: 'without Actor or Fae your magic can\u2019t touch people' }], kind ? REALMS[kind.key].map(n => ({ name: n, why: kind.why })) : []].map(l => l.filter(x => id(x.name) in st.dots && val(st, id(x.name)) < 3 && fitsDot(st, id(x.name), x.name)))).map(x => ({ ...x, id: id(x.name) }));
}

/** Societies that cast with what somebody is best at (M20 Sorcerer p.80-95). */
export function suitSocieties(st, { role = '' } = {}) {
  if (text(st, 'char_affiliation')) return [];
  const best = Math.max(...Object.keys(ATTRIBUTES).map(a => attr(st, a))), kind = kindOf(st, role), likes = kind ? PATHS[kind.key] : [];
  if (best < 3) return FELLOWSHIPS.map(f => [f, likes.filter(p => f[3].includes(p))]).filter(([, l]) => l.length).sort((a, b) => b[1].length - a[1].length).slice(0, 3).map(([f, l]) => ({ name: f[0], why: `teaches ${list(l.slice(0, 2))}, and that ${kind.why}` }));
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
const BOOK = { mortal: 'V20', mortal_numina: 'Book of Secrets', mortal_ghoul: 'V20', mortal_revenant: 'V20', mortal_kinfolk: 'W20', mortal_kinain: 'C20', mortal_enchanted: 'C20', mortal_consor: 'Book of Secrets', mortal_acolyte: 'Book of Secrets', vampire: 'V20', werewolf: 'W20', mage: 'Book of Secrets', changeling: 'C20' };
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
