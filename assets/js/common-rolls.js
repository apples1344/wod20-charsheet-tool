import { findRolls } from './find-roll.js';
// Common rolls: everyday actions with plain names, worked out from the sheet in Play Mode.
// Names and groups are this site's own. The Storyteller can always ask for another pair or number.
// The pure half (no DOM) comes first so it can be tested.

// Checked against V20 p.257-266 and 274-278, W20 p.270-302, M20 p.402-405 and 445-453, C20 p.252-257 and 276-285.
// Each game keeps its own book's version. Where a book has none, another's fills the gap and the advice says which.
// Wraith was not checked, so it keeps only the plain ones and gets no advice on difficulty.
const V = ['mortal', 'vampire'], W = ['werewolf'], M = ['mage'], C = ['changeling'], ALL = [...V, ...W, ...M, ...C], WR = ['wraith'];
/**
 * [name, Attribute, Ability id(s) or none, only on these games, advice, heading inside the tab, damage, extra dice].
 * A name may come back for another game with other traits; it never appears twice on one sheet.
 */
const MOVING = 'Moving', MAKING = 'Making and knowing';
const STRIKE = 'Bare hands', GRAPPLE = 'Grapple and trip', ARMED = 'Weapons', DEFEND = 'Defend';
const ROLLS = {
  Fight: [
    ['Punch', 'dex', ['brawl'], [...V, ...M, ...C], 'Difficulty 6.', STRIKE, 'Str B'],
    ['Punch', 'dex', ['brawl'], W, 'Difficulty 6.', STRIKE, 'Str B'],
    ['Punch', 'dex', ['brawl'], WR, '', STRIKE],
    ['Claw', 'dex', ['brawl'], W, 'Difficulty 6.', STRIKE, 'Str+1 A'],
    ['Bite', 'dex', ['brawl'], W, '', STRIKE, 'Str+1 A'], // advice and damage depend on the form
    ['Bite', 'dex', ['brawl'], ['vampire'], 'Grab or tackle them first. Difficulty 6, with 1 extra die.', STRIKE, 'Str+1 A', 1],
    ['Kick', 'dex', ['brawl'], ALL, 'Difficulty 7.', STRIKE, 'Str+1 B'],
    ['Haymaker', 'dex', ['brawl'], [...M, ...C], 'Difficulty 7. A hit can knock them back or down.', STRIKE, 'Str+2 B'],
    ['Haymaker', 'dex', ['brawl'], [...V, ...W], 'Difficulty 7. A hit can knock them back or down. Rule from M20.', STRIKE, 'Str+2 B'],
    ['Martial arts strike', 'dex', ['martial_arts'], M, 'Difficulty 5 for an elbow, knee or snap kick. Harder moves are 6 or 7.', STRIKE, 'Str+1 B'],
    ['Grab', 'str', ['brawl'], ALL, 'Difficulty 6. Roll damage to crush them, or just hold them.', GRAPPLE, 'Str B'],
    ['Grab', 'str', ['brawl'], WR, '', GRAPPLE],
    ['Tackle', 'str', ['brawl'], V, 'Difficulty 7. Then both roll Dexterity + Athletics at 7 or fall.', GRAPPLE, 'Str+1 B'],
    ['Tackle', 'dex', ['brawl'], [...W, ...M, ...C], 'Difficulty 7, with a run-up. Then both roll Dexterity + Athletics or fall.', GRAPPLE, 'Str B'],
    ['Trip', 'dex', ['brawl'], V, 'Difficulty 7. They roll Dexterity + Athletics at 8 or fall.', GRAPPLE, 'Str B'],
    ['Trip', 'dex', ['brawl'], [...W, ...M, ...C], 'Difficulty 8. A hit puts them on the ground.', GRAPPLE],
    ['Disarm', 'dex', ['melee'], ALL, '1 harder than your weapon. You need more successes than their Strength.', GRAPPLE],
    ['Blind them', 'dex', ['subterfuge'], [...W, ...M, ...C], 'Difficulty 9. Sand, spray or fingers: one turn per success.', GRAPPLE],
    ['Blind them', 'dex', ['subterfuge'], V, 'Difficulty 9. Sand, spray or fingers: one turn per success. Rule from M20.', GRAPPLE],
    ['Swing a weapon', 'dex', ['melee'], ALL, 'Use your weapon’s own difficulty, usually 6.', ARMED],
    ['Swing a weapon', 'dex', ['melee'], WR, '', ARMED],
    ['Pistol whip', 'dex', ['melee'], [...W, ...M, ...C], 'Difficulty 7. They may be stunned.', ARMED, 'Str+2 L'],
    ['Pistol whip', 'dex', ['melee'], V, 'Difficulty 7. They may be stunned. Rule from M20.', ARMED, 'Str+2 L'],
    ['Throw', 'dex', ['athletics'], ALL, 'Usually difficulty 6, harder for awkward things or long throws.', ARMED],
    ['Throw', 'dex', ['athletics'], WR, '', ARMED],
    ['Shoot', 'dex', ['firearms'], ALL, 'Difficulty 6 in range, 8 at long range, 4 within 2 metres.', ARMED],
    ['Shoot', 'dex', ['firearms'], WR, '', ARMED],
    ['Fire a burst', 'dex', ['firearms'], [...V, ...C], '2 extra dice, 1 harder: usually 7. Uses 3 bullets.', ARMED, '', 2],
    ['Fire a burst', 'dex', ['firearms'], [...W, ...M], '3 extra dice, 1 harder: usually 7. Uses 3 bullets.', ARMED, '', 3],
    ['Dodge', 'dex', ['athletics'], [...V, ...M], 'Usually difficulty 6. Each success takes one from the attacker.', DEFEND],
    ['Dodge', 'dex', ['athletics'], W, 'Difficulty 5 up close, 9 or 10 against guns at close range.', DEFEND],
    ['Dodge', 'dex', ['athletics'], C, 'Difficulty 6, or 8 against bows, 9 against guns and 10 against bursts or shotguns.', DEFEND],
    ['Dodge', 'dex', ['athletics'], WR, '', DEFEND],
    ['Block', 'dex', ['brawl'], [...V, ...C], 'Difficulty 6. For bashing attacks, unless you wear armor.', DEFEND],
    ['Block', 'dex', ['brawl'], W, 'From 5 against a fist to 8 against a blade.', DEFEND],
    ['Block', 'dex', ['brawl'], M, 'The difficulty varies: ask your Storyteller.', DEFEND],
    ['Parry', 'dex', ['melee'], [...V, ...C], 'Difficulty 6. Needs a weapon in hand.', DEFEND],
    ['Parry', 'dex', ['melee'], W, 'From 5 against a fist to 8 against a blade. Needs a weapon in hand.', DEFEND],
    ['Parry', 'dex', ['melee'], M, 'The difficulty varies. Needs a weapon in hand.', DEFEND],
    ['Ambush', 'dex', ['stealth'], W, 'Usually difficulty 6, against their Perception + Alertness. Win, and you attack first. Rule from V20.', DEFEND],
    ['Ambush', 'dex', ['stealth'], [...V, ...M, ...C], 'Usually difficulty 6, against their Perception + Alertness. Win, and you attack first.', DEFEND]
  ],
  Notice: [
    ['Spot trouble', 'per', ['alertness']],
    ['Read someone', 'per', ['empathy']],
    ['Catch a lie', 'per', ['subterfuge'], V, 'Usually difficulty 7, against their Manipulation + Subterfuge.'],
    ['Catch a lie', 'per', ['subterfuge'], [...W, ...M, ...WR]],
    ['Catch a lie', 'per', ['empathy'], C],
    ['Search a place', 'per', ['investigation']],
    ['Track', 'per', ['primal-urge', 'survival'], W, 'Usually difficulty 7. Survival fits better in Homid form.'],
    ['Track', 'per', ['survival'], C, 'In a city, roll Perception + Investigation.'],
    ['Track', 'per', ['survival'], [...V, ...M, ...WR]],
    ['Read the room', 'per', ['etiquette'], C, 'Usually difficulty 6.'],
    ['Read the room', 'per', ['etiquette'], [...V, ...W, ...M], 'Usually difficulty 6. Rule from C20.'],
    ['Sense the uncanny', 'per', ['awareness', 'primal-urge', 'kenning']]
  ],
  Talk: [
    ['Lie', 'man', ['subterfuge'], V, 'Usually difficulty 7. Fast-talk uses the same dice, usually at 6.'],
    ['Lie', 'man', ['subterfuge'], W, 'The difficulty is their Subterfuge plus the better of their Intelligence and Perception. To fast-talk: their Wits + Streetwise.'],
    ['Lie', 'man', ['subterfuge'], M, 'The difficulty is their Wits + Subterfuge.'],
    ['Fast-talk', 'man', ['subterfuge'], C, 'The difficulty is their Willpower.'],
    ['Lie', 'man', ['subterfuge'], WR],
    ['Be believed', 'man', ['empathy'], C, 'The difficulty is their Intelligence + Subterfuge, lower if it is true.'],
    ['Charm', 'cha', ['empathy'], V, 'Usually difficulty 6.'],
    ['Charm', 'cha', ['empathy'], [...W, ...M, ...C, ...WR]],
    ['Flirt', 'app', ['subterfuge'], [...V, ...W], 'An opening line: the difficulty is their Wits + 3.'],
    ['Flirt', 'app', ['subterfuge'], C, 'An opening line: the difficulty is their Wits + 3. Rule from V20.'],
    ['Flirt', 'app', ['subterfuge'], M, 'Any Social trait fits. The difficulty is their Wits + Subterfuge.'],
    ['Flirt', 'app', ['subterfuge'], WR],
    ['Banter', 'wit', ['subterfuge'], [...V, ...W], 'After the opening line: the difficulty is their Intelligence + 3.'],
    ['Banter', 'wit', ['subterfuge'], C, 'After the opening line: the difficulty is their Intelligence + 3. Rule from V20.'],
    ['Persuade', 'cha', ['persuasion']],
    ['Question gently', 'man', ['empathy'], V, 'Usually difficulty 6, against their Willpower.'],
    ['Threaten', 'man', ['intimidation'], V, 'Usually difficulty 6, against their Willpower.'],
    ['Threaten', 'man', ['intimidation'], [...W, ...C], 'For questioning someone, the difficulty is their Willpower.'],
    ['Threaten', 'man', ['intimidation'], M, 'To question someone: usually difficulty 6, against their Willpower.'],
    ['Threaten', 'man', ['intimidation'], WR],
    ['Loom over someone', 'str', ['intimidation'], V, 'Usually difficulty 6, against their Willpower or Strength + Intimidation.'],
    ['Stare down', 'cha', ['intimidation'], W, 'The difficulty is their Willpower. If your Rage is higher than this pool, roll Rage.'],
    ['Stare down', 'cha', ['intimidation'], M, 'Usually difficulty 8, against their Willpower.'],
    ['Stare down', 'cha', ['intimidation'], C, 'Both sides roll. Most successes wins.'],
    ['Stare down', 'cha', ['intimidation'], V, 'Both sides roll. Most successes wins. Rule from C20.'],
    ['Inspire', 'cha', ['leadership'], V, 'Usually difficulty 6, higher for a hostile crowd.'],
    ['Inspire', 'cha', ['leadership'], [...W, ...M, ...C, ...WR]],
    ['Give a speech', 'cha', ['expression'], M, 'Usually difficulty 7.'],
    ['Perform', 'cha', ['performance'], V, 'Usually difficulty 7.'],
    ['Taunt', 'man', ['expression'], W, 'Against other Garou; use Intimidation for anyone else. The difficulty is their Wits + 4.'],
    ['Perform', 'cha', ['performance'], W],
    ['Perform', 'man', ['art'], M],
    ['Perform', 'cha', ['expression'], C],
    ['Cutting remark', 'man', ['etiquette'], C, 'Usually difficulty 7.'],
    ['Cutting remark', 'man', ['etiquette'], [...V, ...W, ...M], 'Usually difficulty 7. Rule from C20.'],
    ['Fit in', 'cha', ['etiquette']],
    ['Work the street', 'cha', ['streetwise']]
  ],
  Do: [
    ['Sneak', 'dex', ['stealth'], V, 'Usually difficulty 6, against their Perception + Alertness. Also for following someone.', MOVING],
    ['Sneak', 'dex', ['stealth'], [...W, ...C], 'The difficulty is their Perception + Alertness.', MOVING],
    ['Sneak', 'dex', ['stealth'], M, 'The difficulty is their Perception + Awareness.', MOVING],
    ['Sneak', 'dex', ['stealth'], WR, '', MOVING],
    ['Climb', 'dex', ['athletics'], [...W, ...C], 'From 2 for an easy tree to 10 for a sheer wall. Usually rolled more than once.', MOVING],
    ['Climb', 'dex', ['athletics'], [...V, ...M], 'Depends on the surface. Usually rolled more than once.', MOVING],
    ['Climb', 'dex', ['athletics'], WR, '', MOVING],
    ['Jump', 'str', ['athletics'], [...V, ...W], 'Usually difficulty 3. Without a run-up, roll Strength alone.', MOVING],
    ['Jump', 'str', ['athletics'], C, 'Usually difficulty 3.', MOVING],
    ['Jump', 'str', [], M, 'Usually difficulty 3.', MOVING],
    ['Chase or flee', 'dex', ['athletics'], [...V, ...M, ...C], 'Both sides roll. A head start counts as successes.', MOVING],
    ['Chase or flee', 'sta', ['athletics'], W, 'Usually difficulty 6. A head start counts as successes.', MOVING],
    ['Run for hours', 'sta', ['athletics'], W, 'Difficulty 4 for each extra hour in Lupus form.', MOVING],
    ['Swim', 'sta', ['athletics'], [...V, ...M], 'Depends on the water.', MOVING],
    ['Swim', 'sta', ['athletics'], [...W, ...C], 'Depends on the water. Rule from V20.', MOVING],
    ['Drive', 'dex', ['drive'], [...V, ...W, ...C], 'For a stunt or a chase. Wits + Drive works too.', MOVING],
    ['Drive', 'dex', ['drive'], [...M, ...WR], '', MOVING],
    ['Force a door', 'str', [], V, 'Difficulty 6 to 8, depending on the door. Strong ones take more than one roll.', MOVING],
    ['Smash something', 'str', ['athletics'], M, '', MOVING],
    ['Pick a lock', 'dex', ['larceny'], V, 'From 5 for a standard lock to 9 for the best.', MAKING],
    ['Pick a lock', 'dex', ['larceny'], [...W, ...C, ...WR], '', MAKING],
    ['Repair', 'dex', ['crafts'], V, 'From 4 for a tyre to 9 for a whole engine.', MAKING],
    ['Repair', 'int', ['crafts'], W, 'From 4 for something simple to 9 for a strange fault. Roll once to find the problem, then to fix it.', MAKING],
    ['Repair', 'dex', ['crafts'], C, 'From 4 for something simple to 9 for a strange fault. Technology works too.', MAKING],
    ['Repair', 'int', ['technology'], M, '', MAKING],
    ['Quick fix', 'wit', ['technology'], M, '', MAKING],
    ['Quick fix', 'wit', ['technology'], [...V, ...W, ...C], 'When there is no time for a proper repair. Rule from M20.', MAKING],
    ['Make something', 'dex', ['crafts'], M, '', MAKING],
    ['Create art', 'per', ['expression'], V, 'Harder for harder forms. More successes, better work.', MAKING],
    ['Create art', 'per', ['expression'], [...W, ...C], 'Harder for harder forms. More successes, better work. Rule from V20.', MAKING],
    ['Fake papers', 'int', ['streetwise'], [...V, ...M, ...C], 'Then Dexterity + Streetwise for the copy, with no more dice than you got successes here. Rule from W20.', MAKING],
    ['Fake papers', 'int', ['streetwise'], W, 'Then Dexterity + Streetwise for the copy, with no more dice than you got successes here.', MAKING],
    ['Treat a wound', 'int', ['medicine'], null, '', MAKING],
    ['Look it up', 'int', ['academics'], V, 'Occult or Science for those subjects. Harder for obscure facts.', MAKING],
    ['Look it up', 'int', ['investigation'], C, 'Streetwise, Etiquette or Subterfuge fit when you ask people instead.', MAKING],
    ['Look it up', 'int', ['research'], M, 'From 4 for common facts to 9 for secret ones.', MAKING],
    ['Look it up', 'int', ['academics'], W, 'From 2 for common facts to 10 for obscure ones. Investigation or Computer work too.', MAKING],
    ['Look it up', 'int', ['academics'], WR, '', MAKING],
    ['Use a computer', 'int', ['computer'], null, '', MAKING],
    ['Hack', 'wit', ['computer'], V, 'From 6 for a standard system to 9 for a hard one. Intelligence works too.', MAKING],
    ['Hack', 'wit', ['computer'], M, 'Depends on the system. Intelligence works too.', MAKING],
    ['Solve a riddle', 'int', ['enigmas'], W, 'A riddle contest starts at difficulty 6.', MAKING],
    ['Hack', 'int', ['computer'], W, 'First Perception + Computer to size it up, then this, then Wits + Computer to get out.', MAKING],
    ['Hack', 'wit', ['computer'], C, 'From 6 for a standard system to 9 for a hard one. Rule from V20.', MAKING],
    ['Solve a riddle', 'int', ['enigmas'], M, '', MAKING],
    ['Solve a riddle', 'int', ['enigmas'], C, 'A riddle contest starts at difficulty 6. Rule from W20.', MAKING],
    ['Read a dream', 'per', ['enigmas'], C, 'Usually difficulty 7.', MAKING],
    ['Read a dream or omen', 'per', ['enigmas'], W, 'From 3 for plain signs to 10 for a strange vision.', MAKING],
    ['Know the occult', 'int', ['occult'], null, '', MAKING]
  ]
};
export const COMMON_GROUPS = Object.keys(ROLLS);

/** The common rolls whose two traits are on this game's sheet. `has(id)` says whether a trait is there. */
export function commonRolls(splat, has) {
  const ability = (keys) => {
    for (const k of keys) for (const column of [0, 1, 2]) {
      const id = `${splat}_abi_${column}_${k}`;
      if (has(id)) return { id, column };
    }
    return null;
  };
  return COMMON_GROUPS.flatMap(group => ROLLS[group]
    .filter(([, , , only]) => !only || only.includes(splat))
    .map(([name, attr, keys, , advice, heading, damage, mod]) => {
      const a = keys.length ? ability(keys) : { id: '', column: null };
      return a && has(`${splat}_attr_${attr}`) ? { group, name, attr: `${splat}_attr_${attr}`, ability: a.id, column: a.column, advice: advice || '', heading: heading || '', damage: damage || '', mod: mod || 0 } : null;
    }).filter(Boolean));
}

/**
 * What the player should know before choosing a difficulty. The number itself is always theirs to choose.
 * `blocked` says why the roll cannot be made at all.
 */
export function commonNote(roll, dots, ability, form = '') {
  if (form) {
    const hands = ['homid', 'glabro', 'crinos'].includes(form);
    if (['Punch', 'Kick', 'Grab', 'Blind them'].includes(roll.name) && !hands) return { blocked: 'Not in this form' };
    if (roll.name === 'Pistol whip' && !['homid', 'glabro'].includes(form)) return { blocked: 'Not in this form' };
    if (roll.name === 'Claw') {
      if (form === 'homid') return { blocked: 'Not in Homid form' };
      return { hint: roll.advice || '', damage: ['crinos', 'hispo'].includes(form) ? 'Str+1 A' : 'Str+1 B' };
    }
    if (roll.name === 'Bite') {
      if (form === 'homid') return { blocked: 'Not in Homid form' };
      return form === 'glabro' ? { hint: 'Difficulty 8, if your Storyteller allows it.', damage: 'Str-1 L' } : { hint: 'Difficulty 5.' };
    }
  }
  if (dots === 0 && roll.column === 2) return { blocked: `Needs a dot in ${ability}` };
  const advice = roll.advice || '';
  if (dots === 0 && roll.column === 1) return { short: 'no dots', hint: [advice, `No dots in ${ability}: a Skill roll is 1 harder, so add 1 to the difficulty.`].filter(Boolean).join(' ') };
  return advice ? { hint: advice } : {};
}

/* ---------- the tabs in Play Mode ---------- */

let api = null;
// Mine the first time Play is ever opened, then whichever tab was used last
const TAB_KEY = 'wod_sheet_play_tab_v1';
let tab = 'Mine';
try { tab = localStorage.getItem(TAB_KEY) || 'Mine'; } catch (e) { /* this visit only */ }
const byId = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };

const heading = (text) => el('h3', { className: 'roll-heading', textContent: text });
const TABS = ['Fight', 'Notice', 'Talk', 'Do', 'Powers'];

const SHORT = 6; // cards a tab starts with
const wide = new Set(); // tabs whose player asked for all of them
/** The attacks and the game's own rolls first, then whatever has the most dice, in the order of the full list. */
function shortList(all) {
  const dice = (e) => (e.off ? -1 : parseInt(e.lines.join(' ').match(/(\d+) (?:die|dice)/)?.[1], 10) || 0), first = all.filter(e => e.own), rest = all.filter(e => !e.own).sort((a, b) => dice(b) - dice(a));
  const keep = new Set([...first.slice(0, Math.max(SHORT - 2, first.some(e => e.weapon) ? first.length : 0)), ...rest].slice(0, Math.max(SHORT, first.filter(e => e.weapon).length)));
  return all.filter(e => keep.has(e));
}

/** One card. What can be done with it (keep it, change it) waits in the roller it opens. */
function card(entry) {
  const go = el('button', { type: 'button', className: 'saved-roll-go', disabled: Boolean(entry.off), onclick: () => { entry.run(); api.cardActs(entry); } }, el('strong', { textContent: entry.name }), ...entry.lines.filter(Boolean).map(t => el('span', { textContent: t })));
  const box = el('div', { className: `saved-roll${entry.warn ? ' needs-choice' : ''}` }, go);
  return box;
}

/** Everything one tab holds: [{ key, name, lines, heading, note, run }], in order. */
function entriesOf(which) {
  const make = (o) => ({ key: `${which}|${o.name}`, lines: [], heading: '', ...o });
  if (which === 'Powers') return api.powers().flatMap(g => g.list.map(p => make({ ...p, heading: g.heading })));
  const attacks = which === 'Fight' ? api.weapons() : [];
  const note = attacks.length ? api.weaponsNote(attacks) : '';
  const weapons = attacks.map((w, i) => {
    const rolls = { magick: 'Arete', power: 'Pick the traits its book names', none: 'No attack roll', unknown: 'Choose what to roll' }[w.kind] || w.traits;
    return make({ own: true, weapon: true, name: w.name, heading: 'From your Combat table', note: i ? '' : note, off: w.idle, warn: w.kind === 'unknown', change: w.kind !== 'unknown' ? w.change : null, run: w.run,
      lines: [w.chosen || w.kind === 'unknown' ? rolls : `Suggested: ${rolls}`, [w.kind === 'weapon' ? `${w.dice} ${w.dice === 1 ? 'die' : 'dice'}` : '', w.damage ? (/^(str|\d)/i.test(w.damage) ? `damage ${w.damage}` : w.damage) : ''].filter(Boolean).join(', ')] });
  });
  const own = which === 'Do' ? api.own() : { list: [] };
  const mine = own.list.map(o => make({ own: true, name: o.name, lines: [o.text], run: o.run, heading: own.heading }));
  let moved = false;
  const everyday = commonRolls(api.splat(), id => Boolean(api.find({ id }))).filter(r => r.group === which).map(r => {
    const a = api.find({ id: r.attr }), b = r.ability ? api.find({ id: r.ability }) : null;
    const about = commonNote(r, b ? b.val : null, b?.name, api.form());
    const extra = api.bonus([r.attr, r.ability]);
    const pool = a.val + (b?.val || 0) + r.mod + (extra?.val || 0);
    const damage = about.damage || r.damage;
    const first = r.heading === MOVING && !moved;
    if (first) moved = true;
    // sets the roll up, with the book's advice; the player picks the difficulty and presses Roll
    const run = () => api.setUp({ name: r.name, traits: [a, ...(b ? [b] : [])].map((t, i) => ({ id: i ? r.ability : r.attr, name: t.name })), mod: r.mod, difficulty: null, specialty: false, wounds: true }, { slow: ['Talk', 'Do'].includes(which) && !['Drive', 'Sneak'].includes(r.name), title: r.name, hint: about.hint || '', ...(damage ? { after: api.hit(r.name, damage) } : {}) });
    return make({ name: r.name, heading: r.heading, note: first ? api.body() : '', off: Boolean(about.blocked), run,
      lines: [[a.name, b?.name, extra?.name].filter(Boolean).join(' + '), about.blocked || `${pool} ${pool === 1 ? 'die' : 'dice'}${about.short ? `, ${about.short}` : ''}${damage ? `, damage ${damage}` : ''}`] });
  });
  return [...weapons, ...mine, ...everyday];
}

export function drawCommonRolls() {
  if (!api) return;
  const pins = api.pins();
  const powers = api.powers().length > 0;
  const shown = (tab === 'Powers' && !powers) || ![...TABS, 'Mine'].includes(tab) ? 'Mine' : tab;
  const query = byId('findRoll').value.trim();
  byId('findRollClear').hidden = !query;
  byId('rollTabs').querySelector('[data-roll-tab="Powers"]').hidden = !powers;
  byId('rollTabs').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(!query && b.dataset.rollTab === shown)));
  const host = byId('commonRolls');
  const mine = !query && shown === 'Mine';
  byId('myRolls').hidden = !mine;
  host.hidden = false;
  if (query) {
    const found = findRolls(query, TABS.flatMap(entriesOf));
    host.replaceChildren(...(found.length ? found.map(card) : [el('p', { className: 'combat-note', textContent: 'No ready roll for that. Tap two traits on the sheet to roll them together.' })]));
    return;
  }
  if (mine) {
    const all = TABS.flatMap(entriesOf);
    const kept = pins.map(k => all.find(e => e.key === k)).filter(Boolean);
    // nothing kept yet: the best roll of each kind, so the first screen of Play is never empty
    const best = kept.length || api.mine() ? [] : ['Powers', 'Fight', 'Notice', 'Talk', 'Do'].map(t => entriesOf(t).filter(e => !e.off && !e.warn).map(e => [e, parseInt(e.lines.join(' ').match(/(\d+) (?:die|dice)/)?.[1], 10) || 0]).sort((a, b) => b[1] - a[1])[0]?.[0]).filter(Boolean);
    host.hidden = !kept.length && !best.length;
    host.replaceChildren(...(best.length ? [heading('What you are best at')] : []), ...[...kept, ...best].map(card));
    return;
  }
  let under = '';
  const every = entriesOf(shown), few = shown !== 'Powers' && every.length > SHORT + 2 && !wide.has(shown), list = few ? shortList(every) : every;
  const more = few || wide.has(shown) ? [el('button', { type: 'button', className: 'btn show-all', textContent: few ? `Show all ${every.length}` : 'Show fewer', onclick: () => { if (few) wide.add(shown); else wide.delete(shown); drawCommonRolls(); byId('commonRolls').querySelector('.show-all')?.focus({ preventScroll: true }); } })] : [];
  host.replaceChildren(...list.flatMap(e => {
    const head = e.heading && e.heading !== under ? [heading(e.heading)] : [];
    under = e.heading || under;
    return [...head, ...(e.note ? [el('p', { className: 'combat-note', textContent: e.note })] : []), card(e)];
  }), ...more);
}
/** [[tab, entries]] for the window that picks what goes under Mine. */
export const allEntries = () => TABS.map(t => [t, entriesOf(t)]);

export function initCommonRolls(options) {
  api = options;
  byId('rollTabs').addEventListener('click', (e) => {
    const b = e.target.closest('[data-roll-tab]');
    if (!b) return;
    tab = b.dataset.rollTab;
    try { localStorage.setItem(TAB_KEY, tab); } catch (e) { /* this visit only */ }
    byId('findRoll').value = '';
    drawCommonRolls();
  });
  const find = byId('findRoll');
  const clear = () => { find.value = ''; drawCommonRolls(); find.focus(); };
  find.addEventListener('input', drawCommonRolls);
  find.addEventListener('keydown', (e) => { if (e.key === 'Escape' && find.value) { e.stopPropagation(); clear(); } });
  byId('findRollClear').addEventListener('click', clear);
  document.addEventListener('wod:splatchange', () => { byId('findRoll').value = ''; drawCommonRolls(); });
  drawCommonRolls();
}
