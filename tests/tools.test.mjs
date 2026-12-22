import test from 'node:test';
import assert from 'node:assert/strict';
import { mergeStates, shareSignature, parseXpLog, xpTotals, startingPools, castingRoll } from '../assets/js/tools.js';

const st = (inputs, dots = {}) => ({ splat: 'mage', inputs, dots, health: {} });

test('two tabs editing one character keep both edits', () => {
  const base = st({ name: '', player: '' });
  const merged = mergeStates(base, st({ name: '', player: 'Bob' }), st({ name: 'Alice', player: '' }));
  assert.deepEqual(merged.inputs, { name: 'Alice', player: 'Bob' });
  assert.equal(mergeStates(base, st({ name: 'Mine', player: '' }), st({ name: 'Theirs', player: '' })).inputs.name, 'Mine');
});

test('share signature changes with the sheet, not with blank fields', () => {
  assert.equal(shareSignature(st({ a: 'x' })), shareSignature(st({ a: 'x', b: '' })));
  assert.notEqual(shareSignature(st({ a: 'x' })), shareSignature(st({ a: 'y' })));
});

test('XP log totals and ignores junk', () => {
  const list = parseXpLog('[["+",5,"s1"],["-",3,"Brawl"],["?",1],["+",-2]]');
  assert.deepEqual(xpTotals(list), { earned: 5, spent: 3, left: 2 });
  assert.deepEqual(parseXpLog('not json'), []);
});

test('starting pools follow the choices on the sheet', () => {
  const w = startingPools({ splat: 'werewolf', dots: {}, inputs: { werewolf_char_breed: 'lupus', werewolf_char_auspice: 'Ahroun (Full Moon)', werewolf_char_tribe: 'Get of Fenris' } });
  assert.deepEqual([w.options[0].dots.werewolf_rage_dots, w.options[0].dots.werewolf_gnosis_dots, w.options[0].dots.werewolf_wp_dots], [5, 5, 3]);
  const c = startingPools({ splat: 'changeling', dots: {}, inputs: { changeling_char_seeming: 'Wilder' } });
  assert.equal(c.options.length, 2);
  assert.equal(startingPools({ splat: 'wraith', inputs: {}, dots: {} }), null);
});

test('casting difficulty is Sphere +3/+4/+5, modifier capped at 3, kept within 3 to 10', () => {
  assert.equal(castingRoll({ sphere: 2, kind: 'coincidental', arete: 3 }).difficulty, 5);
  assert.equal(castingRoll({ sphere: 3, kind: 'witnessed', modifier: 9 }).difficulty, 10);
  assert.equal(castingRoll({ sphere: 1, kind: 'coincidental', modifier: -3 }).difficulty, 3);
  assert.match(castingRoll({ sphere: 2, kind: 'witnessed' }).note, /6 Paradox/);
});
