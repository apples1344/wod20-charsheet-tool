/**
 * character.js: a character as one line of text, and what it can roll. No page in here.
 * The line is the one the sheet website copies (assets/js/avrae.js); the form in the panel writes the same line.
 */
import { WEREWOLF_FORMS } from '../assets/js/rules.js';
import { MOONS, parseDamage } from '../assets/js/combat.js';
import { commonNote } from '../assets/js/common-rolls.js';
import { soakPool } from '../assets/js/tools.js';
import { COLUMNS, EXTRA, READY } from './tables.js';
import { WOUNDS, many } from './dice-rules.js';

export const GAMES = { v: 'Vampire', w: 'Werewolf', m: 'Mage', c: 'Changeling', r: 'Wraith', h: 'Human' };
export const SPLATS = { h: 'mortal', v: 'vampire', w: 'werewolf', m: 'mage', c: 'changeling', r: 'wraith' };
export const ATTR = { str: 'Strength', dex: 'Dexterity', sta: 'Stamina', cha: 'Charisma', man: 'Manipulation', app: 'Appearance', per: 'Perception', int: 'Intelligence', wit: 'Wits' };
export const FORMS = Object.keys(WEREWOLF_FORMS);
const DAMAGE = { B: 'bashing', L: 'lethal', A: 'aggravated' };
export const key = (x) => String(x).toLowerCase().replace(/[\s\-'’ʼ/.,()]/g, '');
const whole = (x, hi = 99) => (/^\d{1,3}$/.test(x || '') ? Math.min(hi, Number(x)) : 0);
/** Text that is only ever shown as text, kept short. */
export const plain = (x, n = 40) => String(x ?? '').replace(/[\p{C}]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, n);

/* ---------- the line ---------- */

/** Reads a pasted line: { sheet } or { error }. */
export function readLine(text) {
  const line = String(text || '').replace(/[\r\n]+/g, ' ').replace(/^\s*(?:!wod\s+load|botch:)\s*/i, '').trim();
  const f = line.split('|');
  if (line.length > 20000) return { error: 'That text is too long to be a character.' };
  if (f.length < 4 || !/^\d+$/.test(f[0])) return { error: 'That is not a character. Copy the whole line, from the first sign to the last.' };
  if (f.length !== 8) return { error: 'Part of the line is missing. Copy it again and paste all of it.' };
  if (f[0] !== '1') return { error: 'This character comes from a newer version of the sheet. Reload the page and try again.' };
  if (!Object.hasOwn(GAMES, f[1])) return { error: 'I don’t know that game.' };
  const s = { line, game: f[1], name: plain(f[2]) || 'Nameless', traits: new Map(), now: {}, attacks: [], rolls: [], x: {} };
  for (const bit of f[3].split(',').slice(0, 200)) {
    const m = /^([^=]+)=(\d{1,2})(?:\*(.*))?$/.exec(bit);
    if (!m) continue;
    const id = key(m[1]);
    s.traits.set(id, { id, name: ATTR[id] || plain(m[1], 30), dots: Math.min(20, Number(m[2])), spec: plain(m[3], 40) });
  }
  if (!s.traits.size) return { error: 'There are no traits in that line. Copy it again.' };
  const pairs = (t) => t.split(',').slice(0, 30).map(b => b.split('=')).filter(p => p.length === 2 && /^[a-z]{2,10}$/.test(p[0]));
  for (const [k, v] of pairs(f[4])) s.now[k] = whole(v.split('/')[0]);
  for (const b of f[5].split(';').slice(0, 60)) { const p = b.split('~'); if (p.length === 4 && p[0]) s.attacks.push({ name: plain(p[0], 40), traits: sum(s, p[1]).traits, d: whole(p[2], 10), damage: readDamage(p[3]) }); }
  for (const b of f[6].split(';').slice(0, 60)) {
    const p = b.split('~');
    if (p.length !== 4 || !p[0]) continue;
    const t = sum(s, p[1]);
    s.rolls.push({ name: plain(p[0], 40), traits: t.traits, mod: t.mod + (/^-?\d{1,2}$/.test(p[2]) ? Number(p[2]) : 0), d: whole(p[3], 10) });
  }
  for (const [k, v] of pairs(f[7])) s.x[k] = plain(v, 20);
  return { sheet: s };
}
/** "dex+Melee" as trait ids; a number in it is a bonus. Names the sheet does not have count as 0 dots. */
function sum(s, text) {
  const out = { traits: [], mod: 0 };
  for (const w of String(text).split('+').filter(Boolean)) {
    const id = key(w);
    if (/^\d+$/.test(w)) out.mod += Number(w);
    else if (id && out.traits.length < 4) { if (!s.traits.has(id)) s.traits.set(id, { id, name: ATTR[id] || plain(w, 30), dots: 0, spec: '' }); out.traits.push(id); }
  }
  return out;
}
const readDamage = (t) => { const m = /^(S?)(-?\d{1,2})([BLA?])$/.exec(t || ''); return m ? { strength: Boolean(m[1]), dice: Number(m[2]), type: DAMAGE[m[3]] || '' } : null; };

/** The same line from a filled-in form: { game, name, traits: [[name, dots, specialty]], attacks: [[name, attr, ability, difficulty, damage]], breed, auspice, rank }. */
export function writeLine(form) {
  const word = (t, n = 30) => plain(String(t || '').replace(/[|,;=~*+\r\n]/g, ' '), n);
  const traits = form.traits.map(([n, d, spec]) => [ATTR[n] ? n : word(n), Math.min(10, Math.max(0, Math.trunc(Number(d)) || 0)), word(spec, 40)]).filter(([n, d]) => n && (d || ATTR[n]));
  const dots = (n) => traits.find(t => key(t[0]) === n)?.[1] || 0;
  const attacks = form.attacks.filter(a => word(a[0])).map(a => {
    const dm = parseDamage(a[4]);
    return [word(a[0], 40), a[1] ? `${a[1]}${a[2] ? `+${word(a[2])}` : ''}` : '', /^([2-9]|10)$/.test(a[3]) ? a[3] : '', dm ? `${dm.strength ? 'S' : ''}${dm.dice}${{ bashing: 'B', lethal: 'L', aggravated: 'A' }[dm.type] || '?'}` : ''].join('~');
  });
  const more = [], sp = SPLATS[form.game];
  if (form.game === 'w') {
    if (form.breed) more.push(`breed=${form.breed}`);
    if (form.auspice) more.push(`auspice=${form.auspice}`);
    more.push(`rank=${form.rank || 1}`);
  } else if (form.game !== 'r') {
    const st = { splat: sp, inputs: { [`${sp}_adv_0_0_name`]: 'Fortitude' }, dots: { [`${sp}_attr_sta`]: dots('sta'), [`${sp}_adv_0_0_dots`]: form.game === 'v' ? dots('fortitude') : 0 } };
    more.push(`soak=${['bashing', 'lethal', 'aggravated'].map(t => soakPool(st, t).pool).join('/')}`);
  }
  return `1|${form.game}|${word(form.name, 40) || 'Nameless'}|${traits.map(([n, d, spec]) => `${n}=${d}${spec ? `*${spec}` : ''}`).join(',')}||${attacks.join(';')}||${more.join(',')}`;
}

/* ---------- traits ---------- */

/** Every trait to choose from, in groups: [[heading, [trait, …]], …]. Abilities without dots are there too. */
export function traitGroups(s) {
  const get = (name) => s.traits.get(key(name)) || { id: key(name), name, dots: 0, spec: '' };
  const cols = COLUMNS[s.game], used = new Set([...Object.keys(ATTR), ...cols.flat().map(key), ...EXTRA[s.game].map(key)]);
  const own = [...s.traits.values()].filter(t => !used.has(t.id));
  const extra = EXTRA[s.game].map(key).map(id => s.traits.get(id)).filter(t => t?.dots);
  return [['Attributes', Object.keys(ATTR).map(id => s.traits.get(id) || { id, name: ATTR[id], dots: 0, spec: '' })],
    ...['Talents', 'Skills', 'Knowledges'].map((h, i) => [h, cols[i].map(get)]), ['Powers and more', [...own, ...extra]]].filter(([, l]) => l.length);
}
const trait = (s, id) => s.traits.get(id) || { id, name: ATTR[id] || [...COLUMNS[s.game].flat(), ...EXTRA[s.game]].find(n => key(n) === id) || id, dots: 0, spec: '' };
/** Dots of a trait, in the form a werewolf is in. */
export function dotsOf(s, id, form = 'homid') {
  const v = trait(s, id).dots, b = s.game === 'w' && form !== 'homid' && ['str', 'dex', 'sta', 'man', 'app'].includes(id) ? WEREWOLF_FORMS[form][id] : 0;
  return b === 'zero' ? 0 : (b ? Math.max(['man', 'app'].includes(id) ? 0 : 1, v + b) : v);
}
/** Potence with Strength, Celerity with Dexterity (V20 p.142, 192), for vampires and ghouls. */
function blood(s, ids) {
  if (!['v', 'h'].includes(s.game)) return null;
  const want = ids.includes('dex') ? 'celerity' : (ids.includes('str') ? 'potence' : ''), t = want && s.traits.get(want);
  return t && t.dots && !ids.includes(want) ? t : null;
}
/** How hurt the sheet said this character was: 0 to 7. */
export function woundsOnSheet(s) {
  const n = String(s.x.hurt || '').split('/').reduce((a, b) => a + (Number(b) || 0), 0);
  return n ? Math.min(7, Math.max(1, n - (Number(s.x.bruised) || 0))) : 0;
}
export const formOnSheet = (s) => (FORMS.includes(s.x.form) ? s.x.form : 'homid');

/* ---------- a roll that is set up ---------- */

/**
 * roll: { title, traits: [ids], mod, d, advice, extra: [[label, dice]], safe, kind, hurts (wounds count: true, false or by its traits), nm, blood: false to leave it out, min }
 * play: { wound, form, nightmare }
 * Returns { n, parts: [[label, dice]], notes, blocked, nm, spec, bonus }.
 */
export function count(s, roll, play = {}) {
  const wound = play.wound || 0, form = play.form || 'homid', ids = (roll.traits || []).filter(Boolean), notes = [], parts = [];
  let bonus = null, spec = '';
  if (s) {
    for (const id of ids) {
      const t = trait(s, id), v = dotsOf(s, id, form);
      parts.push([t.name, v]);
      if (t.spec) spec = [spec, t.spec].filter(Boolean).join(', ');
      if (!v && !ATTR[id] && !roll.quiet) {
        if (COLUMNS[s.game][2].some(n => key(n) === id)) notes.push(`No dots in ${t.name}. Without a dot in a Knowledge you usually can’t try.`);
        if (COLUMNS[s.game][1].some(n => key(n) === id)) notes.push(`No dots in ${t.name}. A Skill without dots is usually 1 harder.`);
      }
    }
    bonus = blood(s, ids);
    if (bonus && roll.blood !== false) parts.push([bonus.name, bonus.dots]);
    if (s.game === 'w' && ids.includes('rage') && !roll.kind) notes.push('4 or more successes on a Rage roll is a frenzy.');
  }
  for (const [label, n] of roll.extra || []) if (n) parts.push([label, n]);
  if (roll.mod) parts.push([parts.length ? 'bonus' : (roll.init ? 'Dexterity + Wits' : 'dice'), roll.mod]);
  const act = roll.hurts ?? (!roll.safe && (ids.length === 0 || ids.some(id => ATTR[id])));
  const loss = act && s?.game !== 'r' ? WOUNDS[wound][1] : 0;
  let blocked = roll.blocked || '';
  if (loss === -99) blocked = 'Incapacitated: you can’t act.';
  else if (loss) parts.push(['wounds', loss]);
  let n = Math.max(0, parts.reduce((a, p) => a + p[1], 0));
  if (roll.min && n < roll.min) n = roll.min;
  if (roll.cap && n > roll.cap[0]) { n = Math.max(0, roll.cap[0]); notes.push(roll.cap[1]); }
  n = Math.min(50, n);
  let nm = 0;
  if (s?.game === 'c' && (roll.dreams || ids.includes('glamour'))) nm = Math.min(n, roll.nm ?? (play.nightmare || 0));
  return { n, parts, notes, blocked, nm, spec, bonus };
}
/** "Dexterity 3 + Melee 2 − wounds 1" */
export const sumText = (parts) => parts.map(([l, v], i) => `${v < 0 ? '− ' : (i ? '+ ' : '')}${l === 'dice' && !i ? '' : `${l} `}${Math.abs(v)}`).join(' ');

/* ---------- ready rolls ---------- */

const damageText = (d) => `${d.strength ? 'Str' : ''}${d.dice || !d.strength ? `${d.strength ? (d.dice < 0 ? '−' : '+') : ''}${Math.abs(d.dice)}` : ''}${d.type ? ` ${d.type}` : ''}`;
/** Everything with a name: [{ group, name, roll }]. `roll` goes to count(). */
export function readyRolls(s, play = {}, kept = []) {
  const out = [];
  s.attacks.forEach(a => out.push({ group: 'Your attacks', name: a.name, off: a.traits.length || a.damage ? '' : 'Nothing to roll',
    roll: a.traits.length ? { title: a.name, traits: a.traits, d: a.d || 6, damage: a.damage, kind: 'hit', advice: a.damage ? `Damage ${damageText(a.damage)}.` : '' } : hurtRoll(s, a.name, a.damage || { dice: 1, type: '' }, 1) }));
  [...s.rolls, ...kept].forEach(r => out.push({ group: 'Your own rolls', name: r.name, roll: { title: r.name, traits: r.traits, mod: r.mod, d: r.d || 6 } }));
  specials(s).forEach(x => out.push({ group: x.group || `${GAMES[s.game]} rolls`, name: x.name, special: x.id, say: x.say }));
  for (const r of READY[s.game]) {
    const ids = [r.attr, ...(r.ability ? [key(r.ability)] : [])], v = r.ability ? dotsOf(s, ids[1]) : null;
    const about = commonNote({ ...r }, v, r.ability, s.game === 'w' ? play.form || 'homid' : '');
    const dm = parseDamage(about.damage || r.damage);
    if (s.game === 'w' && r.name === 'Bite' && play.form === 'hispo' && dm) dm.dice++; // the jaws of a dire wolf (W20)
    // the hint without the "no dots" line: count() says that one
    const advice = about.short ? r.advice : (about.hint ?? r.advice);
    const d = Number(/^Difficulty (\d+)/.exec(advice)?.[1]) || r.d;
    out.push({ group: r.group === 'Do' ? (r.heading || 'Do') : r.group, name: r.name, off: about.blocked || '',
      roll: { title: r.name, traits: ids, mod: r.mod, d: d || 6, unsure: !d, advice, damage: dm, kind: dm || (r.group === 'Fight' && r.heading !== 'Defend') ? 'hit' : '' } });
  }
  return out;
}
/** The damage roll after a hit: each success after the first adds a die (V20 p.272, W20 p.290, M20 p.412). */
export function hurtRoll(s, name, dm, successes) {
  return { title: `Damage: ${name}`, traits: dm.strength && s ? ['str'] : [], extra: [[dm.strength ? 'attack' : 'damage', dm.dice], ['extra successes', Math.max(0, successes - 1)]], safe: true, d: 6, min: 1, kind: `harm|${dm.type}`,
    hurts: Boolean(dm.strength && s && ['v', 'w', 'h'].includes(s.game)), quiet: true };
}

/* ---------- rolls a game has to itself ---------- */

const dot = (s, id) => s.traits.get(id)?.dots || 0;
const list = (name, label, options, value = '') => ({ name, label, options, value });
const number = (name, label, value, lo, hi) => ({ name, label, value, lo, hi });
const MOON_LIST = Object.entries(MOONS).map(([k, m]) => [k, m.label]);

/** { id, name, say, group, ask(play): fields, make(values, play): roll } */
export function specials(s) {
  const g = s.game, out = [], add = (id, name, say, ask, make, group) => out.push({ id, name, say, ask, make, group });
  if (g !== 'r') add('soak', 'Soak damage', 'Take damage off before you mark it', () => [list('type', 'What kind of damage?', [['bashing', 'Bashing: fists, falls'], ['lethal', 'Lethal: blades, bullets'], ['aggravated', 'Aggravated: fire, claws']], 'bashing')], (v, play) => soak(s, v.type, play), 'Fight');
  add('init', 'Initiative', 'One die + Dexterity + Wits', () => [], (v, play) => initiative(s, play), 'Fight');
  const ghoul = g === 'h' && 'blood' in s.now;
  if ((g === 'v' || ghoul) && !dot(s, 'rage')) {
    const c = dot(s, 'selfcontrol') || dot(s, 'instinct'), label = dot(s, 'selfcontrol') || !dot(s, 'instinct') ? 'Self-Control' : 'Instinct';
    add('frenzy', 'Resist frenzy', 'Hold back the Beast', () => [list('d', 'What set it off?', g === 'v'
      ? [['3', 'The smell of blood (3)'], ['4', 'A taunt, or danger (4)'], ['6', 'Pushed around, or the taste of blood (6)'], ['7', 'A loved one in danger (7)'], ['8', 'Public humiliation (8)']]
      : [['3', 'Pushed around (3)'], ['4', 'A loved one in danger (4)'], ['5', 'Public humiliation (5)']], g === 'v' ? '6' : '4'), ...(g === 'v' ? [number('blood', 'Blood you have now', s.now.blood || 10, 0, 50)] : [])],
    (v) => ({ extra: [[label, g === 'v' ? c : Math.max(1, c)]], d: +v.d, kind: 'frenzy', hurts: false, advice: `From the book’s list (V20 p.${g === 'v' ? '298' : '298, 501'}).`,
      ...(g === 'v' ? { cap: dot(s, 'humanity') ? [Math.min(v.blood, dot(s, 'humanity')), 'Never more dice than your Blood or Humanity.'] : [v.blood, 'Never more dice than your Blood.'] } : {}) }));
  }
  if (g === 'v') {
    const hum = dot(s, 'humanity'), cap = hum ? { cap: [hum, 'Never more dice than your Humanity.'] } : {};
    add('fear', 'Resist fear', 'Stand your ground against fire and sun', () => [list('d', 'What scares you?', [['3', 'A lit cigarette (3)'], ['5', 'A torch (5)'], ['6', 'A bonfire (6)'], ['7', 'Being burned, or weak sunlight (7)'], ['8', 'Direct sunlight (8)'], ['9', 'A burning building (9)']], '6')],
      (v) => ({ extra: [['Courage', dot(s, 'courage')]], d: +v.d, kind: 'fear', hurts: false, advice: 'V20 p.299.', ...cap }));
    add('hunt', 'Hunt for blood', 'One roll for each hour', () => [list('how', 'How do you hunt?', [['wit+streetwise', 'Find somebody alone'], ['app+subterfuge', 'Seduce somebody'], ['sta+athletics', 'Chase somebody down']], 'wit+streetwise'),
      list('d', 'Where?', [['4', 'A slum (4)'], ['5', 'A poor area (5)'], ['6', 'Downtown (6)'], ['7', 'A suburb (7)'], ['8', 'Somewhere well patrolled (8)']], '6')],
    (v) => ({ traits: v.how.split('+'), d: +v.d, kind: 'hunt', advice: 'V20 p.259.' }));
    add('wake', 'Notice something by day', 'Perception, with Auspex', () => [], () => ({ extra: [['Perception', dot(s, 'per')], ['Auspex', dot(s, 'auspex')]], d: 8, kind: 'wake', hurts: false, advice: 'Then roll Humanity or Path to wake up.' }));
    add('guilt', 'Degeneration', 'After a sin against your Humanity or Path', () => [], () => { const v = dot(s, 'conscience') || !dot(s, 'conviction') ? ['Conscience', dot(s, 'conscience')] : ['Conviction', dot(s, 'conviction')]; return { extra: [v], d: 8, kind: 'guilt', hurts: false, noWill: true, advice: 'Willpower can’t buy a success here (V20 p.310).' }; });
  }
  if (g === 'w' || dot(s, 'rage')) {
    add('rage', 'Check for frenzy', 'Roll Rage. You want few successes', (play) => [list('moon', 'Which moon is it?', MOON_LIST, play.moon || 'half'), number('rage', 'Rage you have now', Math.max(dot(s, 'rage'), s.now.rage || 0), 0, 20)], (v, play) => {
      const rank = Number(s.x.rank) || 1, easy = g === 'w' && (s.x.auspice === v.moon || play.form === 'crinos') ? 1 : 0, hard = g !== 'w' ? 0 : (rank >= 4 ? 2 : (rank === 3 ? 1 : 0));
      const need = g !== 'w' ? 4 : (rank >= 6 ? 6 : (rank === 5 ? 5 : 4));
      return { extra: [['Rage', v.rage]], d: Math.min(10, MOONS[v.moon].difficulty - easy + hard), kind: `rage|${need}`, hurts: false, moon: v.moon, advice: `Fewer than ${need} successes and you keep your head. The moon sets the difficulty${easy ? ', 1 easier for you' : ''}${hard ? `, ${hard} harder at your Rank` : ''}.` };
    });
  }
  if (g === 'w') {
    add('shift', 'Change form', 'Without spending Rage', (play) => [list('to', 'Into which form?', FORMS.filter(f => f !== (play.form || 'homid')).map(f => [f, WEREWOLF_FORMS[f].label]), (play.form || 'homid') === 'crinos' ? 'homid' : 'crinos')], (v, play) => {
      const from = play.form || 'homid', steps = Math.abs(FORMS.indexOf(v.to) - FORMS.indexOf(from));
      return { traits: ['sta', 'primalurge'], d: WEREWOLF_FORMS[from].shift, kind: `shift|${v.to}|${steps}`, advice: `From ${WEREWOLF_FORMS[from].label} it takes ${many(steps, 'success', 'successes')}. With 1 Rage, or back to your breed form, there is no roll: just pick the form.` };
    });
    add('sideways', 'Step sideways', 'Cross the Gauntlet', () => [list('d', 'How thick is it?', [['4', 'A strong caern (4 or less)'], ['5', 'Deep wilderness (5)'], ['6', 'The country (6)'], ['7', 'A city street (7)'], ['8', 'Downtown (8)'], ['9', 'A laboratory (9)']], '6')], (v) => ({ extra: [['Gnosis', dot(s, 'gnosis')]], d: +v.d, kind: 'cross', hurts: false, advice: 'W20 p.309.' }));
    add('meditate', 'Meditate for Gnosis', 'Once a day', () => [], () => ({ traits: ['wit', 'enigmas'], d: 8, kind: 'meditate', advice: '1 harder for each extra day in the same week.' }));
  }
  if (g === 'm') {
    add('cast', 'Cast an Effect', 'Roll Arete', () => [list('how', 'How does it look?', [['c', 'Coincidental: it could be chance'], ['v', 'Vulgar: plainly magick'], ['w', 'Vulgar, with witnesses']], 'c'), number('ball', 'Highest Sphere used', 1, 1, 10), number('help', 'Help (−) or trouble (+)', 0, -3, 3)], (v) => {
      const raw = v.ball + { c: 3, v: 4, w: 5 }[v.how] + v.help, extra = Math.max(0, raw - 10), will = dot(s, 'willpower');
      return { extra: [['Arete', dot(s, 'arete')]], d: Math.min(10, Math.max(3, raw)), kind: `cast|${v.how}|${v.ball}|${extra}`, hurts: false, advice: `Difficulty: Sphere + ${{ c: 3, v: 4, w: 5 }[v.how]}, moved by 3 at most (M20 p.502).${extra ? ` That is ${extra} past 10, so you need ${extra} more than usual (p.536).` : ''}`, ...(will ? { cap: [will, 'Never more dice than your Willpower.'] } : {}) };
    });
    add('backlash', 'Paradox backlash', 'Roll your Paradox', () => [number('p', 'Paradox you have now', s.now.paradox || 1, 1, 30)], (v) => ({ extra: [['Paradox', v.p]], d: 6, kind: `backlash|${v.p}`, hurts: false, advice: 'M20 p.506.' }));
  }
  const arts = [...s.traits.values()].filter(t => t.dots && !ATTR[t.id] && ![...COLUMNS[g].flat(), ...EXTRA[g], 'Actor', 'Fae', 'Nature', 'Prop', 'Scene', 'Time', 'Glamour', 'Banality', 'Rage', 'Gnosis'].some(n => key(n) === t.id));
  const realms = ['Actor', 'Fae', 'Nature', 'Prop'].map(n => s.traits.get(key(n))).filter(t => t?.dots);
  if (g === 'c' || (g === 'h' && realms.length)) {
    if (arts.length) add('cantrip', 'Cast a cantrip', 'Art + Realm', () => [list('art', 'Which Art?', arts.map(t => [t.id, `${t.name} ${t.dots}`]), arts[0].id), list('realm', 'Which Realm? With several, the lowest', realms.length ? realms.map(t => [t.id, `${t.name} ${t.dots}`]) : [['', 'None']], realms[0]?.id || '')],
      (v) => ({ traits: [v.art, v.realm], d: 8, dreams: true, hurts: false, quiet: true, advice: 'It starts at 8. A bunk makes it easier (C20 p.194). Scene and Time add no dice.' }));
  }
  if (g === 'c') {
    add('unleash', 'Unleash an Art', 'Glamour + Nightmare', () => [number('nm', 'Nightmare you have now', s.now.nightmare || 0, 0, 9)], (v) => { const nm = Math.min(10, v.nm + 1); return { extra: [['Glamour', dot(s, 'glamour')], ['Nightmare', nm]], d: 7, dreams: true, nm, kind: 'unleash', hurts: false, advice: 'Costs 2 Glamour and adds 1 Nightmare, which is counted here.' }; });
    add('trigger', 'Resist Banality', 'When a trigger comes up', () => [], () => ({ extra: [['Glamour', dot(s, 'glamour')]], d: 8, dreams: true, kind: 'banal', hurts: false, advice: '' }));
  }
  if (g === 'h') {
    const paths = arts.length ? 'With the right powers' : '';
    if (paths) {
      const lores = COLUMNS.h.flat().filter(n => dot(s, key(n))).map(n => [key(n), `${n} ${dot(s, key(n))}`]);
      add('path', 'Use a sorcerer’s Path', 'Attribute + the Path’s Ability', () => [list('attr', 'Your casting Attribute', Object.entries(ATTR), 'int'), list('abi', 'The Path’s Ability', lores.length ? lores : [['occult', 'Occult 0']], lores.some(l => l[0] === 'occult') ? 'occult' : lores[0]?.[0] || 'occult'), number('lv', 'Level you use', 1, 1, 5)],
        (v) => ({ traits: [v.attr, v.abi], d: v.lv + 4, advice: 'Costs 1 Willpower, which adds no success (M20 Sorcerer p.12).' }), paths);
      add('psychic', 'Use a psychic power', 'Roll Willpower', () => [number('lv', 'Level you use', 1, 1, 5)], (v) => ({ extra: [['Willpower', dot(s, 'willpower')]], d: v.lv + 3, hurts: false, advice: 'Costs 1 Willpower, which adds no success (M20 Sorcerer p.54).' }), paths);
    }
    if (dot(s, 'truefaith')) add('faith', 'True Faith', 'Drive something back, or hold off a power', () => [list('what', 'What do you do?', [['repel', 'Drive it back'], ['resist', 'Resist a power']], 'repel'), number('will', 'Its Willpower (to drive it back)', 6, 2, 10)],
      (v) => ({ extra: [['True Faith', dot(s, 'truefaith')]], d: v.what === 'resist' ? 7 : v.will, kind: `faith|${v.what}`, hurts: false, advice: 'Costs 1 Willpower, which adds no success (Hunters Hunted II p.84).' }), 'With the right powers');
  }
  return out.map(x => ({ ...x, make: (v, play) => ({ title: x.name, ...x.make(v, play) }) }));
}

function initiative(s, play) {
  const form = play.form || 'homid', cel = ['v', 'h'].includes(s.game) ? dot(s, 'celerity') : 0;
  return { init: true, extra: [['Dexterity', dotsOf(s, 'dex', form)], ['Wits', dotsOf(s, 'wit', form)], ['Celerity', cel]], hurts: true, d: 6, advice: '' };
}
function soak(s, type, play) {
  const base = { safe: true, kind: `soak|${type}`, hurts: false, d: 6, advice: '' }, i = ['bashing', 'lethal', 'aggravated'].indexOf(type);
  if (s.game === 'w') {
    const form = play.form || 'homid', home = ['homid', 'lupus'].includes(s.x.breed) ? s.x.breed : '', use = type === 'bashing' || form !== home;
    const parts = [['Stamina', use ? dotsOf(s, 'sta', form) : 0], ['armor', Number(s.x.armor) || 0]];
    return { ...base, extra: parts, blocked: parts[0][1] + parts[1][1] ? '' : 'Nothing to soak this with: in your breed form, Stamina soaks only bashing.',
      advice: !use ? 'In your breed form, Stamina soaks only bashing.' : (type === 'aggravated' ? 'Silver can’t be soaked outside your breed form.' : '') };
  }
  const [n, d] = String((s.x.soak || '').split('/')[i] || '0').split('@').map(Number);
  const advice = { v: ['Bashing that gets past the soak is halved, rounded down.', '', 'Against fire and sunlight, leave out your armor.'], c: ['', 'Chimerical lethal damage can also be soaked with Stamina: add it with the + button.', ''] }[s.game]?.[i] || '';
  return { ...base, d: d || 6, extra: [['Soak', n || 0]], advice, blocked: n || (s.game === 'c' && i === 1) ? '' : `Nothing to soak ${type} damage with.` };
}

/* ---------- what a result means ---------- */

const KIND = /^(?:hit|frenzy|fear|hunt|wake|guilt|cross|meditate|unleash|banal|harm\|(?:bashing|lethal|aggravated)?|soak\|(?:bashing|lethal|aggravated)|rage\|[456]|shift\|(?:homid|glabro|crinos|hispo|lupus)\|[1-4]|cast\|[cvw]\|\d{1,2}\|\d{1,2}|backlash\|\d{1,2}|faith\|(?:repel|resist))$/;
export const cleanKind = (k) => (typeof k === 'string' && KIND.test(k) ? k : '');

/** One or two plain sentences, or nothing. `result` comes from settle(). */
export function meaning(kind, { net, botch, gain, tone }, r = {}) {
  const [a, b, c, d] = cleanKind(kind).split('|'), out = [];
  const yes = net > 0;
  if (a === 'hit') out.push(yes ? 'A hit.' : (botch ? 'Something goes wrong.' : 'A miss.'));
  if (a === 'harm') out.push(yes ? `${many(net, 'level')} of ${b ? `${b} ` : ''}damage. The target soaks next.` : 'Nothing gets through.');
  if (a === 'soak') out.push(yes ? `Take ${net} off the ${b} damage, then mark what is left.` : 'All of the damage goes through.');
  if (a === 'frenzy') out.push(yes ? `You hold on for ${many(net, 'turn')}. Five successes in all end it.` : 'The Beast takes over.');
  if (a === 'fear') out.push(yes ? `You stand your ground for ${many(net, 'turn')}. Five successes in all end it.` : 'You flee in blind panic.');
  if (a === 'wake') out.push(yes ? 'Something is wrong. Now roll Humanity or Path, difficulty 8, to wake.' : 'You sleep on.');
  if (a === 'hunt') out.push(yes ? 'You catch somebody.' : (botch ? 'The hunt goes wrong.' : 'An hour with nothing to show for it.'));
  if (a === 'guilt') out.push(yes ? 'You feel it, and lose nothing.' : (botch ? 'You lose 1 Humanity or Path and 1 Conscience or Conviction, and gain a derangement.' : 'You lose 1 Humanity or Path.'));
  if (a === 'rage') out.push(net >= +b ? (net >= 6 ? 'Berserk frenzy, in the Thrall of the Wyrm. Willpower can’t stop it (W20 p.262).' : 'You frenzy, unless you spend 1 Willpower at once.') : 'You keep your head.');
  if (a === 'shift') out.push(net >= +c ? `You are in ${WEREWOLF_FORMS[b].label} form.` : (botch ? 'The change goes wrong.' : `Not enough: ${WEREWOLF_FORMS[b].label} needs ${c}.`));
  if (a === 'cross') out.push(yes ? `You cross ${net === 1 ? 'in 5 minutes' : (net === 2 ? 'in 30 seconds' : 'at once')}.` : (botch ? 'Caught in the Gauntlet. Another Garou has to pull you free.' : 'You stay where you are. Wait an hour before you try again.'));
  if (a === 'meditate') out.push(yes ? 'You regain 1 Gnosis for the hour.' : 'Nothing comes today.');
  if (a === 'cast') {
    const ball = +c, past = +d, n = net - past;
    if (botch) out.push(`The Effect is wasted and you gain ${{ c: ball, v: 1 + ball, w: 2 + 2 * ball }[b]} Paradox.`);
    else {
      if (tone === 'bad' && r.need) out.push('Not finished. With about half of what you need, you may keep going at +1 difficulty (M20 p.503).');
      else if (yes && n < 1) out.push(`Not enough: past difficulty 10 you need more than ${past}.`);
      else if (n > 0) {
        const harm = n < 6 ? [0, 0, 2, 6, 8, 10][n] : 2 * n, long = n < 6 ? ['', 'one turn', 'one scene', 'one day', 'one story', 'six months'][n] : 'as long as your Storyteller allows';
        out.push(`${many(n, 'success', 'successes')} to use: ${harm ? `up to ${harm} levels of damage or healing` : 'no damage'}, or it lasts ${long}.`);
      }
      if (b !== 'c' && yes) out.push('You gain 1 Paradox for vulgar magick.');
    }
  }
  if (a === 'backlash') out.push(botch ? `All ${b} Paradox slips away harmlessly.` : (yes ? `${Math.min(net, +b)} Paradox bursts out. The table on M20 p.506 says what it does.` : 'Nothing happens, and no Paradox leaves.'));
  if (a === 'unleash') out.push(botch ? 'The Dreaming runs wild. You gain an Imbalance and a Banality trigger, and can’t use Glamour or Arts for the scene.' : (yes ? `More than the Art’s dots, and it runs wild: compare ${net}.` : 'The Dreaming does not answer.'));
  if (a === 'banal') out.push(yes ? 'You shrug it off.' : `Banality gets in: add 1${botch ? ', or one for each 1 you rolled' : ''}.`);
  if (a === 'faith') out.push(yes ? (b === 'repel' ? 'It is driven back.' : `Take ${net} off the power used on you.`) : 'Your faith does not hold it.');
  if (gain) out.push(`Add ${gain} Nightmare.`);
  return out.join(' ');
}
/** For most rolls successes are good news. For these the colour turns round. */
export const toneOf = (kind, res) => { const [a, b, c] = cleanKind(kind).split('|'); if (a === 'rage') return res.net >= +b ? 'botch' : 'good'; if (a === 'shift' && !res.botch) return res.net >= +c ? 'good' : 'bad'; return res.tone; };
