/**
 * course.js: the order each game makes a character in, and the rules a new player meets on the way. No DOM.
 * Checked against V20 p.79-86, W20 p.111-117, M20 p.250-258, C20 p.141-149, Hunters Hunted II p.35-40 and
 * M20 Sorcerer p.12, 54, 103-105. Rules are in this project's own words. Wraith: not checked, the book was not opened.
 */
import { humanType, psychicCap, faithDots } from './human.js';
import { CLAN_DISCIPLINES, clanOf } from './lists.js';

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
const TECHNOCRACY = /iteration|new world|progenitor|syndicate|void|technocra/i;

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
/** A Path carries the Ability it is based on in brackets: "Fortune (Occult)". It is part of the name, so files, links and paper keep it. */
export function pathParts(name) {
  const m = String(name || '').match(/^(.*?)\s*\(([^()]+)\)\s*$/);
  return { path: (m ? m[1] : String(name || '')).trim(), ability: m ? m[2].trim() : '' };
}
/** Every Ability with dots: [{ name, dots }], best first. */
export const abilitiesOf = (st) => Object.keys(st.dots).filter(k => /_(custom_)?abi_/.test(k) && val(st, k) > 0)
  .map(k => ({ id: k, dots: val(st, k), name: /_custom_abi_/.test(k) ? String(st.inputs?.[k.replace(/_dots$/, '_name')] || '').trim() : k.replace(/^.*_abi_\d_/, '').replace(/_/g, ' ').replace(/\b[a-z]/g, x => x.toUpperCase()) }))
  .filter(a => a.name).sort((a, b) => b.dots - a.dots || a.name.localeCompare(b.name));
/** The Abilities people usually work magic with, for the top of a list. Any other can be chosen too. */
export const MAGIC_ABILITIES = ['Occult', 'Academics', 'Science', 'Medicine', 'Crafts', 'Expression', 'Technology', 'Computer', 'Awareness', 'Performance'];
const ratingOf = (st, ability) => abilitiesOf(st).find(a => plain(a.name) === plain(ability))?.dots || 0;

const psychic = (st) => humanType(st)?.key === 'Psychic';
const sorcerer = (st) => humanType(st)?.key === 'Sorcerer';
const sum = (st, re) => Object.keys(st.dots).filter(k => re.test(k)).reduce((s, k) => s + val(st, k), 0);
export const instruments = (st) => text(st, 'focus_instruments').split(/[,;\n]+/).filter(s => s.trim()).length;
export const rituals = (st) => String(st.inputs?.mortal_rituals || '').split(/[;\n]+|\),\s*/).filter(s => s.trim()).length;

const BACKGROUND_RULE = 'What your character has: money, friends, followers. One can take all the dots.';

/** What each book's first step asks for besides the choices the rules need. Blank ones are named, never required. */
const FIRST_STEP = {
  mortal: [['char_concept', 'Concept'], ['char_nature', 'Nature'], ['char_demeanor', 'Demeanor']], vampire: [['char_concept', 'Concept'], ['char_nature', 'Nature'], ['char_demeanor', 'Demeanor']],
  werewolf: [['char_concept', 'Concept']], mage: [['char_concept', 'Concept'], ['char_nature', 'Nature'], ['char_demeanor', 'Demeanor'], ['char_essence', 'Essence']],
  changeling: [['char_court', 'Court'], ['char_legacies', 'Legacies']], wraith: [['char_nature', 'Nature'], ['char_demeanor', 'Demeanor']]
};
export function stillBlank(st) {
  const ask = [...FIRST_STEP[st.splat], ...(psychic(st) || sorcerer(st) ? [['char_affiliation', 'Affiliation']] : []), ...(st.splat === 'vampire' ? [['weakness_box', 'clan weakness']] : [])];
  return ask.filter(([k]) => !text(st, k)).map(([, label]) => label);
}
export const whoRule = (st) => (psychic(st) || sorcerer(st) ? 'This kind of human has no Virtues or Humanity. The book gives Willpower 5 instead (M20 Sorcerer p.104). For a hunter with a small gift, choose Ordinary and buy Numina with Freebies (Hunters Hunted II p.35).'
  : (/metis/i.test(text(st, 'char_breed')) ? 'A metis always has a deformity. Choose one with your Storyteller and write it under Flaws or in your notes (W20 p.74).' : ''));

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
      { key: 'powers', label: 'Paths', groups: ['Numina'], rule: 'Each Path is based on one of your Abilities, the one you work it with, and can\'t go above it. Every Path dot also gives you one ritual, no higher than that Path. Take each lower level first (M20 Sorcerer p.12, 104).' }
    ];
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
      { key: 'focus', label: 'Focus', groups: ['Focus'], rule: 'How your mage does magic. You need a belief, a way of working and at least seven tools (M20 p.256).' },
      { key: 'powers', label: 'Spheres', groups: ['Spheres', 'Arete'], stepper: { id: 'mage_arete_dots', name: 'Arete', min: 1, max: 3 }, rule: `Choose Arete first: no Sphere goes above it, so yours stop at ${arete}. The first dot of Arete is free, the rest cost Freebies, and a new mage stops at 3.${Array.isArray(aff) ? ` Put your first Sphere dot in ${list(aff.map(cap), 'or')}, your group's Affinity.` : ' Your first Sphere dot is your Affinity.'} (M20 p.257)` }
    ];
  }
  if (st.splat === 'changeling') return [
    backgrounds('What your character has: money, friends, a place of their own. A noble needs the Title Background (C20 p.142).'),
    { key: 'powers', label: 'Arts and Realms', groups: ['Arts', 'Realms'], rule: 'An Art is what your magic does. A Realm is who or what it works on, so take the ones you want to affect (C20 p.143).' },
    { key: 'birthright', label: 'Birthright', groups: ['Birthright'], rule: 'Write what your kith can do and its weakness, from its page in C20 p.88 to 113. Your antithesis is the dull thing that hurts your fae side most. A Threshold, your favorite way to gather Glamour, can wait (C20 p.145).' }
  ];
  return [
    backgrounds(),
    { key: 'powers', label: 'Arcanoi', groups: ['Arcanoi'], rule: 'Your ghostly powers. Check the limits in your book.' },
    { key: 'passions', label: 'Passions', groups: ['Passions', 'Fetters'], rule: 'What still ties you to the living. Write "Fetter" in front of a Fetter so it is counted as one.' }
  ];
}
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
export const tableOn = (st) => Boolean(TABLE[st.splat]) && text(st, 'table') === TABLE[st.splat].key && !psychic(st) && !sorcerer(st);
/** The starting numbers of a game as this table plays it. */
export function limitsAt(st, limits) {
  if (!limits || !tableOn(st)) return limits;
  if (st.splat === 'mortal') return { ...limits, attributes: [7, 5, 3] };
  return { ...limits, traits: limits.traits.map(t => ({ ...t, limit: { Disciplines: 4, Backgrounds: 0 }[t.label] ?? t.limit })) };
}

/* ---------- advice, which is never a rule ---------- */

/** What an experienced Storyteller would point out, most important first. Nothing here is required. */
export function advice(st, c) {
  const sp = st.splat, out = [], at = (k) => val(st, `${sp}_attr_${k}`);
  const abi = (...n) => Math.max(0, ...n.map(x => ratingOf(st, x)));
  const wp = val(st, `${sp}_wp_dots`), app = val(st, `${sp}_attr_app`);
  if (!c.attributes.started || !c.abilities.started) return out;
  if (sp === 'werewolf' && val(st, 'werewolf_rage_dots') > wp && wp) out.push('Your Rage is above your Willpower. Until they match, you lose dice when you deal with people (W20 p.146). Willpower costs 1 a dot.');
  if (wp && wp < 4) out.push(`Willpower ${wp} runs out fast, and it is what saves a bad roll. It costs only 1 Freebie a dot.`);
  if (sp === 'mage' && val(st, 'mage_arete_dots') < 2) out.push('With Arete 1 you roll a single die for magic. Many players buy a second dot.');
  if (sp === 'mage' && !named(st, 'mage_adv_1_').some(r => /avatar|genius/i.test(r.name))) out.push('Without the Avatar Background you start with no Quintessence.');
  if (sp === 'changeling' && !abi('Kenning')) out.push('Without Kenning it is hard to spot anything fae.');
  if (sp === 'changeling' && c.traits.find(t => t.label === 'Realms')?.spent && !val(st, 'changeling_adv_2_actor') && !val(st, 'changeling_adv_2_fae')) out.push('With no dots in Actor or Fae, your magic can\'t touch people.');
  if (sorcerer(st)) { const cast = text(st, 'cast_attr').slice(0, 3).toLowerCase(); if (cast && at(cast) && at(cast) < 3) out.push(`You cast with ${text(st, 'cast_attr')}, and it is only ${at(cast)}. A higher one makes every spell safer.`); }
  const fights = abi('Brawl', 'Melee', 'Firearms', 'Martial Arts'), hides = abi('Stealth'), talks = abi('Subterfuge', 'Expression', 'Empathy', 'Leadership', 'Intimidation', 'Etiquette', 'Persuasion', 'Streetwise');
  if (fights < 2 && hides < 2) out.push('When things turn violent you can neither fight nor hide. Two dots in one of them gives you a way out.');
  if (abi('Alertness', 'Awareness') < 1) out.push('With no Alertness, trouble will find you first.');
  if (at('dex') + abi('Athletics') < 4) out.push('You are easy to hit: dodging uses Dexterity and Athletics.');
  if (talks < 2 && app < 3) out.push('You have little to work with when a scene is about talking.');
  if (at('sta') < 2) out.push('With Stamina 1, one good hit can end the fight for you.');
  return out.slice(0, 3);
}

/* ---------- what is still wrong, by step ---------- */

/** { stepKey: [sentence] }: rules a sheet breaks that no count of dots shows. */
export function courseGaps(st, c) {
  const out = {}, say = (key, s) => { (out[key] ||= []).push(s); };
  const over = (label) => c.traits.find(t => t.label === label)?.over || 0;
  if (st.splat === 'vampire') {
    const own = CLAN_DISCIPLINES[clanOf(st)];
    const others = own ? named(st, 'vampire_adv_0_').filter(r => r.name && !own.includes(r.name)) : [];
    if (others.reduce((s, r) => s + r.dots, 0) > over('Disciplines')) say('disciplines', `${others[0].name} is not one of your clan's three. Lower it for now: Freebies can buy it later.`);
  }
  if (st.splat === 'werewolf') {
    const t = tribeRules(st), has = named(st, 'werewolf_adv_0_');
    const bad = t && has.find(r => t.never.some(n => r.name.toLowerCase().startsWith(n.toLowerCase())));
    if (bad) say('backgrounds', `${t.who} can't take ${bad.name}.`);
    if (t?.needs && (has.find(r => /^pure breed/i.test(r.name))?.dots || 0) < t.needs[1]) say('backgrounds', `${t.who} need Pure Breed at 3 or more.`);
    const a = auspiceOf(st), total = RENOWN_IDS.reduce((s, id) => s + val(st, id), 0);
    if (!a) say('renown', 'Choose your auspice in Who first.');
    else if (total < 3) say('renown', `${3 - total} more to place.`);
  }
  if (st.splat === 'mage') {
    const aff = affinityOf(st);
    if (Array.isArray(aff) && sum(st, /^mage_adv_0_/) && !aff.some(s => val(st, `mage_adv_0_${s}`))) say('powers', `You need at least one dot in ${list(aff.map(cap), 'or')}.`);
    if (c.highSphere) say('powers', `${c.highSphere} is above your Arete.`);
    const n = instruments(st), miss = [!text(st, 'focus_paradigm') && 'a paradigm', !text(st, 'focus_practice') && 'a practice', n < 7 && (n ? `${7 - n} more ${n === 6 ? 'instrument' : 'instruments'}, with commas between them` : 'seven instruments, with commas between them')].filter(Boolean);
    if (miss.length) say('focus', `Write ${list(miss)}.`);
  }
  if (st.splat === 'changeling') {
    const miss = [!text(st, 'birthright_box') && 'your Birthright and Frailty', !text(st, 'antithesis') && 'an antithesis'].filter(Boolean);
    if (miss.length) say('birthright', `Write ${list(miss)}.`);
  }
  if (humanType(st)?.key === 'True Faith' && !faithDots(st)) say('freebies', 'You have no True Faith yet: the first dot costs 7.');
  if (psychic(st)) {
    const top = psychicCap(val(st, 'mortal_wp_dots')), high = named(st, 'mortal_adv_0_').find(r => r.dots > top);
    if (high) say('powers', `${high.name || 'A power'} is above half your Willpower.`);
  }
  if (sorcerer(st)) {
    const paths = named(st, 'mortal_adv_0_'), dots = paths.reduce((s, r) => s + r.dots, 0);
    const open = paths.filter(r => r.name && !pathParts(r.name).ability).map(r => r.name);
    if (open.length) say('powers', `Choose the Ability for ${list(open)}.`);
    for (const r of paths) { const { path, ability } = pathParts(r.name); if (ability && r.dots > ratingOf(st, ability)) say('powers', `${path} is above your ${ability}.`); }
    const basics = [!text(st, 'cast_attr') && 'casting Attribute', !text(st, 'affinity') && 'Affinity Path'].filter(Boolean);
    if (basics.length) say('powers', `Write your ${list(basics)}.`);
    if (dots && rituals(st) < dots) say('powers', `Rituals: ${rituals(st)} of ${dots} written, one on each line.`);
  }
  for (const [key, prefix] of Object.entries({ vampire: { disciplines: 'adv_0_', backgrounds: 'adv_1_' }, werewolf: { backgrounds: 'adv_0_', powers: 'adv_1_' }, mage: { backgrounds: 'adv_1_' }, changeling: { backgrounds: 'adv_0_', powers: 'adv_1_' }, mortal: { backgrounds: 'adv_1_', powers: 'adv_0_' }, wraith: { backgrounds: 'adv_0_', powers: 'adv_1_', passions: 'adv_2_' } }[st.splat] || {})) {
    if (named(st, `${st.splat}_${prefix}`).some(r => !r.name)) say(key, 'One row has dots but no name.');
  }
  return out;
}

/**
 * The rules above for one dot: { to, note } when the rating asked for breaks one, else null.
 * `paying`: Freebies are being spent, which lifts the limits that only hold for starting dots.
 */
export function ruleLimit(st, id, want, name = '', paying = false) {
  const from = val(st, id), stop = (max, note) => (want > max ? { to: Math.max(from, max), note } : null);
  if (want <= from) return null;
  if (id === 'vampire_attr_app' && noLooks(st)) return stop(0, `${text(st, 'char_clan')} have no Appearance (V20 p.84).`);
  if (id.startsWith('vampire_adv_0_') && !paying) {
    const own = CLAN_DISCIPLINES[clanOf(st)];
    if (own && name.trim() && !own.some(d => name.trim().toLowerCase().startsWith(d.toLowerCase()))) return stop(0, `Starting dots go in ${list(own, 'or')}. You can buy others in the Freebies step.`);
  }
  if (id.startsWith('werewolf_adv_0_')) {
    const t = tribeRules(st);
    if (t?.never.some(n => name.trim().toLowerCase().startsWith(n.toLowerCase()))) return stop(0, `${t.who} can't take this one (W20 p.113).`);
  }
  if (RENOWN_IDS.includes(id)) {
    const set = startingRenown(st), a = auspiceOf(st);
    if (id in set) return stop(set[id], `This is what every ${a} starts with. More comes in play.`);
    if (a === 'Ragabash') return stop(from + 3 - RENOWN_IDS.reduce((s, x) => s + val(st, x), 0), 'That is all 3. Lower one to move a dot.');
  }
  if (/^mage_adv_0_/.test(id)) {
    const arete = Math.max(1, val(st, 'mage_arete_dots'));
    return stop(arete, `Your Arete is ${arete}, so no Sphere goes above ${arete}. Raise Arete ${paying ? 'first' : 'above'} to go higher.`);
  }
  if (/^mortal_adv_0_/.test(id)) {
    if (psychic(st)) { const max = psychicCap(val(st, 'mortal_wp_dots')); return stop(max, `Your Willpower is ${val(st, 'mortal_wp_dots')}, so ${max} is the most: half of it. Raise Willpower to go higher.`); }
    if (sorcerer(st) && name.trim()) {
      const { path, ability } = pathParts(name), max = ability ? ratingOf(st, ability) : 1;
      return stop(max, ability ? `${path} is based on ${ability}, and yours is ${max}. Raise ${ability} to go higher.` : `First choose the Ability ${path} is based on, just above.`);
    }
  }
  return null;
}

/** Why a Background is not on offer, or ''. For the list. */
export function backgroundNote(st, name) {
  const t = tribeRules(st);
  if (t?.never.includes(name)) return `not for ${t.who}`;
  if (t?.rarely.includes(name)) return 'discouraged for your tribe';
  if (t?.needs?.[0] === name) return `your tribe needs ${t.needs[1]}`;
  if (st.splat === 'mage' && ['Requisitions', 'Secret Weapons'].includes(name) && text(st, 'char_affiliation') && !TECHNOCRACY.test(text(st, 'char_affiliation'))) return 'Technocracy only';
  if (st.splat === 'mage' && ['Enhancement', 'Sanctum', 'Totem'].includes(name)) return 'counts double';
  return '';
}
export const blockedNote = (note) => /^not for|only$/.test(note);
