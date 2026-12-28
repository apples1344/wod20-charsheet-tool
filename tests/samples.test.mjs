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

const of = (splat) => Object.entries(S).filter(([, s]) => s.splat === splat);

test('Garou samples have the Renown their Rank needs and a Gift from their breed, auspice and tribe', () => {
  // [Glory, Honor, Wisdom] (W20 p.251); a Ragabash only needs the total
  const need = { Theurge: { 1: [0, 0, 3], 5: [4, 9, 10] }, Philodox: { 5: [4, 10, 9] }, Galliard: { 2: [4, 0, 2] }, Ahroun: { 2: [4, 1, 1] } };
  const breed = ['Persuasion', 'Smell of Man', 'Heightened Senses'];
  const own = { 'Glass Walkers': ['Control Simple Machine'], 'Children of Gaia': ['Mercy'], 'Get of Fenris': ['Resist Pain', 'Razor Claws'], 'Bone Gnawers': ['Cooking'], 'Silver Fangs': ['Lambent Flame'], 'Black Furies': ['Sense Wyrm'] };
  const moon = { Ragabash: ['Open Seal'], Theurge: ["Spirit Speech", "Mother's Touch"], Philodox: ['Truth of Gaia'], Galliard: ['Beast Speech'], Ahroun: ['Falling Touch'] };
  for (const [k, { inputs: i, dots: d }] of of('werewolf')) {
    const rank = parseInt(i.werewolf_rank_val, 10), auspice = i.werewolf_char_auspice;
    const has = ['glory', 'honor', 'wisdom'].map(r => d[`werewolf_${r}_dots`] || 0);
    if (auspice === 'Ragabash') assert.ok(has[0] + has[1] + has[2] >= 3, k);
    else need[auspice][rank].forEach((n, x) => assert.ok(has[x] >= n, `${k} Renown ${has} for Rank ${rank}`));
    const gifts = Object.keys(i).filter(x => /_adv_[12]_\d+_name$/.test(x)).map(x => i[x].replace('’', "'"));
    for (const list of [breed, own[i.werewolf_char_tribe], moon[auspice]]) assert.ok(list.some(g => gifts.includes(g)), `${k} is missing one of ${list}`);
  }
});

test('Changeling Thresholds are named, and Birthrights use the book names', () => {
  const musing = ['Inspire Creativity', 'Create Hope', 'Create Love', 'Create Calm', 'Foster Trust', 'Help Those in Need', 'Foster Dreams'];
  const ravaging = ['Exhaust Creativity', 'Destroy Hope', 'Destroy Love', 'Create Anger', 'Break Trust', 'Exploit Dependence', 'Destroy Illusions'];
  for (const [k, { inputs: i }] of of('changeling')) {
    const [r, m] = i.changeling_thresholds.split(' / ');
    assert.ok(musing.includes(m) && ravaging.includes(r), k);
  }
});

test('Vampire samples: Bearing follows the rating, and Old Clan Tzimisce have no Vicissitude', () => {
  for (const [k, { inputs: i, dots: d }] of of('vampire')) {
    const n = d.vampire_path_dots;
    assert.equal(/-1/.test(i.vampire_path_bearing || ''), n >= 8 && n <= 9, k);
    if (/Old Clan/.test(i.vampire_char_clan)) assert.doesNotMatch(JSON.stringify(i), /Vicissitude|Horrid Form|Zulo/);
  }
});
