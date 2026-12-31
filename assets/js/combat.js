/**
 * combat.js: the arithmetic behind the Attack button and the buttons on each pool. No DOM.
 * Page numbers only; the wording is ours.
 */

// Words that say how an attack is made, in English and Indonesian. Whole words, plurals included.
const words = (list) => new RegExp(`(?:^|[^a-z0-9])(${list.trim().split(/\s*,\s*/).join('|')})(?:e?s)?(?![a-z0-9])`, 'g');
const WORDS = {
  brawl: words(`claw, bite, fang, talon, tooth, teeth, fist, punch, jab, uppercut, kick, knee, elbow, headbutt, head butt, tackle, slap, slam, body slam, unarmed, bare hand,
    grapple, grab, gauntlet, haymaker, low blow, curbstomp, clinch, choke, chokehold, knuckle, knuckleduster, horn, gore, maul, tail, boxing, wrestling, bodycheck,
    cakar, cakaran, gigit, gigitan, taring, tinju, tinjuan, pukul, pukulan, bogem, tendang, tendangan, sikut, sikutan, lutut, sundulan, tampar, tamparan, bantingan, cekikan, tangan kosong`),
  firearms: words(`gun, handgun, pistol, revolver, rifle, shotgun, smg, submachine gun, machine gun, machinegun, minigun, carbine, musket, blunderbuss, derringer, sniper, snub, snubnose,
    crossbow, taser, firearm, magnum, sawed off, sawn off, pepper spray, pacification spray, tear gas, chain gun, assault rifle, flamethrower, rocket launcher, grenade launcher, bazooka, rpg, gunshot, shot, burst, drive by,
    glock, colt, beretta, walther, ppk, luger, mauser, webley, remington, winchester, mossberg, benelli, uzi, uzis, mac 10, mac 11, mp5, mp7, mp40, p90, ump, tec 9, thompson, tommy gun,
    desert eagle, deagle, sig, sig sauer, smith wesson, s w, ruger, heckler koch, hk, kalashnikov, famas, galil, fn fal, scar, steyr, barrett, dragunov, m1911, pindad,
    ak ?\\d*, ar ?\\d+, m ?(?:4|9|14|16|60|82|249)(?:a\\d)?, ss ?[12], \\d+ ?mm, \\d{2} (?:cal|acp|special|magnum), \\d+ gauge,
    senapan, senapan angin, senjata api, bedil, pistol rakitan, tembak, tembakan, senpi`),
  athletics: words(`throw, throwing, thrown, hurl, hurled, toss, lob, grenade, flashbang, molotov, javelin, shuriken, throwing star, kunai, dart, boomerang, bola, bow, longbow, shortbow, arrow, sling, slingshot,
    lempar, lemparan, melempar, dilempar, granat, bom molotov, panah, busur, ketapel, tombak lempar`),
  melee: words(`sword, blade, katana, wakizashi, tanto, broadsword, longsword, shortsword, greatsword, scimitar, sabre, saber, rapier, gladius, claymore, cutlass, falchion, foil,
    knife, knive, dagger, switchblade, stiletto, dirk, athame, scalpel, machete, cleaver, razor, box cutter, letter opener, shank, shiv, bayonet, sickle, scythe, kukri, karambit,
    axe, ax, hatchet, tomahawk, hammer, warhammer, sledgehammer, mallet, mace, flail, morningstar, club, cudgel, baton, nightstick, truncheon, tonfa, bat, stick, cane, staff, quarterstaff, pole,
    crowbar, tire iron, wrench, pipe, chain, whip, garrote, nunchaku, nunchuck, sai, stake, spear, lance, pike, halberd, polearm, trident, pitchfork, shovel, chainsaw, screwdriver, bottle, chair, flashlight, bike lock,
    stun gun, cattle prod, sap, blackjack, war fan, katar, manriki, kusarigama, flogger, cat o nine tails, glaive, naginata, klaive, grand klaive, fetish blade,
    pedang, golok, parang, celurit, clurit, keris, kris, badik, rencong, mandau, kujang, belati, pisau, silet, kapak, palu, tongkat, tombak, linggis, rantai, cambuk, pentungan, balok, arit, sabit, botol, kursi`)
};
// Phrases that mean something other than the words inside them.
const PHRASES = [
  [/\b(?:pistol|gun|rifle)[ -]*(?:whip|butt)\w*|\bbutt ?stroke|\bpopor\b/, 'melee'],
  [/\bstun gun|\bbayonet/, 'melee'],
  [/\bdrive[ -]by\b/, 'firearms'],
  [/\b(?:thrown?|throwing|hurled|lempar|dilempar)\b/, 'athletics']
];
const COMBAT = ['brawl', 'melee', 'firearms', 'athletics', 'martial arts', 'archery'];
const plainText = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, '').replace(/[-_/&.,+]+/g, ' ').replace(/\s+/g, ' ').trim();
const lastHit = (re, text) => [...text.matchAll(re)].reduce((at, m) => Math.max(at, m.index + m[0].length), -1);

/** One slip in a long word ("shotgn", "machette") still counts. */
const SPELLED = { machete: 'melee', switchblade: 'melee', broadsword: 'melee', baseball: 'melee', crowbar: 'melee', shotgun: 'firearms', revolver: 'firearms', firearm: 'firearms', crossbow: 'firearms', knuckles: 'brawl', headbutt: 'brawl', grenade: 'athletics', molotov: 'athletics' };
function oneOff(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  return i > 1 && (a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i));
}

/** Which kind of fighting the text describes: 'brawl', 'melee', 'firearms', 'athletics' or ''. The last word decides: a claw hammer is a hammer. */
function fightingWord(name) {
  const whole = plainText(name);
  const phrase = PHRASES.find(([re]) => re.test(whole));
  if (phrase) return phrase[1];
  // what stands outside brackets counts first: "Oath-Axe (chimerical)"
  for (const text of [plainText(String(name).replace(/\([^)]*\)/g, ' ').split(',')[0]), whole]) {
    const [kind, at] = Object.entries(WORDS).map(([k, re]) => [k, lastHit(re, text)]).sort((a, b) => b[1] - a[1])[0];
    if (at >= 0) return kind;
  }
  for (const w of whole.split(' ')) {
    const near = w.length > 5 && Object.keys(SPELLED).find(x => oneOff(w, x));
    if (near) return SPELLED[near];
  }
  return '';
}

/** The Ability an attack most likely uses, or null when nothing on the line says. A suggestion only: the player's choice is what counts. */
export function guessAbility({ name = '', range = '', rate = '', clip = '' }, abilities) {
  const has = (n) => abilities.find(a => plainText(a.name) === n);
  // an Ability written in the name: any of them in brackets, only the fighting ones elsewhere ("Law", "Drive" and "Art" are ordinary words)
  const inside = [...String(name).matchAll(/\(([^)]*)\)/g)].map(m => plainText(m[1]));
  const named = abilities.find(a => inside.some(t => t.replace(/ \d$/, '') === plainText(a.name)))
    || abilities.find(a => COMBAT.includes(plainText(a.name)) && ` ${plainText(name)} `.includes(` ${plainText(a.name)} `));
  if (named) return named;
  const far = /^\s*\d/.test(range);
  let kind = fightingWord(name);
  if (kind === 'melee' && far && !/\d/.test(`${rate}${clip}`)) kind = 'athletics'; // a knife with a range is thrown
  if (!kind && /\d/.test(clip)) kind = 'firearms';
  if (!kind && /^\s*(melee|reach)\b/i.test(range)) kind = 'melee';
  if (!kind && /^\s*(thrown?|throwing)\b/i.test(range)) kind = 'athletics';
  if (kind === 'brawl') { const arts = has('martial arts'), brawl = has('brawl'); return arts && (arts.val || 0) > (brawl?.val || 0) ? arts : brawl || null; }
  return (kind && has(kind)) || null;
}

const SPHERE = /\b(?:correspondence|data|entropy|forces|life|matter|mind|prime|primal utility|spirit|dimensional science|time)\s+([1-5])\b/gi;

/**
 * Not every line in the Combat table is swung or shot.
 * { kind: 'magick', sphere } is cast with Arete; 'power' has its own roll in the book; 'weapon' has an Ability; 'unknown' is for the player to say.
 */
export function attackKind(weapon, splat, abilities) {
  const { name = '', range = '' } = weapon;
  if (splat === 'mage') {
    const levels = [...name.matchAll(SPHERE)].map(m => Number(m[1]));
    if (levels.length) return { kind: 'magick', sphere: Math.max(...levels) };
  }
  const ability = guessAbility(weapon, abilities);
  const rated = name.match(/\(([A-Z][A-Za-z' ]+) [1-5]\)/);
  if (rated && !abilities.some(a => plainText(a.name) === plainText(rated[1]))) return { kind: 'power' };
  if (ability) return { kind: 'weapon', ability };
  return { kind: /sight|hearing|^\s*self/i.test(range) ? 'power' : 'unknown' };
}

/* ---------- what the player chose ---------- */

export const NO_ROLL = '*none', PICK_EACH_TIME = '*pick', CAST = '*cast';

/**
 * What a line in the Combat table rolls. `choice` is what the player saved: 'dex+Firearms' or one of the marks above.
 * Without one it is the sheet's suggestion, and `chosen` is false.
 */
export function resolveAttack(weapon, choice, splat, abilities) {
  const hint = { attr: 'dex', ability: null, ...attackKind(weapon, splat, abilities), chosen: false };
  if (choice === NO_ROLL) return { ...hint, kind: 'none', chosen: true };
  if (choice === PICK_EACH_TIME) return { ...hint, kind: 'power', chosen: true };
  if (choice === CAST && splat === 'mage') return { ...hint, kind: 'magick', chosen: true };
  const m = /^(str|dex|sta|cha|man|app|per|int|wit)\+(.+)$/.exec(choice || '');
  if (!m) return hint;
  const ability = abilities.find(a => a.name.toLowerCase() === m[2].toLowerCase());
  // the Ability was renamed or removed: ask again instead of guessing
  return ability ? { kind: 'weapon', attr: m[1], ability, chosen: true } : { kind: 'unknown', attr: m[1], ability: null, chosen: false, lost: m[2] };
}

/** Reads "Str+1L", "Strength + 2 Agg", "5 (Stun)", "8". Null when there is nothing to roll. */
export function parseDamage(text) {
  const t = String(text || '').trim();
  const m = t.match(/^(str(?:ength)?)?\s*([+\-−–]?)\s*(\d{1,2})?/i);
  if (!m || (!m[1] && !m[3])) return null;
  const rest = t.slice(m[0].length);
  const type = /agg|\ba\b|^\s*\/?\s*a\b/i.test(rest) ? 'aggravated' : (/leth|^\s*\/?\s*l\b/i.test(rest) ? 'lethal' : (/bash|stun|^\s*\/?\s*b\b/i.test(rest) ? 'bashing' : ''));
  return { strength: Boolean(m[1]), dice: (Number(m[3]) || 0) * (/[-−–]/.test(m[2]) ? -1 : 1), type };
}

/** Each attack success after the first adds a die (V20 p.272-273, W20 p.290, M20 p.412). Never under one die. */
export function damagePool(dmg, { strength = 0, potence = 0, successes = 1 }) {
  return Math.max(1, dmg.dice + (dmg.strength ? strength + potence : 0) + Math.max(0, successes - 1));
}

/* ---------- Disciplines that add dice ---------- */

/**
 * Celerity adds its dots to every Dexterity roll and Potence to every Strength roll (V20 p.142, 192).
 * `ids` are the traits rolled, `traits` all on the sheet. { name, val } or null; null too when the Discipline itself is one of them.
 */
export function bloodDice(splat, ids, traits) {
  if (!['vampire', 'mortal'].includes(splat)) return null;
  const want = ids.includes(`${splat}_attr_dex`) ? /^\s*celerity\b/i : (ids.includes(`${splat}_attr_str`) ? /^\s*potence\b/i : null);
  const t = want && traits.find(x => want.test(x.name) && x.val > 0);
  return t && !ids.includes(t.id) ? { name: t.name, val: t.val } : null;
}

/* ---------- Rage (W20 p.145, 261) ---------- */

export const MOONS = {
  new: { label: 'New moon', difficulty: 8, rage: 1, auspice: 'Ragabash' },
  crescent: { label: 'Crescent moon', difficulty: 7, rage: 2, auspice: 'Theurge' },
  half: { label: 'Half moon', difficulty: 6, rage: 3, auspice: 'Philodox' },
  gibbous: { label: 'Gibbous moon', difficulty: 5, rage: 3, auspice: 'Galliard' },
  full: { label: 'Full moon', difficulty: 4, rage: 4, auspice: 'Ahroun' }
};
const sameAuspice = (moon, auspice) => new RegExp(MOONS[moon].auspice, 'i').test(auspice || '');

/** One easier under your own moon or in Crinos; the two do not add up. */
export const rageDifficulty = (moon, auspice, form) => MOONS[moon].difficulty - (sameAuspice(moon, auspice) || form === 'crinos' ? 1 : 0);
/** Rage after first seeing the moon: all of it under your own moon. */
export const rageAtMoonrise = (moon, auspice, now, permanent) => (sameAuspice(moon, auspice) ? Math.max(now, permanent) : Math.min(Math.max(now, permanent), now + MOONS[moon].rage));

/* ---------- Paradox (M20 p.502, 506) ---------- */

/** Paradox a finished casting roll brings. */
export function castingParadox({ kind, sphere }, result) {
  const s = Math.max(1, Math.trunc(sphere) || 1);
  if (result.isBotch) return kind === 'coincidental' ? s : (kind === 'vulgar' ? 1 + s : 2 + 2 * s);
  return kind === 'coincidental' ? 0 : 1;
}

export function backlash(result, paradox) {
  if (result.isBotch) return { discharge: paradox, text: 'All of it slips away harmlessly.' };
  const n = Math.max(0, Math.min(paradox, result.netSuccesses));
  if (!n) return { discharge: 0, text: 'Nothing happens, and no Paradox leaves.' };
  return { discharge: n, text: `${n} Paradox bursts out. ${n <= 10 ? `Take ${n} ${n === 1 ? 'die' : 'dice'} of bashing damage` : 'The harm is severe'}; the table on M20 p.506 has the rest.` };
}

/* ---------- Nightmare dice (C20 p.274-275) ---------- */

/** Marks the first dice as Nightmare dice and counts the points they add. */
export function nightmare(result, rating) {
  const n = Math.min(rating, result.dice.length);
  const tens = result.dice.slice(0, n).filter(d => d.val === 10).length;
  return { dice: n, gain: Math.min(Math.max(0, 10 - rating), tens + (result.isBotch ? 1 : 0)), tens };
}
