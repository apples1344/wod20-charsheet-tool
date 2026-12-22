// Starter samples must fit their game line's creation dots plus Freebie Points.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { SAMPLE_CHARACTERS as S, SAMPLE_TIERS } from '../assets/js/sampleCharacters.js';

import { computeCreation } from '../assets/js/creation.js';
import { humanType, psychicCap } from '../assets/js/human.js';

test('every sample has a tier and fields carry no tier tags', () => {
  assert.deepEqual(Object.keys(SAMPLE_TIERS).sort(), Object.keys(S).sort());
  for (const [k, v] of Object.entries(S)) {
    for (const val of Object.values(v.inputs)) {
      assert.ok(!/[\[(](Starter|Developed|Legendary)[\])]/.test(String(val)), `${k} has a tier tag in a field`);
    }
  }
});

for (const [key, v] of Object.entries(S).filter(([k]) => SAMPLE_TIERS[k] === 'Starter')) {
  test(`starter ${key} spends its creation dots and Freebies exactly`, () => {
    const c = computeCreation(v);
    assert.equal(c.freebies.used, c.freebies.budget);
    assert.equal(c.attributes.left, 0);
    assert.equal(c.abilities.left, 0);
    c.traits.forEach(t => assert.equal(t.left, 0, t.label));
    c.pools.forEach(p => assert.ok(p.value >= p.base, p.label));
  });
}

test('only samples whose rules allow it go above 5 dots', () => {
  for (const [key, v] of Object.entries(S)) {
    if (['vampire_voivode', 'vampire_ventrue', 'wraith_ferryman'].includes(key)) continue; // 5th and 6th Generation; Wraith not checked
    for (const [id, n] of Object.entries(v.dots)) {
      if (/_(attr|abi)_|_adv_\d_/.test(id) && id !== 'changeling_attr_app') assert.ok(n <= 5, `${key} ${id}`);
    }
  }
  for (const [key, max] of [['vampire_voivode', 8], ['vampire_ventrue', 7]]) {
    assert.ok(Math.max(...Object.entries(S[key].dots).filter(([k]) => /_(attr|abi)_|_adv_0_/.test(k)).map(([, n]) => n)) <= max, key);
  }
});

test('two samples of each tier per game line, all in the menu', () => {
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const count = {};
  for (const [k, v] of Object.entries(S)) {
    const id = `${v.splat} ${SAMPLE_TIERS[k]}`;
    count[id] = (count[id] || 0) + 1;
    assert.ok(html.includes(`<option value="${k}">[${SAMPLE_TIERS[k]}] `), k);
  }
  assert.equal(Object.keys(count).length, 18);
  assert.ok(Object.values(count).every(n => n === 2));
});

test('the Human samples cover every type', () => {
  assert.equal(humanType(S.mortal_faithful).key, 'True Faith');
  assert.equal(S.mortal_faithful.dots.mortal_faith_dots, 1);
  assert.equal(humanType(S.mortal_witch).key, 'Sorcerer');
  assert.equal(humanType(S.mortal_detective).key, 'Psychic');
  assert.equal(humanType(S.mortal_operative).key, 'Ordinary');
  assert.equal(humanType(S.mortal_vanhelsing).key, 'Sorcerer');
  assert.ok(S.mortal_detective.dots.mortal_adv_0_0_dots <= psychicCap(S.mortal_detective.dots.mortal_wp_dots));
});
