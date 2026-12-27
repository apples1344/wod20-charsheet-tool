import test from 'node:test';
import assert from 'node:assert/strict';
import { guessAbility, parseDamage, damagePool, rageDifficulty, rageAtMoonrise, castingParadox, backlash, nightmare } from '../assets/js/combat.js';
import { purchases } from '../assets/js/buy.js';
import { cleanCards } from '../assets/js/power-cards.js';
import { withVersion, isNewSession, GAP_MS, KEEP } from '../assets/js/history.js';
import { fromSheet, cleanFight, byInitiative, advance, hurt, heal, woundOf, quickCharacter, KINDS } from '../assets/js/fight.js';
import { nextStep, computeCreation } from '../assets/js/creation.js';
import { resolveRoll } from '../assets/js/dice.js';
import { sanitizeImport } from '../assets/js/import-guard.js';
import { SAMPLE_CHARACTERS } from '../assets/js/sampleCharacters.js';

const abilities = ['Athletics', 'Brawl', 'Firearms', 'Melee', 'Martial Arts'].map(name => ({ id: name, name }));
const guess = (name, range = '') => guessAbility({ name, range }, abilities).name;

test('weapons find their Ability, and a named one wins', () => {
  assert.equal(guess('Crinos Claws'), 'Brawl');
  assert.equal(guess('Heavy Pistol', '35'), 'Firearms');
  assert.equal(guess('Something odd', '20'), 'Firearms');
  assert.equal(guess('Letter Knife', 'Melee'), 'Melee');
  assert.equal(guess('Claws (Martial Arts)'), 'Martial Arts');
});

test('damage text is read the way the sheets write it', () => {
  assert.deepEqual(parseDamage('Str+1 Agg'), { strength: true, dice: 1, type: 'aggravated' });
  assert.deepEqual(parseDamage('Str+2B'), { strength: true, dice: 2, type: 'bashing' });
  assert.deepEqual(parseDamage('5 (Stun)'), { strength: false, dice: 5, type: 'bashing' });
  assert.deepEqual(parseDamage('8 L'), { strength: false, dice: 8, type: 'lethal' });
  assert.equal(parseDamage('—'), null);
  assert.equal(parseDamage(''), null);
});

test('every weapon on the samples can be read', () => {
  for (const [key, s] of Object.entries(SAMPLE_CHARACTERS)) {
    for (const [id, v] of Object.entries(s.inputs)) {
      if (/_combat_\d+_2$/.test(id) && /\d|str/i.test(v)) assert.ok(parseDamage(v), `${key}: ${v}`);
    }
  }
});

test('extra attack successes add damage dice, never under one', () => {
  assert.equal(damagePool({ strength: true, dice: 1 }, { strength: 3, successes: 4 }), 7);
  assert.equal(damagePool({ strength: true, dice: 1 }, { strength: 3, potence: 2, successes: 1 }), 6);
  assert.equal(damagePool({ strength: true, dice: -2 }, { strength: 1, successes: 1 }), 1);
});

test('damage rolls can fail but never botch', () => {
  const ones = { pool: 3, difficulty: 6, rng: () => 1 };
  assert.equal(resolveRoll(ones).isBotch, true);
  assert.equal(resolveRoll({ ...ones, noBotch: true }).isBotch, false);
});

test('Rage: moon table, own moon and Crinos do not add up', () => {
  assert.equal(rageDifficulty('new', 'Ahroun', 'homid'), 8);
  assert.equal(rageDifficulty('full', 'Ahroun', 'crinos'), 3);
  assert.equal(rageDifficulty('half', 'Ahroun', 'crinos'), 5);
  assert.equal(rageAtMoonrise('full', 'Ahroun', 0, 5), 5);
  assert.equal(rageAtMoonrise('new', 'Ahroun', 1, 5), 2);
  assert.equal(rageAtMoonrise('gibbous', 'Ahroun', 4, 5), 5);
});

test('Paradox from casting and from a backlash', () => {
  const win = { isBotch: false, netSuccesses: 2 };
  const botch = { isBotch: true, netSuccesses: -1 };
  assert.equal(castingParadox({ kind: 'coincidental', sphere: 3 }, win), 0);
  assert.equal(castingParadox({ kind: 'witnessed', sphere: 3 }, win), 1);
  assert.deepEqual(['coincidental', 'vulgar', 'witnessed'].map(kind => castingParadox({ kind, sphere: 4 }, botch)), [4, 5, 10]);
  assert.equal(backlash(win, 5).discharge, 2);
  assert.equal(backlash(botch, 5).discharge, 5);
  assert.equal(backlash({ isBotch: false, netSuccesses: 0 }, 5).discharge, 0);
});

test('Nightmare counts tens on its own dice only', () => {
  const r = { isBotch: false, dice: [10, 4, 10, 10].map(val => ({ val })) };
  assert.equal(nightmare(r, 2).gain, 1);
  assert.equal(nightmare(r, 0).gain, 0);
  assert.equal(nightmare(r, 9).gain, 1);
});

test('the shop uses the same prices as the Guide', () => {
  const state = { splat: 'vampire', dots: {}, inputs: { vampire_char_gen: '8th' } };
  const list = purchases(state, [
    { id: 'vampire_attr_str', name: 'Strength', val: 2 }, { id: 'vampire_attr_dex', name: 'Dexterity', val: 5 },
    { id: 'vampire_abi_0_brawl', name: 'Brawl', val: 0 }, { id: 'vampire_adv_0_0_dots', name: 'Auspex', val: 2 },
    { id: 'vampire_wp_dots', name: 'Willpower', val: 6 }, { id: 'vampire_adv_1_0_dots', name: 'Allies', val: 1 }
  ]);
  const xp = Object.fromEntries(list.map(p => [p.name, p.prices.map(x => x.xp)]));
  assert.deepEqual(xp, { Strength: [8], Brawl: [3], Auspex: [10, 14], Willpower: [6] });
});

test('no Sphere above Arete, and M20 Sorcerer prices the new rating', () => {
  const mage = purchases({ splat: 'mage', dots: { mage_arete_dots: 2 }, inputs: {} }, [{ id: 'mage_adv_0_forces', name: 'Forces', val: 2 }, { id: 'mage_adv_0_mind', name: 'Mind', val: 1 }]);
  assert.deepEqual(mage.map(p => p.name), ['Mind']);
  const psychic = purchases({ splat: 'mortal', dots: {}, inputs: { mortal_char_type: 'Psychic' } }, [{ id: 'mortal_attr_wit', name: 'Wits', val: 2 }]);
  assert.equal(psychic[0].prices[0].xp, 12);
});

test('power cards from a file are cleaned', () => {
  const [c] = cleanCards([{ power: 'Auspex', name: 'x'.repeat(99), pool: '"><img', cost: -4, difficulty: 50, notes: 5, traits: [{ id: 'mage_x' }] }], 'vampire');
  assert.deepEqual([c.power, c.name.length, c.pool, c.cost, c.difficulty, c.notes, c.traits.length], ['auspex', 60, '', 0, 10, '', 0]);
  assert.deepEqual(cleanCards([{ name: 'no power' }, null, 3], 'vampire'), []);
  const st = { splat: 'vampire', inputs: {}, dots: {}, health: {} };
  assert.equal(sanitizeImport({ ...st, powerCards: [{ power: 'Auspex', name: 'A' }] }).cards.length, 1);
});

test('one earlier version per session, capped, without portraits', () => {
  let all = {};
  for (let i = 0; i < KEEP + 5; i++) all = withVersion(all, 'a', { inputs: { vampire_portrait_url: 'd'.repeat(9000), n: String(i) } }, i);
  assert.equal(all.a.length, KEEP);
  assert.equal(all.a[0].state.inputs.n, String(KEEP + 4));
  assert.equal('vampire_portrait_url' in all.a[0].state.inputs, false);
  assert.equal(isNewSession([], 1000, 1000 + GAP_MS), true);
  assert.equal(isNewSession([], 1000, 2000), false);
  assert.equal(isNewSession([{ at: 1000 }], 1000, 1000 + GAP_MS), false);
});

test('Storyteller screen: order, turns, wounds and hostile data', () => {
  const p = (name, init, dex = 2) => ({ ...quickCharacter(KINDS[0], name), init, dex });
  const list = [p('a', 5), p('b', 9), p('c', 9, 4), p('d', null)].sort(byInitiative);
  assert.deepEqual(list.map(x => x.name), ['c', 'b', 'a', 'd']);
  let f = { round: 0, turn: -1, list };
  f = advance(f);
  assert.deepEqual([f.round, f.turn], [1, 0]);
  f = advance(advance(advance(f)));
  assert.deepEqual([f.round, f.turn], [2, 0]);
  const hit = hurt(p('x', 1), 'lethal', 4);
  assert.equal(woundOf(hit).penalty, -2);
  assert.equal(woundOf(heal(hit)).penalty, -1);
  assert.equal(cleanFight({ list: [{ name: 'q', splat: 'zzz', dex: 1e9, health: ['boom'] }, 7], turn: 99 }).list[0].dex, 20);
  assert.equal(fromSheet(SAMPLE_CHARACTERS.vampire_toreador).name, 'Celeste Marchetti');
});

test('one next step at a time, and none on finished samples', () => {
  const blank = { splat: 'vampire', inputs: {}, dots: {}, health: {} };
  assert.equal(nextStep(computeCreation(blank)).target, 'Attributes');
  for (const k of ['vampire_brujah', 'mage_archmage']) assert.equal(nextStep(computeCreation(SAMPLE_CHARACTERS[k])), null, k);
});
