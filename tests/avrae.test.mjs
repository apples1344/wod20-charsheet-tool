import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { avraeSheet, AVRAE_SETUP, AVRAE_MODULE, MOST } from '../assets/js/avrae.js';
import { bloodDice } from '../assets/js/combat.js';
import { SAMPLE_CHARACTERS } from '../assets/js/sampleCharacters.js';

const parts = (s) => avraeSheet(s).text.replace('!wod load ', '').split('|');

test('every sample becomes one line that fits a Discord message', () => {
  for (const [k, s] of Object.entries(SAMPLE_CHARACTERS)) {
    const { text, left } = avraeSheet(s);
    assert.ok(text.length <= MOST, k);
    assert.deepEqual(left, [], k);
    assert.equal(parts(s).length, 8, k);
    assert.ok(!/["'\u2018\u2019\u201c\u201d\n`@&]/.test(text), `${k}: nothing Avrae or Discord would act on`);
  }
});

test('nothing private is copied', () => {
  const s = structuredClone(SAMPLE_CHARACTERS.vampire_abbess);
  Object.assign(s.inputs, { vampire_history: 'SECRETHISTORY', vampire_desc: 'SECRETLOOKS', vampire_char_player: 'SECRETPLAYER', vampire_portrait_url: 'https://x.test/SECRET.png', vampire_char_concept: 'SECRETCONCEPT' });
  assert.ok(!avraeSheet(s).text.includes('SECRET'));
});

test('dots, points, attacks and wounds arrive', () => {
  const s = structuredClone(SAMPLE_CHARACTERS.vampire_abbess);
  s.health = { vampire_hlth_0: 'aggravated', vampire_hlth_1: 'lethal' };
  const [, game, name, traits, pools, attacks, rolls, more] = parts(s);
  assert.equal(game, 'v');
  assert.equal(name, 'Sister Inés Valera');
  assert.match(traits, /Melee=4\*Swords/);
  assert.match(traits, /Potence=1/);
  assert.equal(pools, 'blood=13/0,wp=6/6');
  assert.equal(attacks, 'Processional Sword~dex+Melee~6~S2L');
  assert.equal(rolls, 'Break a novice~cha+Intimidation~0~6');
  assert.equal(more, 'hurt=0/1/1,soak=3/3/0');
});

test('awkward names cannot break the line, and a stuffed sheet still fits', () => {
  const s = structuredClone(SAMPLE_CHARACTERS.vampire_abbess);
  s.inputs.vampire_char_name = 'O\'Brien | "Bo~b" `x`; =3, @everyone';
  assert.equal(parts(s).length, 8);
  assert.ok(!/["'`@]/.test(avraeSheet(s).text));
  for (let i = 0; i < 40; i++) Object.assign(s.inputs, { [`vampire_combat_${i}_0`]: `A very long name for a weapon ${i}`, [`vampire_combat_${i}_2`]: 'Str+2L', [`vampire_combat_${i}_roll`]: 'dex+Melee' });
  const r = avraeSheet(s);
  assert.ok(r.text.length <= MOST);
  assert.ok(r.left.includes('some attacks'));
});

test('the server command is short, flat and points at the module', () => {
  assert.ok(AVRAE_SETUP.length < 400);
  assert.ok(!/^\s+\S/m.test(AVRAE_SETUP));
  assert.match(AVRAE_MODULE, /^[0-9a-f-]{36}$/);
  const file = new URL('../tools/avrae/wod20-module.txt', import.meta.url), was = fs.readFileSync(file, 'utf8');
  execFileSync('node', [new URL('../tools/avrae/build.mjs', import.meta.url).pathname]);
  assert.equal(fs.readFileSync(file, 'utf8'), was, 'run node tools/avrae/build.mjs and paste the module again');
});

test('Celerity and Potence add dice to their own Attribute only (V20 p.142, 192)', () => {
  const traits = [{ id: 'c', name: 'Celerity', val: 2 }, { id: 'p', name: 'Potence', val: 1 }];
  assert.deepEqual(bloodDice('vampire', ['vampire_attr_dex', 'x'], traits), { name: 'Celerity', val: 2 });
  assert.deepEqual(bloodDice('mortal', ['mortal_attr_str'], traits), { name: 'Potence', val: 1 });
  assert.equal(bloodDice('vampire', ['vampire_attr_wit'], traits), null);
  assert.equal(bloodDice('vampire', ['vampire_attr_str', 'p'], traits), null, 'already in the roll');
  assert.equal(bloodDice('mage', ['mage_attr_dex'], traits), null);
});
