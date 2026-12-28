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
    for (const r of list) assert.ok(has(r.attr) && (!r.ability || has(r.ability)), `${splat} ${r.name}`);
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

test('dramatic feats use the traits each core book gives', () => {
  const pair = (s, n) => { const r = commonRolls(s, has).find(x => x.name === n); return r ? `${r.attr.split('_').pop()}+${r.ability.split('_').pop()}` : ''; };
  assert.deepEqual(['Jump', 'Swim', 'Force a door', 'Repair', 'Hack', 'Perform', 'Stare down'].map(n => pair('vampire', n)), ['str+athletics', 'sta+athletics', 'str+', 'dex+crafts', 'wit+computer', 'cha+performance', 'cha+intimidation']);
  assert.deepEqual(['Chase or flee', 'Run for hours', 'Repair', 'Stare down', 'Solve a riddle'].map(n => pair('werewolf', n)), ['sta+athletics', 'sta+athletics', 'int+crafts', 'cha+intimidation', 'int+enigmas']);
  assert.deepEqual(['Jump', 'Repair', 'Give a speech', 'Perform', 'Look it up'].map(n => pair('mage', n)), ['str+', 'int+technology', 'cha+expression', 'man+art', 'int+research']);
  assert.deepEqual(['Look it up', 'Be believed', 'Perform', 'Read a dream', 'Repair'].map(n => pair('changeling', n)), ['int+investigation', 'man+empathy', 'cha+expression', 'per+enigmas', 'dex+crafts']);
});
test('advice is short, and Wraith gets none because its book was not checked', () => {
  for (const s of ['mortal', 'vampire', 'werewolf', 'mage', 'changeling']) for (const r of commonRolls(s, has)) assert.ok(r.advice.length <= 150, `${s} ${r.name} ${r.advice.length}`);
  for (const r of commonRolls('wraith', has)) assert.equal(r.advice, '', r.name);
  assert.match(commonNote({ column: 1, advice: 'Usually difficulty 6.' }, 0, 'Stealth').hint, /Usually difficulty 6\. No dots/);
});

test('a borrowed rule names its book, and never replaces the game’s own', () => {
  const own = { mortal: 'V20', vampire: 'V20', werewolf: 'W20', mage: 'M20', changeling: 'C20' };
  for (const [s, book] of Object.entries(own)) for (const r of commonRolls(s, has)) {
    const from = r.advice.match(/Rule from (\w+)\./)?.[1];
    assert.notEqual(from, book, `${s} ${r.name}`);
  }
  const tackle = (s) => commonRolls(s, has).find(r => r.name === 'Tackle');
  assert.match(tackle('vampire').attr, /str$/);
  for (const s of ['werewolf', 'mage', 'changeling']) assert.match(tackle(s).attr, /dex$/);
});
