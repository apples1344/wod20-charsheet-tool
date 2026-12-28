// What the scene does to a roll: cover, aiming, bad ground and so on. Each game uses its own book.
// Where a book says nothing, a rule is lent from another one and `from` names it. Pure data and arithmetic, no DOM.

const cover = (from) => [
  { key: 'flat', label: 'Lying flat', diff: 1, one: 'cover', from },
  { key: 'wall', label: 'Behind a wall', diff: 2, one: 'cover', from },
  { key: 'head', label: 'Only the head shows', diff: 3, one: 'cover', from }
];
const spot = (from) => [
  { key: 'limb', label: 'Aiming at an arm or leg', diff: 1, one: 'spot', from },
  { key: 'small', label: 'Aiming at the head or a hand', diff: 2, one: 'spot' },
  { key: 'exact', label: 'Aiming at an eye or the heart', diff: 3, one: 'spot', from }
];
const FROM_BEHIND_COVER = [
  { key: 'mywall', label: 'Shooting from behind a wall', diff: 1, one: 'mine' },
  { key: 'myhead', label: 'Shooting with only your head out', diff: 2, one: 'mine' }
];
const more = (from) => ({ key: 'more', label: 'Extra opponents', diff: 1, max: 4, from });
const aim = { key: 'aim', label: 'Turns spent aiming', dice: 1, max: 5 };
const dark = (from) => ({ key: 'dark', label: 'Blind or in the dark', diff: 2, from });
const rough = (from) => ({ key: 'rough', label: 'Bad ground or weather', diff: 1, max: 3, from });
const offhand = (from) => ({ key: 'off', label: 'Off hand', diff: 1, from });
const moving = (from) => [
  { key: 'run', label: 'Target is moving', diff: 1, from },
  { key: 'move', label: 'You are moving', diff: 1, from }
];

const V = {
  Them: [...cover(), ...spot(), { key: 'side', label: 'From the side', dice: 1, one: 'where' }, { key: 'back', label: 'From behind', dice: 2, one: 'where' }, { key: 'held', label: 'Held but struggling', dice: 2 }],
  You: [aim, more(), dark(), offhand(), ...FROM_BEHIND_COVER, rough('M20')]
};
const SIDES = (from) => [{ key: 'side', label: 'From the side', diff: -1, one: 'where', from }, { key: 'back', label: 'From behind', diff: -2, one: 'where', from }];
const HELD = [{ key: 'held', label: 'Held or stunned', diff: -2 }];
const SITUATIONS = {
  mortal: V, vampire: V,
  werewolf: { Them: [...cover(), moving()[0], ...spot('V20'), ...SIDES(), ...HELD], You: [aim, moving()[1], ...FROM_BEHIND_COVER, more('V20'), dark(), offhand('V20'), rough('M20')] },
  mage: { Them: [...cover(), moving()[0], ...spot(), ...SIDES(), ...HELD], You: [aim, moving()[1], ...FROM_BEHIND_COVER, more(), dark(), offhand(), rough()] },
  changeling: { Them: [...cover(), ...spot(), ...SIDES('M20'), ...HELD], You: [aim, moving()[1], ...FROM_BEHIND_COVER, more(), dark(), offhand(), rough()] }
};
export const situationsFor = (splat) => SITUATIONS[splat] || null;

/** `on` is { key: count }. Gives what it adds to the difficulty and the dice, and the words for the roll history. */
export function situationTotal(splat, on) {
  const all = Object.values(SITUATIONS[splat] || {}).flat().filter(s => on[s.key] > 0);
  const n = (s) => Math.min(s.max || 1, on[s.key]);
  return {
    diff: all.reduce((t, s) => t + (s.diff || 0) * n(s), 0),
    dice: all.reduce((t, s) => t + (s.dice || 0) * n(s), 0),
    names: all.map(s => (n(s) > 1 ? `${s.label} ×${n(s)}` : s.label))
  };
}

/** One press on a choice: off, on, or one more. Choices in the same group replace each other. */
export function pressSituation(splat, on, key) {
  const all = Object.values(SITUATIONS[splat] || {}).flat();
  const s = all.find(x => x.key === key);
  if (!s) return on;
  const next = { ...on };
  const count = (on[key] || 0) + 1;
  if (count > (s.max || 1)) delete next[key]; else next[key] = count;
  if (s.one) all.filter(x => x.one === s.one && x.key !== key).forEach(x => delete next[x.key]);
  return next;
}

/** Difficulty never leaves 2 to 10. */
export const withSituation = (difficulty, diff) => Math.min(10, Math.max(2, difficulty + diff));

/* ---------- moving and lifting (V20 p.258-261, W20 p.269-271, M20 p.401-405, C20 p.252) ---------- */

/** Metres or yards a turn. `hurt`: 0 fine or Bruised, 1 Hurt, 2 Injured, 3 Wounded, 4 Mauled, 5 Crippled, 6 Incapacitated. */
export function speeds(dex, { form = '', hurt = 0 } = {}) {
  if (hurt >= 6) return 'You cannot move.';
  if (hurt === 5) return 'You can only crawl, about 1 a turn.';
  if (hurt === 4) return 'You can only hobble, about 3 a turn.';
  const by = { hispo: 1.5, lupus: 2 }[form] || 1;
  const go = (n) => Math.floor(n * by);
  const run = go(20 + 3 * dex);
  return `Metres a turn: walk ${go(7)}, jog ${go(12 + dex)}${hurt === 3 ? '. Too hurt to run.' : `, run ${hurt === 2 ? `${Math.floor(run / 2)} while injured` : run}.`}`;
}
const LIFT_KG = [0, 20, 45, 115, 180, 295, 360, 410, 455, 545, 680, 910, 1360, 1815, 2265, 2720];
export const lifts = (strength) => LIFT_KG[Math.min(15, Math.max(0, strength))];

/** A fall in metres: the dice it rolls and their kind. */
export function fallDamage(metres) {
  const dice = Math.min(10, Math.floor((Number(metres) || 0) / 3));
  return { dice: Math.max(0, dice), type: Number(metres) >= 30 ? 'lethal' : 'bashing' };
}

/* ---------- Mage: what successes buy (M20 p.504) and what changes a casting (M20 p.503) ---------- */

export function castingReach(successes) {
  if (successes < 1) return '';
  const damage = [0, 0, 2, 6, 8, 10][successes] ?? successes * 2;
  const lasts = ['', 'one turn', 'one scene', 'one day', 'one story', 'six months'][successes] || 'as long as your Storyteller allows';
  return `${successes} ${successes === 1 ? 'success' : 'successes'}: ${damage ? `up to ${damage} levels of damage or healing` : 'no damage'}, or an effect lasting ${lasts}.`;
}
export const CASTING_CHANGES = [
  ['Your own special tool', -1], ['Something of the target’s', -1], ['Fitting Resonance', -1], ['An extra turn', -1], ['Studied it first', -1], ['Near a Node', -1],
  ['Fast-casting', 1], ['Far or hidden target', 1], ['Clashing Resonance', 1], ['Distracted', 1], ['Without your usual tools', 3]
];

/* ---------- Werewolf: Rank steadies the Beast (W20 p.144) ---------- */

const RANKS = ['cliath', 'fostern', 'adren', 'athro', 'elder', 'legend'];
export function rankNumber(text) {
  const t = String(text || '').toLowerCase();
  const d = t.match(/\d/);
  return d ? Number(d[0]) : RANKS.findIndex(r => t.includes(r)) + 1;
}
export const rankCalm = (rank) => ({ harder: rank >= 4 ? 2 : (rank === 3 ? 1 : 0), needs: rank >= 6 ? 6 : (rank === 5 ? 5 : 4) });
