/**
 * people.js: the written part of a character. Who they are, what follows from a clan or a kith, a Focus, Gifts,
 * Paths with their rituals, a ghost's Passions. Everything here only fills what is missing or is not an answer. No DOM.
 */
import { sensible } from './sense.js';
import { humanType, psychicCap, noVirtues } from './human.js';
import { identityOf, potenceRow } from './identity.js';
import { mixed } from './quickstart.js';
import { addonOf, typeOf, hasVitae, hasPower, kinText, isOurKinText, heritageOf, birthrightLine, KITH_BIRTHRIGHTS, KITH_REALM, FOMOR_COMMON, FOMOR_POWERS, DELIRIUM, BESTOWMENTS, INDEPENDENT, isRealm } from './addons.js';
import { computeCreation } from './creation.js';
import { giftSources, giftNames, rowsOn, setRow, rowFor, clanOf, choices } from './lists.js';
import { personGaps, pathParts, abilitiesOf, findAbility, ritualDots, MAGIC_ABILITIES, ritualList, ritualLine, joinRituals, instrumentList } from './course.js';
import { GHOSTS, PATHS as LIKED_PATHS, PHENOMENA as LIKED_PHENOMENA, FREAKS, BOONS, suitGifts, goesWith } from './suggest.js';
import { practiceFor, practices, withUsual, pathFacts, agreements, readPaths, writePaths, BLOOD_PATHS, magicOf } from './paths.js';
import { groupNames, usesGroupNames, setGroupNames } from './names.js';
import { ideasFor, nameIdea, natureFor, deathIdeas, ESSENCES, COURTS, GOOD_LEGACIES, DARK_LEGACIES, weaknessText, isOurWeakness, weakPicks, birthrightText, isOurBirthright, ANIMALS, ANTITHESES, GROUP_FOCUS, fellowshipOf, ON_YOUR_OWN, CAST_ATTRIBUTES, ritualsFor, PASSION_IDEAS, FETTER_IDEAS } from './starters.js';

const val = (st, id) => Number(st.dots?.[id]) || 0;
const text = (st, key) => String(st.inputs?.[`${st.splat}_${key}`] || '').trim();
const put = (st, key, value) => { st.inputs[`${st.splat}_${key}`] = value; };
const one = (list, rng) => list[Math.floor(rng() * list.length)];
const plain = (s) => String(s || '').toLowerCase().replace(/[^a-z]/g, '');

/* ---------- who ---------- */

/** An idea for one line of the first step, for this type of person. `not`: what is there now, so another press gives another. */
export function ideaFor(st, key, role, rng = Math.random) {
  const now = text(st, key), fresh = (list) => { const l = list.filter(x => x !== now); return one(l.length ? l : list, rng); };
  if (key === 'char_name') return nameIdea(rng);
  if (key === 'char_concept' || key === 'char_life') return fresh(ideasFor(role));
  if (key === 'char_death') return fresh(deathIdeas());
  if (key === 'char_nature' || key === 'char_demeanor') { const other = text(st, key === 'char_nature' ? 'char_demeanor' : 'char_nature'), l = natureFor(role, st.splat); return fresh(l.filter(x => x !== other).length ? l.filter(x => x !== other) : l); }
  if (key === 'char_essence') return fresh(Object.keys(ESSENCES));
  if (key === 'char_court') return fresh(Object.keys(COURTS));
  if (key === 'char_legacies') return `${one(GOOD_LEGACIES, rng)} / ${one(DARK_LEGACIES, rng)}`;
  return '';
}
export function fillPerson(st, role, rng) {
  for (const { key } of personGaps(st)) put(st, key, ideaFor(st, key, role, rng));
}

export const LIKELY = { // choices a type sits well with; anything else is as good
  bruiser: 'Brujah,Gangrel,Homid,Ahroun,Get of Fenris,Verbena,Troll', face: 'Toreador,Ventrue,Homid,Galliard,Fianna,Cult of Ecstasy,Eshu', sneak: 'Nosferatu,Assamite,Lupus,Ragabash,Silent Striders,Hollow Ones,Pooka', scholar: 'Tremere,Homid,Theurge,Uktena,Order of Hermes,Sluagh',
  investigator: 'Malkavian,Homid,Philodox,Glass Walkers,Virtual Adepts,Sluagh', survivor: 'Gangrel,Lupus,Ragabash,Bone Gnawers,Orphan,Redcap', soldier: 'Brujah,Homid,Ahroun,Shadow Lords,Akashayana,Troll', mystic: 'Malkavian,Lupus,Theurge,Stargazers,Dreamspeakers,Selkie',
  artist: 'Toreador,Homid,Galliard,Fianna,Celestial Chorus,Satyr', leader: 'Ventrue,Homid,Philodox,Shadow Lords,Order of Hermes,Autumn Sidhe', healer: 'Toreador,Homid,Theurge,Children of Gaia,Verbena,Boggan', tech: 'Nosferatu,Homid,Ragabash,Glass Walkers,Virtual Adepts,Nocker'
};
const LISTS_ = Object.fromEntries(Object.entries(LIKELY).map(([k, v]) => [k, v.split(',')]));
export const likelyFor = (role) => mixed(LISTS_, role);
/** Chooses what is still open in the second step. */
export function fillWho(st, role, rng) {
  const first = identityOf(st).length;
  for (const f of identityOf(st)) {
    const now = text(st, f.key);
    if (now && (sensible(now) || /^\d+th/.test(now))) continue;
    const names = f.options.map(o => o[0]).filter(n => !(n === 'Nosferatu' && val(st, 'vampire_attr_app') > 1)), likely = names.filter(n => likelyFor(role).includes(n));
    put(st, f.key, f.key === 'char_type' ? 'Ordinary' : (f.key === 'char_gen' ? names[0] : (f.key === 'char_seeming' ? 'Wilder' : f.key === 'char_affiliation' && st.splat === 'mortal' ? ON_YOUR_OWN : f.key === 'char_kin' && names[0] === INDEPENDENT ? names[1 + Math.floor(rng() * (names.length - 1))] : one(likely.length ? likely : names, rng))));
  }
  if (identityOf(st).length > first) fillWho(st, role, rng); // the type just chosen brings a question of its own
}

/** Lines that belong to a clan or a kith and change with it, unless the player wrote their own. */
export function followText(prev, next) {
  const out = {};
  if (prev && ['mage', 'mortal'].includes(next.splat) && text(prev, 'char_affiliation') !== text(next, 'char_affiliation') && groupNames(prev) && usesGroupNames(prev)) { // the group's words leave with the group
    const st = { ...next, inputs: { ...next.inputs } };
    setGroupNames(st, false, groupNames(prev));
    if (groupNames(next)) setGroupNames(st, true);
    out[`${next.splat}_names`] = st.inputs[`${next.splat}_names`];
  }
  if (next.splat === 'werewolf' && 'werewolf_rank_val' in next.inputs && !text(next, 'rank_val') && text(next, 'char_auspice') && text(prev || { splat: 'werewolf', inputs: {} }, 'char_auspice') !== text(next, 'char_auspice')) out.werewolf_rank_val = '1 (Cliath)'; // everybody starts there (W20 p.112)
  if (next.splat === 'mortal') {
    const was = prev || { splat: 'mortal', inputs: {} }, now = String(next.inputs.mortal_kin_box || ''), line = kinText(next), moved = text(was, 'char_kin') !== text(next, 'char_kin') || typeOf(was) !== typeOf(next);
    if ('mortal_kin_box' in next.inputs && isOurKinText(now) && now !== line && (moved || !now) && !(now && !line && !moved)) out.mortal_kin_box = line;
    if (typeOf(was) !== typeOf(next)) {
      if (addonOf(was)?.kin && text(was, 'char_kin') && text(was, 'char_kin') === text(next, 'char_kin') && !identityOf(next).find(f => f.key === 'char_kin')?.options.some(o => o[0] === text(next, 'char_kin'))) out.mortal_char_kin = ''; // a clan is no tribe
      const row = potenceRow(next);
      if (hasVitae(next) && !hasVitae(was) && row.free) out[row.key] = 'Potence';
      if (hasVitae(was) && !hasVitae(next) && row.named && !(Number(next.dots?.[row.id]) > 0)) out[row.key] = '';
    }
  }
  if (next.splat === 'vampire') {
    const now = String(next.inputs.vampire_weakness_box || ''), clan = clanOf(next) || (/caitiff/i.test(text(next, 'char_clan')) ? 'Caitiff' : '');
    const changed = text(prev || { splat: 'vampire', inputs: {} }, 'char_clan') !== text(next, 'char_clan');
    if (clan && ((changed && isOurWeakness(now)) || !sensible(now))) out.vampire_weakness_box = weaknessText(clan);
  }
  if (next.splat === 'changeling') {
    const now = String(next.inputs.changeling_birthright_box || ''), kith = birthrightText(text(next, 'char_kith'));
    const same = text(prev || { splat: 'changeling', inputs: {} }, 'char_kith') === text(next, 'char_kith');
    if (kith && now !== kith && ((isOurBirthright(now) && !(same && now)) || !sensible(now))) out.changeling_birthright_box = kith;
  }
  return out;
}
export function fillBirthright(st, rng) {
  // an animal that was chosen stays
  const now = text(st, 'birthright_box'), animal = now.match(/Shapechanging \(([^)]+)\)/)?.[1];
  Object.assign(st.inputs, followText(null, st));
  if (animal && animal !== 'choose your animal') put(st, 'birthright_box', text(st, 'birthright_box').replace('(choose your animal)', `(${animal})`));
  if (!sensible(text(st, 'birthright_box'))) put(st, 'birthright_box', 'Birthrights and Frailty: see your kith in the book.');
  put(st, 'birthright_box', text(st, 'birthright_box').replace('(choose your animal)', () => `(${one(ANIMALS, rng)})`));
  if (!sensible(text(st, 'antithesis'))) put(st, 'antithesis', one(ANTITHESES, rng));
}
export function fillWeakness(st, rng) {
  if (sensible(text(st, 'weakness_box')) && !/\(choose which\)/.test(text(st, 'weakness_box'))) return;
  const clan = clanOf(st), picks = weakPicks(clan);
  if (clan) put(st, 'weakness_box', weaknessText(clan, picks.length ? one(picks, rng) : ''));
}

/* ---------- Mage Focus ---------- */

export const focusFor = (st) => { const f = GROUP_FOCUS.find(([re]) => re.test(`${text(st, 'char_affiliation')} ${text(st, 'char_sect')}`)); return { paradigm: f[1], practice: f[2], tools: f[3].split(', ') }; };
export function fillFocus(st) {
  const f = focusFor(st);
  if (!sensible(text(st, 'focus_paradigm'))) put(st, 'focus_paradigm', f.paradigm);
  if (!sensible(text(st, 'focus_practice'))) put(st, 'focus_practice', f.practice);
  const have = instrumentList(st).filter(i => sensible(i, 2));
  if (have.length < 7) { for (const t of f.tools) if (have.length < 7 && !have.some(h => plain(h) === plain(t))) have.push(t); put(st, 'focus_instruments', have.join(', ')); }
}

/* ---------- Gifts ---------- */

/** One Gift from each of breed, auspice and tribe, keeping what is already a Gift. */
export function fillGifts(st, rng) {
  clearOdd(st, 'adv_1');
  const have = () => rowsOn(st, 'adv_1').map(r => r.name), left = () => computeCreation(st).traits.find(t => t.label === 'Gifts')?.left || 0;
  const used = new Set();
  for (const src of giftSources(st)) {
    const list = giftNames(src), mine = have().find(n => !used.has(n) && list.includes(n));
    if (mine) { used.add(mine); continue; }
    const open = list.filter(n => !have().includes(n));
    const good = Object.keys(suitGifts(st, open)); // what goes with the dots, if anything does
    if (left() > 0 && open.length) { const n = good.length && rng() < 0.7 ? good[0] : one(good.length ? good : open, rng); setRow(st, 'adv_1', n, 1); used.add(n); }
  }
}

/** Takes dots back from rows whose name is not an answer. */
export function clearOdd(st, part) {
  for (const k of Object.keys(st.inputs)) {
    if (!new RegExp(`^${st.splat}_${part}_\\d+_name$`).test(k) || sensible(st.inputs[k])) continue;
    st.inputs[k] = '';
    if (st.dots[k.replace(/_name$/, '_dots')]) st.dots[k.replace(/_name$/, '_dots')] = 0;
  }
}

/* ---------- Paths, powers of the mind, and what a ghost can do ---------- */

const EASY = { Sorcerer: ['Fortune', 'Healing', 'Divination', 'Conjuration', 'Illusion', 'Hellfire', 'Fascination'], Psychic: ['Telepathy', 'Psychokinesis', 'Clairvoyance', 'Precognition', 'Psychometry', 'Biocontrol', 'Pyrokinesis'] };
const SUITS = { healer: ['Healing', 'Psychic Healing'], bruiser: ['Hellfire', 'Psychokinesis'], soldier: ['Hellfire', 'Pyrokinesis'], sneak: ['Illusion', 'Psychic Invisibility'], face: ['Fascination', 'Psychic Hypnosis'], leader: ['Fascination', 'Telepathy'], investigator: ['Divination', 'Psychometry'], mystic: ['Divination', 'Precognition'], tech: ['Conjuration', 'Cyberkinesis'], artist: ['Illusion', 'Telepathy'], scholar: ['Fortune', 'Clairvoyance'], survivor: ['Healing', 'Biocontrol'] };

/** A Virtue somebody took to 0 gets its free dot back; the count already holds that dot. */
export function fixVirtues(st) {
  if (st.splat === 'mortal' && humanType(st) && noVirtues(st)) return;
  const v = Object.keys(st.dots).filter(k => k.startsWith(`${st.splat}_adv_2_`));
  if (v.some(k => val(st, k))) v.filter(k => !val(st, k)).forEach(k => { st.dots[k] = 1; });
}
/** The Ability somebody works magic with best. */
const USUAL = { Healing: 'Medicine', Alchemy: 'Science', Necronics: 'Technology', Illusion: 'Expression', Fascination: 'Expression' };
export const magicAbility = (st, path = '') => {
  const l = abilitiesOf(st), rank = (a) => (USUAL[path] === a.name ? -1 : MAGIC_ABILITIES.indexOf(a.name)), top = l.filter(a => MAGIC_ABILITIES.includes(a.name)).sort((a, b) => b.dots - a.dots || rank(a) - rank(b));
  return top[0] && top[0].dots >= (l[0]?.dots || 0) - 1 ? top[0] : l[0];
};
const topAttribute = (st, names) => [...names].sort((a, b) => val(st, `mortal_attr_${b.slice(0, 3).toLowerCase()}`) - val(st, `mortal_attr_${a.slice(0, 3).toLowerCase()}`))[0];

/** Powers of a human touched by another game: what they need first, then what goes with their dots. `ideas(st)`: names, best first. */
export function fillTouched(st, rng, ideas, role = '') {
  const type = typeOf(st), left = (label) => computeCreation(st).traits.find(t => t.label === label)?.left || 0;
  clearOdd(st, 'adv_0');
  const add = (name) => setRow(st, 'adv_0', name, hasPower(st, name) + 1);
  if (hasVitae(st)) {
    if (!hasPower(st, 'Potence') && left('Disciplines')) add('Potence');
    const own = choices(st, 'adv_0')[0].items.map(i => i.name).filter(n => n !== 'Potence').slice(0, 3);
    for (let i = 0; i < 6 && left('Disciplines') > 0; i += 1) { const l = [...ideas(st), ...own].filter(n => n !== 'Potence' && !hasPower(st, n)); if (!l.length) break; add(l[0]); }
  }
  if (type === 'Fomor') {
    if (left('Powers') && !FOMOR_COMMON.some(n => hasPower(st, n))) add(/bruiser|soldier/.test(role) ? one(['Armored Skin', 'Berserker'], rng) : 'Armored Skin');
    if (left('Powers') && !hasPower(st, DELIRIUM)) add(DELIRIUM);
    for (let i = 0; i < 9 && left('Powers') > 0; i += 1) add([...[...mixed(FREAKS, role)].sort(() => rng() - 0.6), ...ideas(st), one(['Darksight', 'Extra Speed', 'Regeneration', 'Numbing'], rng)].find(n => !hasPower(st, n) && n !== 'Hazardous Heave') || one(FOMOR_POWERS.map(p => p[0]).filter(n => !hasPower(st, n) && n !== 'Hazardous Heave'), rng));
  }
  if (type === 'Enchanted' && left('Bestowments')) add([one(mixed(BOONS, role), rng), ...ideas(st), one(BESTOWMENTS.map(b => b[0]), rng)].find(Boolean));
  if (type === 'Kinain') {
    if (left('Arts')) add([...ideas(st).filter(n => !isRealm(n)), 'Chicanery'][0]);
    const h = heritageOf(st);
    if (h && left('Realms') && !hasPower(st, KITH_REALM[h][0])) add(KITH_REALM[h][0]);
    for (let i = 0; i < 4 && left('Realms') > 0; i += 1) add(hasPower(st, 'Actor') ? (hasPower(st, 'Prop') ? 'Nature' : 'Prop') : 'Actor');
    if (h && /\(choose one\)/.test(text(st, 'kin_box'))) put(st, 'kin_box', birthrightLine(h, KITH_BIRTHRIGHTS[h][0]));
  }
}
export function fillNumina(st, role, rng, kept = new Set()) {
  const type = humanType(st)?.key;
  if (!EASY[type]) return;
  clearOdd(st, 'adv_0');
  if (type === 'Sorcerer' && !sensible(text(st, 'char_affiliation'))) put(st, 'char_affiliation', ON_YOUR_OWN);
  const who = type === 'Sorcerer' ? fellowshipOf(text(st, 'char_affiliation')) : null;
  const attr = (id) => val(st, `mortal_attr_${id.slice(0, 3).toLowerCase()}`);
  if (type === 'Sorcerer') {
    if (!CAST_ATTRIBUTES.includes(text(st, 'cast_attr')) || !attr(text(st, 'cast_attr')) || (who && !who[2].includes(text(st, 'cast_attr')))) put(st, 'cast_attr', topAttribute(st, who ? who[2] : ['Intelligence', 'Wits', 'Perception', 'Charisma', 'Manipulation']));
    giveAbilities(st);
  }
  const left = () => computeCreation(st).traits.find(t => t.label === 'Numina')?.left || 0;
  const max = (name) => (type === 'Psychic' ? psychicCap(val(st, 'mortal_wp_dots')) : (findAbility(st, pathParts(name).ability)?.dots || 0));
  for (let guard = 0; left() > 0 && guard < 40; guard += 1) {
    const mine = rowsOn(st, 'adv_0'), open = mine.filter(r => r.dots < Math.min(5, max(r.name))), free = open.filter(r => !kept.has(r.id)), room = free.length || mine.length < 3 ? free : open; // what the player set stays as it is
    if (room.length && (mine.length >= 2 || room[0].dots < (kept.size ? 5 : 3))) { // strong before wide
      const r = [...room].sort((a, b) => b.dots - a.dots || mine.indexOf(a) - mine.indexOf(b))[0];
      st.dots[r.id] = r.dots + 1;
      continue;
    }
    const has = new Set(mine.map(r => plain(pathParts(r.name).path)));
    const wanted = [...(who ? [...who[3].filter(p => EASY.Sorcerer.includes(p)), ...who[3]] : []), ...mixed(type === 'Psychic' ? LIKED_PHENOMENA : LIKED_PATHS, role).filter(n => type === 'Psychic' || (pathFacts(n).spells && pathFacts(n).rituals)), ...mixed(SUITS, role).filter(n => EASY[type].includes(n) || (type === 'Psychic' && /Psychic|Cyber/.test(n))), ...goesWith(st, 'Numina', EASY[type]).slice(0, 2).map(x => x.name), ...[...EASY[type]].sort(() => rng() - 0.5)];
    const next = wanted.find(n => !has.has(plain(n)));
    if (!next) { if (!open.length) break; st.dots[open[0].id] += 1; continue; }
    setRow(st, 'adv_0', type === 'Sorcerer' ? `${next} (${magicAbility(st, next)?.name || 'Occult'})` : next, 1);
  }
  if (type === 'Sorcerer') { fixAffinity(st); planRituals(st); fillPractice(st); }
}
/** How the magic is worked: the practice that suits the Abilities the Paths are based on. */
export function fillPractice(st) {
  const now = text(st, 'practice');
  if (sensible(practices(now).all)) return;
  put(st, 'practice', withUsual(now, practiceFor(rowsOn(st, 'adv_0').filter(r => r.dots).map(r => pathParts(r.name).ability))));
}
/** Blood magic starts with one path, which rises with its Discipline (V20 p.160, 212). Later paths are left alone. */
export function fillBloodPaths(st, { start = true } = {}) {
  const list = readPaths(text(st, 'paths')), had = writePaths(list);
  for (const d of Object.keys(BLOOD_PATHS)) {
    const r = rowsOn(st, 'adv_0').find(x => x.dots && magicOf(x.name) === d && !pathParts(x.name).ability), first = list.find(p => p.of === d);
    if (!r) { for (let i = list.length - 1; i >= 0; i -= 1) if (list[i].of === d && !rowsOn(st, 'adv_0').some(x => x.dots && magicOf(x.name) === d)) list.splice(i, 1); continue; }
    if (first) first.dots = Math.min(5, r.dots); else if (start) list.push({ name: BLOOD_PATHS[d][0][0], dots: Math.min(5, r.dots), of: d });
  }
  if (writePaths(list) !== had) put(st, 'paths', writePaths(list));
}
/** Every Path needs the Ability it is worked with; the best magic Ability is the usual one. */
export function giveAbilities(st) {
  for (const r of rowsOn(st, 'adv_0')) {
    const { path, ability } = pathParts(r.name), best = magicAbility(st, path), dots = findAbility(st, ability)?.dots || 0;
    if (best && dots < Math.max(1, r.dots) && best.dots > dots) st.inputs[r.id.replace(/_dots$/, '_name')] = `${path} (${best.name})`;
    if (agreements(st).has(`cap:${plain(path)}`)) continue; // the Storyteller allowed it
    const now = findAbility(st, pathParts(st.inputs[r.id.replace(/_dots$/, '_name')]).ability)?.dots || 0;
    if (r.dots > now) st.dots[r.id] = now;
  }
}
/** The Paths that can be the easy one: your own, from the list of whoever taught you. */
export function affinityChoices(st) {
  const who = fellowshipOf(text(st, 'char_affiliation')), mine = rowsOn(st, 'adv_0').filter(r => r.dots).sort((a, b) => b.dots - a.dots).map(r => pathParts(r.name).path);
  const own = mine.filter(m => !who || who[3].includes(m));
  return own.length ? own : (who ? who[3] : []);
}
export function fixAffinity(st) {
  const list = affinityChoices(st);
  if (list.length && !list.some(p => plain(p) === plain(text(st, 'affinity')))) put(st, 'affinity', list[0]);
}

const GRIM = /^(Death Curse|Steal Life|Love Potion|Generational Wealth)/; // nobody gets these without asking
/** Keeps the rituals that fit and adds the missing ones, one for each Path dot, lower levels first. Written one on each line. */
export function planRituals(st, { add = true, extras = Infinity } = {}) {
  const paths = rowsOn(st, 'adv_0').filter(r => r.dots).map(r => ({ path: pathParts(r.name).path, dots: r.dots }));
  const all = ritualList(st).filter(r => sensible(r.name) && !(add && r.path && !pathFacts(r.path).rituals) && (!r.path || paths.some(p => plain(p.path) === plain(r.path) && r.level <= p.dots)));
  const seen = new Set(), keep = all.filter(r => { const k = r.line.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; });
  const loose = keep.filter(r => !r.path), out = []; // written by hand without a Path: they count for any
  for (const { path, dots } of paths) {
    if (!pathFacts(path).rituals) continue;
    const mine = keep.filter(r => plain(r.path) === plain(path)).slice(0, dots);
    if (add) while (mine.length < dots && loose.length) { const r = loose.shift(), level = [1, 2, 3, 4, 5].find(l => !mine.some(m => m.level === l)); mine.push({ ...r, path, level, line: ritualLine(r.name.replace(/[()]/g, ''), path, Math.min(level, dots)) }); }
    if (add) for (let level = 1; level <= dots && mine.length < dots; level += 1) {
      if (mine.some(r => r.level === level)) continue;
      const r = ritualsFor(path, level).find(([n]) => !GRIM.test(n));
      if (!r) continue;
      mine.push({ line: ritualLine(r[0], path, level), name: r[0], path, level });
    }
    if (add) for (let level = 1; level <= dots && mine.length < dots; level += 1) for (const r of ritualsFor(path, level)) {
      const line = ritualLine(r[0], path, level);
      if (mine.length < dots && !GRIM.test(r[0]) && !mine.some(m => m.line === line)) mine.push({ line, name: r[0], path, level });
    }
    out.push(...mine.sort((a, b) => a.level - b.level));
  }
  const rest = keep.filter(r => (r.path ? !out.includes(r) : (!add || loose.includes(r)))).slice(0, extras); // more than one for each dot: paid for
  // a level with nothing below it anywhere is not allowed: one of them becomes the level below
  for (let guard = 0; add && guard < 25; guard += 1) {
    const levels = new Set(out.map(x => x.level)), i = out.findIndex(x => x.level > 1 && !levels.has(x.level - 1));
    if (i < 0) break;
    const { path, level } = out[i], n = ritualsFor(path, level - 1).find(([name]) => !GRIM.test(name) && !out.some(o => o.line === ritualLine(name, path, level - 1)));
    if (!n) break;
    out[i] = { line: ritualLine(n[0], path, level - 1), name: n[0], path, level: level - 1 };
  }
  put(st, 'rituals', joinRituals([...out, ...rest].map(r => r.line)));
}

/** Path dots that still have no ritual. */
export const missingRituals = (st) => Math.max(0, ritualDots(st) - ritualList(st).filter(r => sensible(r.name)).length);

export function fillGhost(st, role, rng, groups, kept = new Set()) {
  const left = (label) => computeCreation(st).traits.find(t => t.label === label)?.left || 0;
  if (groups.includes('Arcanoi')) {
    clearOdd(st, 'adv_1');
    for (let i = 0; left('Arcanoi') > 0 && i < 20; i += 1) {
      const mine = rowsOn(st, 'adv_1'), open = mine.filter(r => r.dots < 3).sort((a, b) => b.dots - a.dots), free = open.filter(r => !kept.has(r.id)), room = free.length ? free : open;
      const next = (mixed(GHOSTS, role).length ? mixed(GHOSTS, role) : GHOSTS.survivor).find(n => !rowFor(st, 'adv_1', n));
      if (mine.length < 2 && next) setRow(st, 'adv_1', next, 1); else if (room.length) st.dots[room[0].id] += 1; else break;
    }
  }
  if (!groups.includes('Passions')) return;
  clearOdd(st, 'adv_2');
  const isFetter = (n) => /^\s*fetter/i.test(n);
  for (const [label, word, ideas] of [['Passions', 'Passion', PASSION_IDEAS], ['Fetters', 'Fetter', FETTER_IDEAS]]) {
    const mine = () => rowsOn(st, 'adv_2').filter(r => isFetter(r.name) === (word === 'Fetter'));
    const order = [...ideas].sort(() => rng() - 0.5);
    while (left(label) > 0 && mine().length < 3 && order.length) { const n = `${word}: ${order.pop()}`; if (!rowFor(st, 'adv_2', n)) setRow(st, 'adv_2', n, 1); }
    for (let i = 0; left(label) > 0 && i < 40; i += 1) { const r = mine().filter(x => x.dots < 5).sort((a, b) => Number(kept.has(a.id)) - Number(kept.has(b.id)) || a.dots - b.dots)[0]; if (!r) break; st.dots[r.id] = r.dots + 1; }
  }
}
export { ON_YOUR_OWN };
