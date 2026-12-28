import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { commonRolls, commonNote, COMMON_GROUPS } from '../assets/js/common-rolls.js';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const has = (id) => html.includes(`data-id="${id}"`);

test('every game has named rolls in every group, using traits on its own sheet', () => {
  for (const splat of ['mortal', 'vampire', 'werewolf', 'mage', 'changeling', 'wraith']) {
    const list = commonRolls(splat, has);
    for (const g of COMMON_GROUPS) assert.ok(list.filter(r => r.group === g).length >= 5, `${splat} ${g}`);
    for (const r of list) assert.ok(has(r.attr) && has(r.ability), `${splat} ${r.name}`);
    assert.equal(new Set(list.map(r => r.name)).size, list.length, `${splat} names repeat`);
  }
});

test('asked-for pairs are there', () => {
  const find = (n) => commonRolls('vampire', has).find(r => r.name === n);
  assert.deepEqual([find('Punch').attr, find('Punch').ability], ['vampire_attr_dex', 'vampire_abi_0_brawl']);
  assert.deepEqual([find('Spot trouble').attr, find('Spot trouble').ability], ['vampire_attr_per', 'vampire_abi_0_alertness']);
  assert.deepEqual([find('Lie').attr, find('Lie').ability], ['vampire_attr_man', 'vampire_abi_0_subterfuge']);
  assert.deepEqual([find('Read someone').attr, find('Read someone').ability], ['vampire_attr_per', 'vampire_abi_0_empathy']);
});

test('pairs that differ by game', () => {
  const ab = (s, n) => commonRolls(s, has).find(r => r.name === n).ability;
  assert.equal(ab('werewolf', 'Track'), 'werewolf_abi_0_primal-urge');
  assert.equal(ab('vampire', 'Track'), 'vampire_abi_1_survival');
  assert.equal(ab('changeling', 'Catch a lie'), 'changeling_abi_0_empathy');
});

test('notes tell the player what the books say, and never set a number', () => {
  assert.deepEqual(commonNote({ column: 0 }, 0, 'Brawl'), {});
  assert.deepEqual(commonNote({ column: 1 }, 2, 'Drive'), {});
  assert.match(commonNote({ column: 1 }, 0, 'Drive').hint, /add 1/);
  assert.equal(commonNote({ column: 2 }, 0, 'Medicine').blocked, 'Needs a dot in Medicine');
  assert.equal(commonNote({ name: 'Bite', column: 0 }, 2, 'Brawl', 'homid').blocked, 'Not in Homid form');
  assert.match(commonNote({ name: 'Bite', column: 0 }, 2, 'Brawl', 'glabro').hint, /8/);
  assert.match(commonNote({ name: 'Bite', column: 0 }, 2, 'Brawl', 'crinos').hint, /5/);
});
