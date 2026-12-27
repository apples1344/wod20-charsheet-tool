import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanRolls, resolveRollSpec, MAX_SAVED_ROLLS } from '../assets/js/saved-rolls.js';
import { sanitizeImport } from '../assets/js/import-guard.js';
import { WEREWOLF_FORMS } from '../assets/js/rules.js';

const roll = { name: 'Shoot', traits: [{ id: 'vampire_attr_dex', name: 'Dexterity' }, { id: 'vampire_abi_1_firearms', name: 'Firearms' }], mod: 2, difficulty: 7, specialty: true, wounds: true };

test('a saved roll follows the current dots', () => {
  const at = (dex) => (t) => ({ val: t.id.endsWith('dex') ? dex : 1 });
  assert.equal(resolveRollSpec(roll, at(3)).pool, 6);
  assert.equal(resolveRollSpec(roll, at(5)).pool, 8);
});

test('a trait that left the sheet is reported, not guessed', () => {
  assert.deepEqual(resolveRollSpec(roll, (t) => (t.id.endsWith('dex') ? { val: 3 } : null)).missing, ['Firearms']);
});

test('hostile or broken saved rolls are dropped or clamped', () => {
  assert.deepEqual(cleanRolls('x', 'vampire'), []);
  assert.deepEqual(cleanRolls([null, {}, { name: '  ' }], 'vampire'), []);
  const [r] = cleanRolls([{ name: 'a'.repeat(99), traits: [{ id: 'mage_attr_dex' }, { id: 'vampire_"]x' }], mod: 1e9, difficulty: 99 }], 'vampire');
  assert.equal(r.name.length, 40);
  assert.deepEqual(r.traits, []);
  assert.equal(r.mod, 50);
  assert.equal(r.difficulty, 10);
  assert.equal(cleanRolls(Array(99).fill(roll), 'vampire').length, MAX_SAVED_ROLLS);
});

test('backups bring saved rolls back with the right character', () => {
  const st = { splat: 'vampire', inputs: {}, dots: {}, health: {} };
  const out = sanitizeImport({ type: 'wod20_roster_backup', roster: [{ state: { splat: 'nope' } }, { state: st, rolls: [roll] }, { state: st }] });
  assert.deepEqual(out.rolls.map(r => r.length), [1, 0]);
  assert.equal(sanitizeImport({ ...st, savedRolls: [roll] }).rolls[0].name, 'Shoot');
});

test('W20 natural weapons: claws Strength +1, only the Hispo bite is +2', () => {
  assert.match(WEREWOLF_FORMS.crinos.summary, /Claws, Bite Str\+1/);
  assert.match(WEREWOLF_FORMS.hispo.summary, /Bite Str\+2, Claws Str\+1/);
});
