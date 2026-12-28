import test from 'node:test';
import assert from 'node:assert/strict';
import { cantripRoll, formSteps, sidewaysResult, extraBruised, healthIds, markDamage, nextHealing } from '../assets/js/tools.js';
import { fromSheet, cleanFight, hurt, woundOf } from '../assets/js/fight.js';
import { WEREWOLF_FORMS } from '../assets/js/rules.js';
import { SAMPLE_CHARACTERS as S } from '../assets/js/sampleCharacters.js';

test('cantrip: Art + lowest primary Realm; the book example (C20 p.232)', () => {
  const r = cantripRoll({ art: 3, realms: { fae: 4, actor: 1 }, missing: 1, wyrd: true });
  assert.deepEqual([r.pool, r.realm, r.difficulty, r.glamour, r.ready], [4, 'actor', 8, 2, true]);
});
test('cantrip: Scene and Time add difficulty, never dice; bunks and affinity lower it', () => {
  assert.equal(cantripRoll({ art: 2, realms: { scene: 1, time: 1 } }).ready, false);
  const r = cantripRoll({ art: 2, realms: { prop: 3, scene: 1 }, bunk: 3, affinity: true });
  assert.deepEqual([r.pool, r.difficulty, r.glamour], [5, 5, 0]);
  assert.equal(cantripRoll({ art: 2, realms: { prop: 3, scene: 1, time: 1 }, modifier: 5 }).difficulty, 10);
});
test('changing form: difficulty is the form you leave, one success per form passed (W20 p.285)', () => {
  assert.deepEqual(Object.values(WEREWOLF_FORMS).map(f => f.shift), [6, 7, 6, 7, 6]);
  assert.deepEqual(formSteps('homid').map(s => s.need), [1, 2, 3, 4]);
  assert.equal(formSteps('crinos').find(s => s.form === 'lupus').need, 2);
  assert.match(sidewaysResult({ netSuccesses: 2 }), /30 seconds/);
  assert.match(sidewaysResult({ netSuccesses: 0, isBotch: true }), /Caught/);
});
test('extra Bruised levels: Huge Size, chosen, capped at two, never hiding a mark', () => {
  const st = (inputs = {}, health = {}) => ({ splat: 'mage', inputs, health, dots: {} });
  assert.equal(extraBruised(st()), 0);
  assert.equal(extraBruised(st({ mage_merit_3_name: 'Huge Size' })), 1);
  assert.equal(extraBruised(st({ mage_merit_0_name: 'Huge size (4pt)', mage_hlth_extra: '2' })), 2);
  assert.equal(extraBruised(st({}, { mage_hlth_8: 'lethal' })), 2);
  assert.deepEqual(healthIds(st({ mage_hlth_extra: '1' })), ['mage_hlth_0', 'mage_hlth_7', 'mage_hlth_1', 'mage_hlth_2', 'mage_hlth_3', 'mage_hlth_4', 'mage_hlth_5', 'mage_hlth_6']);
});
test('nine levels: healing names and the Storyteller screen shift with them', () => {
  const nine = Array(9).fill('empty');
  const { boxes } = markDamage('mortal', nine, 'lethal', 3);
  assert.deepEqual([nextHealing('mortal', boxes).level, nextHealing('mortal', boxes).time], ['Bruised', '1 day']);
  assert.equal(nextHealing('mortal', markDamage('mortal', nine, 'lethal', 4).boxes).level, 'Hurt');
  const p = fromSheet({ splat: 'mage', inputs: { mage_hlth_extra: '2' }, dots: {}, health: {} });
  assert.equal(p.health.length, 9);
  assert.equal(woundOf(hurt(p, 'lethal', 3)).penalty, 0);
  assert.equal(woundOf(hurt(p, 'lethal', 4)).penalty, -1);
  assert.equal(woundOf(hurt(p, 'lethal', 9)).incapacitated, true);
  assert.equal(cleanFight({ list: [p] }).list[0].health.length, 9);
});
test('Kallum and Bjorn have their eighth level', () => {
  assert.equal(extraBruised({ splat: 'werewolf', ...S.werewolf_ahroun }), 1);
  assert.equal(extraBruised({ splat: 'changeling', ...S.changeling_troll }), 1);
});
