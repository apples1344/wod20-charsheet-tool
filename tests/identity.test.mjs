import test from 'node:test';
import assert from 'node:assert/strict';
import { IDENTITY, missingIdentity, startingDots, follow, payGeneration, emptyPools } from '../assets/js/identity.js';
import { freebieOffers } from '../assets/js/buy.js';
import { computeCreation, nextStep } from '../assets/js/creation.js';
import { SAMPLE_CHARACTERS } from '../assets/js/sampleCharacters.js';

const garou = (inputs, dots = {}) => ({ splat: 'werewolf', health: {}, inputs: Object.fromEntries(Object.entries(inputs).map(([k, v]) => [`werewolf_char_${k}`, v])), dots: { werewolf_rage_dots: 0, werewolf_rage_sq: 0, werewolf_gnosis_dots: 0, werewolf_gnosis_sq: 0, werewolf_wp_dots: 0, werewolf_wp_sq: 0, ...dots } });
const merge = (s, d) => ({ ...s, dots: { ...s.dots, ...d } });

test('every offered breed, auspice, tribe and seeming gives starting pools', () => {
  const [b, a, t] = IDENTITY.werewolf.map(f => f.options.map(o => o[0]));
  for (const x of t) { const d = startingDots(garou({ breed: b[0], auspice: a[0], tribe: x })); assert.ok(d.werewolf_wp_dots >= 3, x); }
  for (const x of a) assert.ok(startingDots(garou({ auspice: x })).werewolf_rage_dots >= 1, x);
  for (const x of b) assert.ok(startingDots(garou({ breed: x })).werewolf_gnosis_dots >= 1, x);
  for (const [x] of IDENTITY.changeling[0].options) assert.ok(startingDots({ splat: 'changeling', dots: {}, inputs: { changeling_char_seeming: x } }).changeling_glamour_dots >= 4, x);
});
test('pools follow a choice, and what was bought on top stays', () => {
  const blank = garou({}), ahroun = garou({ breed: 'Homid', auspice: 'Ahroun', tribe: 'Fianna' });
  const made = merge(ahroun, follow(blank, ahroun));
  assert.deepEqual([made.dots.werewolf_rage_dots, made.dots.werewolf_rage_sq, made.dots.werewolf_gnosis_dots, made.dots.werewolf_wp_sq], [5, 5, 1, 3]);
  const more = merge(made, { werewolf_wp_dots: 6 });
  assert.equal(merge(more, follow(made, more)).dots.werewolf_wp_sq, 6); // the boxes to spend follow the rating
  const full = merge(more, follow(made, more));
  const lupus = { ...full, inputs: { ...full.inputs, werewolf_char_breed: 'Lupus', werewolf_char_tribe: 'Uktena' } };
  const end = merge(lupus, follow(full, lupus));
  assert.deepEqual([end.dots.werewolf_gnosis_dots, end.dots.werewolf_wp_dots], [5, 6]);
  const spent = merge(end, { werewolf_wp_sq: 2 });
  assert.deepEqual(follow(end, spent), {}); // spending a point changes nothing else
});
test('nothing is rolled or guessed for a vampire', () => {
  const v = { splat: 'vampire', health: {}, inputs: { vampire_char_clan: 'Brujah', vampire_char_gen: '11th Generation', vampire_adv_1_0_name: '' }, dots: { vampire_adv_1_0_dots: 0, vampire_blood_sq1: 0 } };
  assert.ok(!Object.keys(startingDots(v)).some(k => /blood/.test(k)));
  payGeneration(v);
  assert.deepEqual([v.inputs.vampire_adv_1_0_name, v.dots.vampire_adv_1_0_dots], ['Generation', 2]);
  assert.ok(emptyPools(v, true).includes('Blood'));
  assert.ok(!emptyPools(v, false).includes('Blood')); // empty in play is just an empty pool
});
test('no finished sample is stopped before play', () => {
  for (const [k, s] of Object.entries(SAMPLE_CHARACTERS)) assert.deepEqual(emptyPools(s), [], k);
});
test('Freebie prices are the ones the counter charges, and never overspend', () => {
  const s = structuredClone(SAMPLE_CHARACTERS.vampire_brujah);
  s.dots.vampire_wp_dots = 3;
  const traits = Object.keys(s.dots).filter(k => !/_sq\d?$/.test(k)).map(id => ({ id, name: s.inputs[id.replace(/_dots$/, '_name')] ?? id })).filter(t => t.name);
  const { left, offers } = freebieOffers(s, traits), used = computeCreation(s).freebies.used;
  assert.ok(offers.length > 5);
  for (const o of offers) {
    assert.ok(o.cost <= left && o.to <= (/_dots$/.test(o.id) && /wp|path/.test(o.id) ? 10 : 5));
    const after = merge(s, { [o.id]: o.to });
    assert.equal(computeCreation(merge(after, follow(s, after))).freebies.used - used, o.cost, o.name);
  }
});
test('steps: who, dots, powers, Blood, Freebies', () => {
  assert.deepEqual(missingIdentity({ splat: 'wraith', inputs: {} }), []);
  const s = structuredClone(SAMPLE_CHARACTERS.vampire_brujah);
  for (let i = 1; i < 5; i++) s.dots[`vampire_blood_sq${i}`] = 0;
  assert.equal(nextStep(computeCreation(s)).target, 'blood');
  s.inputs.vampire_char_clan = '';
  assert.equal(nextStep(computeCreation(s)).target, 'identity');
});
