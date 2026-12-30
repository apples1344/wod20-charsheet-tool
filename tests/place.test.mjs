// Dots a choice settles by itself, and "Do the rest for me" around what the player already set.
import test from 'node:test';
import assert from 'node:assert/strict';
import { blank, traitsOf } from './sheet-helper.mjs';
import { place, settled, asPlaced } from '../assets/js/place.js';
import { CLAN_DISCIPLINES, rowsOn, setRow } from '../assets/js/lists.js';
import { fillStep } from '../assets/js/fill.js';
import { finishAll } from '../assets/js/finish.js';
import { computeCreation } from '../assets/js/creation.js';
import { QUICK_ROLES } from '../assets/js/quickstart.js';

const choose = (st, o) => { const n = structuredClone(st); Object.assign(n.inputs, o); place(st, n); return n; };
const list = (st, part) => rowsOn(st, part).filter(r => r.dots).map(r => `${r.name} ${r.dots}`);
const seeded = (n) => () => { n = n * 16807 % 2147483647; return n / 2147483647; };

test('every clan puts its three Disciplines on the sheet, and another clan swaps them', () => {
  let st = blank('vampire');
  for (const [clan, own] of Object.entries(CLAN_DISCIPLINES)) {
    st = choose(st, { vampire_char_clan: clan });
    assert.deepEqual(list(st, 'adv_0'), own.map(n => `${n} 1`), clan);
    assert.ok(asPlaced(st));
    assert.equal(computeCreation(st).traits.find(t => t.label === 'Disciplines').left, 0);
  }
  assert.deepEqual(list(choose(st, { vampire_char_clan: 'Caitiff' }), 'adv_0'), []);
});
test('what the player moved or placed is never taken away or added to', () => {
  const st = choose(blank('vampire'), { vampire_char_clan: 'Ventrue' });
  setRow(st, 'adv_0', 'Fortitude', 0); setRow(st, 'adv_0', 'Dominate', 2);
  assert.ok(!asPlaced(st));
  assert.deepEqual(list(choose(st, { vampire_char_clan: 'Brujah' }), 'adv_0').sort(), ['Dominate 2', 'Presence 1']);
  const own = blank('vampire'); setRow(own, 'adv_0', 'Auspex', 1);
  assert.deepEqual(list(choose(own, { vampire_char_clan: 'Ventrue' }), 'adv_0'), ['Auspex 1']);
});
test('the path of a clan that was left goes with it', () => {
  const st = choose(blank('vampire'), { vampire_char_clan: 'Tremere' });
  st.inputs.vampire_paths = 'Path of Blood 1';
  assert.equal(choose(st, { vampire_char_clan: 'Brujah' }).inputs.vampire_paths, '');
});
test('Backgrounds, Realms and Spheres that a choice settles', () => {
  const wolf = choose(blank('werewolf'), { werewolf_char_tribe: 'Silver Fangs' });
  assert.deepEqual(list(wolf, 'adv_0'), ['Pure Breed 3']);
  assert.deepEqual(list(choose(wolf, { werewolf_char_tribe: 'Fianna' }), 'adv_0'), []);
  const human = (type, kin) => choose(choose(blank('mortal'), { mortal_char_type: type }), kin ? { mortal_char_kin: kin } : {});
  assert.deepEqual(list(human('Consor'), 'adv_1'), ['Mentor 1']);
  assert.deepEqual(list(choose(human('Consor'), { mortal_char_type: 'Acolyte' }), 'adv_1'), []);
  assert.deepEqual(list(human('Kinfolk', 'Silver Fangs'), 'adv_1'), ['Pure Breed 1']);
  assert.deepEqual(list(human('Kinain', 'Eshu'), 'adv_0'), ['Scene 1']);
  assert.deepEqual(list(choose(human('Kinain', 'Eshu'), { mortal_char_kin: 'Troll' }), 'adv_0').length, 1);
  const mage = choose(blank('mage'), { mage_char_affiliation: 'Order of Hermes' });
  assert.equal(mage.dots.mage_adv_0_forces, 1);
  assert.equal(choose(mage, { mage_char_affiliation: 'Verbena' }).dots.mage_adv_0_forces, 0);
  assert.equal(settled(choose(blank('mage'), { mage_char_affiliation: 'Verbena' })), null);
});
test('Do the rest keeps the numbers the player set, in every kind of step', () => {
  const rng = seeded(41);
  for (const sp of ['mortal', 'vampire', 'werewolf', 'mage', 'changeling', 'wraith']) for (const role of ['', ...QUICK_ROLES.map(r => r.key)]) {
    const st = blank(sp); st.dots[`${sp}_attr_cha`] = 4; st.dots[`${sp}_abi_1_firearms`] = 2; st.dots[`${sp}_abi_0_brawl`] = 1;
    const a = fillStep(st, 'attributes', { role, traits: traitsOf(st), rng }).state;
    assert.equal(a.dots[`${sp}_attr_cha`], 4, `${sp} ${role}`);
    assert.equal(computeCreation(a).attributes.left, 0);
    const b = fillStep(a, 'abilities', { role, traits: traitsOf(a), rng }).state;
    assert.equal(b.dots[`${sp}_abi_1_firearms`], 2, `${sp} ${role}`);
    assert.equal(b.dots[`${sp}_abi_0_brawl`], 1, `${sp} ${role}`);
  }
  const v = blank('vampire'); v.inputs.vampire_char_clan = 'Ventrue'; setRow(v, 'adv_0', 'Presence', 2);
  const f = fillStep(v, 'disciplines', { role: 'bruiser', groups: ['Disciplines'], traits: traitsOf(v), rng }).state;
  assert.equal(rowsOn(f, 'adv_0').find(r => r.name === 'Presence').dots, 2);
});
test('a finished character is not lopsided: no power or Background above 3, Willpower 4 or more, Abilities for its powers', () => {
  const rng = seeded(7);
  for (const sp of ['vampire', 'werewolf', 'mage', 'changeling', 'wraith']) for (const { key } of QUICK_ROLES) {
    const st = finishAll(blank(sp), { role: key, traits: traitsOf, rng }).state;
    for (const [k, v] of Object.entries(st.dots)) if (/_adv_[01]_/.test(k)) assert.ok(v <= 3, `${sp} ${key} ${st.inputs[k.replace('_dots', '_name')] || k} ${v}`);
    assert.ok(st.dots[`${sp}_wp_dots`] >= 4, `${sp} ${key} Willpower ${st.dots[`${sp}_wp_dots`]}`);
    if (sp === 'mage') { assert.ok(st.dots.mage_arete_dots >= 2 && Math.max(...Object.keys(st.dots).filter(k => /^mage_adv_0_/.test(k)).map(k => st.dots[k])) >= 2); assert.ok(rowsOn(st, 'adv_1').some(r => r.name === 'Avatar')); }
    if (sp === 'vampire') { const at = (n) => Object.keys(st.dots).filter(k => /_abi_/.test(k) && k.endsWith(n)).some(k => st.dots[k]); for (const [d, a] of [['Presence', 'performance'], ['Obfuscate', 'stealth'], ['Dominate', 'intimidation'], ['Potence', 'brawl']]) if (rowsOn(st, 'adv_0').some(r => r.name === d)) assert.ok(at(a), `${key}: ${d} without ${a}`); }
  }
});
test('a last Freebie Point always finds a place, also where Willpower costs 2', () => {
  const rng = seeded(77);
  for (const type of ['Consor', 'Acolyte', 'Sorcerer']) for (const { key } of [...QUICK_ROLES, ...QUICK_ROLES]) {
    const st = blank('mortal'); st.inputs.mortal_char_type = type;
    assert.equal(computeCreation(finishAll(st, { role: key, traits: traitsOf, rng }).state).freebies.left, 0, `${type} ${key}`);
  }
});
