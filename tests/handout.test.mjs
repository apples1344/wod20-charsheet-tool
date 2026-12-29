// The cases a rules expert wrote down for powers that players build themselves. Expected results come from the books.
import test from 'node:test';
import assert from 'node:assert/strict';
import { computeCreation } from '../assets/js/creation.js';
import { warnings, liveWarnings, ruleLimit, ritualDots, courseGaps, findAbility } from '../assets/js/course.js';
import { spellCount, agree, pathProblems, readPaths, PRACTICE_ABILITIES, MAGE_ABILITIES, ASPECTS, BLOOD_PATHS, EFFECTS, abilityKey } from '../assets/js/paths.js';
import { castingRoll, cantripRoll } from '../assets/js/tools.js';
import { PATHS } from '../assets/js/human.js';
import { SPECIALTIES, goodSpecialty, PRACTICES, RITUALS, ritualsFor, FELLOWSHIPS } from '../assets/js/starters.js';
import { SAMPLE_CHARACTERS } from '../assets/js/sampleCharacters.js';
import { fromHunters, choices } from '../assets/js/lists.js';

const sorcerer = (paths, dots = {}, inputs = {}) => {
  const st = { splat: 'mortal', inputs: { mortal_char_type: 'Sorcerer', mortal_char_affiliation: 'Unaligned', mortal_cast_attr: 'Appearance', mortal_practice: 'Witchcraft', ...inputs }, dots: { mortal_attr_app: 3, mortal_wp_dots: 5, ...dots }, health: {} };
  paths.forEach(([n, d], i) => { st.inputs[`mortal_adv_0_${i}_name`] = n; st.dots[`mortal_adv_0_${i}_dots`] = d; });
  return st;
};
const keys = (st) => warnings(st, computeCreation(st)).map(w => w.key);
const KEN = 'mortal_abi_1_animal_ken', CRAFTS = 'mortal_abi_1_crafts';

test('1-3 a practice, its Abilities, and the same Ability under two names', () => {
  assert.deepEqual(keys(sorcerer([['Conjuration (Animal Ken)', 2]], { [KEN]: 3 })), []);
  assert.deepEqual(keys(sorcerer([['Conjuration (Animal Kinship)', 2]], { [KEN]: 3 })), []);
  const w = warnings(sorcerer([['Conjuration (Animal Ken)', 2]], { [KEN]: 3 }, { mortal_practice: 'Hypertech' }), null);
  assert.deepEqual(w.map(x => [x.key, x.stops]), [['practice:conjuration', false]]);
});
test('4-5 Enchantment warns about its object and never stops anybody', () => {
  const st = sorcerer([['Enchantment (Etiquette)', 3]], { mortal_abi_1_etiquette: 3 }, { mortal_practice: 'Martial Arts' });
  const w = warnings(st, null).find(x => x.key === 'enchant');
  assert.equal(w.stops, false); assert.match(w.page, /26-27/);
  st.dots[CRAFTS] = 2; assert.ok(!keys(st).includes('enchant'));
});
test('6 and 11 the caps of Paths and Phenomena, until the Storyteller allows more', () => {
  const st = sorcerer([['Fortune (Occult)', 4]], { mortal_abi_2_occult: 3 });
  assert.ok(keys(st).includes('cap:fortune'));
  assert.equal(ruleLimit({ ...st, dots: { ...st.dots, mortal_adv_0_0_dots: 3 } }, 'mortal_adv_0_0_dots', 4, 'Fortune (Occult)').key, 'cap:fortune');
  agree(st, 'cap:fortune');
  assert.equal(warnings(st, null).find(w => w.key === 'cap:fortune').agreed, true);
  assert.equal(ruleLimit({ ...st, dots: { ...st.dots, mortal_adv_0_0_dots: 3 } }, 'mortal_adv_0_0_dots', 4, 'Fortune (Occult)'), null);
  agree(st, 'cap:fortune', false); assert.equal(st.inputs.mortal_agreed, '');
  const psy = sorcerer([['Telepathy', 3]], {}, { mortal_char_type: 'Psychic' });
  assert.ok(keys(psy).includes('cap:telepathy'));
});
test('7 brackets inside brackets', () => {
  const st = sorcerer([['Alchemy (Esoterica (Alchemy))', 3]], { mortal_custom_abi_2_0_dots: 3 }, { mortal_custom_abi_2_0_name: 'Esoterica (Alchemy)', mortal_practice: 'Alchemy' });
  assert.equal(findAbility(st, 'Esoterica (Alchemy)').dots, 3); assert.deepEqual(keys(st), []);
});
test('8-10 rituals from the bottom up, none for Weather Control, one kind of Numina', () => {
  const st = sorcerer([['Hellfire (Occult)', 3]], { mortal_abi_2_occult: 3 }, { mortal_rituals: 'A thing (Hellfire 3), Other thing (Hellfire 3), Third thing (Hellfire 3)' });
  assert.ok(keys(st).includes('ladder'));
  const w = sorcerer([['Weather Control (Occult)', 3]], { mortal_abi_2_occult: 3 });
  assert.equal(ritualDots(w), 0); assert.ok(keys(w).includes('weather'));
  assert.ok(!(courseGaps(w, computeCreation(w)).powers || []).some(t => /ritual/.test(t)));
  assert.ok(keys(sorcerer([['Hellfire (Occult)', 1], ['Telepathy', 1]], { mortal_abi_2_occult: 3 })).includes('mixed'));
});
test('12-14 the count of a spell, and effects that need room', () => {
  assert.deepEqual(spellCount({ levels: [2, 2, 1] }), { level: 2, difficulty: 6, needed: 6, turns: 2 });
  assert.deepEqual(spellCount({ levels: [3, 3, 1] }), { level: 3, difficulty: 7, needed: 8, turns: 3 });
  assert.deepEqual(spellCount({ levels: [3], saved: 1 }), { level: 3, difficulty: 8, needed: 4, turns: 2 });
  const st = sorcerer([['Hellfire (Occult)', 2]], { mortal_abi_2_occult: 3 }, { mortal_effects: 'Smoke, Lightning' });
  assert.ok(keys(st).includes('area'));
  assert.equal(computeCreation(st).freebies.parts.find(p => p.label === 'Hellfire effects').pts, 5);
});
test('15-16 Willpower holds a mage back, and difficulty past 10 asks for more', () => {
  const st = { splat: 'mage', inputs: {}, dots: { mage_arete_dots: 3, mage_wp_dots: 2, mage_adv_0_forces: 3 }, health: {} };
  assert.match(warnings(st, computeCreation(st)).find(w => w.key === 'sphere:forces').text, /Willpower/);
  assert.equal(computeCreation(st).highSphere, 'Forces');
  const r = castingRoll({ sphere: 5, kind: 'witnessed', modifier: 3, arete: 4, willpower: 3 });
  assert.deepEqual([r.pool, r.difficulty, r.extra], [3, 10, 3]);
  const b = { splat: 'mage', inputs: { mage_char_affiliation: 'Ahl-i-Batin' }, dots: { mage_arete_dots: 3, mage_wp_dots: 5, mage_adv_0_entropy: 1, mage_adv_0_mind: 1 }, health: {} };
  assert.deepEqual(warnings(b, computeCreation(b)).map(w => w.key), ['batini']);
});
test('17-19 cantrips', () => {
  const a = cantripRoll({ art: 3, realms: { fae: 4, scene: 0 }, wyrd: true });
  assert.deepEqual([a.pool, a.difficulty, a.glamour, a.ask], [7, 9, 2, false]);
  assert.equal(cantripRoll({ art: 3, realms: { fae: 4, actor: 1 } }).pool, 4);
  const c = cantripRoll({ art: 3, realms: { fae: 4, actor: 0 } });
  assert.deepEqual([c.ask, c.glamour, c.ready], [true, 1, true]);
});
test('20-21 paths of blood magic', () => {
  const t = (s, d, n) => pathProblems(readPaths(s), d, n).map(p => p.key.split(':')[0]);
  assert.deepEqual(t('Path of Blood 2, The Lure of Flames 2', 'Thaumaturgy', 2), ['below']);
  assert.deepEqual(t('Path of Blood 1, The Lure of Flames 1', 'Thaumaturgy', 1), ['second']);
  assert.deepEqual(t('Path of Blood 5, The Lure of Flames 5', 'Thaumaturgy', 5), []);
  assert.deepEqual(t('The Sepulchre Path 2, The Bone Path 1', 'Necromancy', 2), ['second']);
  assert.deepEqual(t('The Sepulchre Path 4, The Bone Path 1, The Ash Path 1', 'Necromancy', 4), ['third']);
  const st = { splat: 'vampire', inputs: { vampire_char_clan: 'Tremere', vampire_adv_0_0_name: 'Lure of Flames' }, dots: { vampire_adv_0_0_dots: 2 }, health: {} };
  assert.deepEqual(warnings(st, computeCreation(st)).map(w => w.key), ['row:lureofflames']);
});
test('23 an old character loads and is only asked for its practice', () => {
  const st = sorcerer([['Fortune (Occult)', 1]], { mortal_abi_2_occult: 3 }, { mortal_practice: '', mortal_affinity: 'Fortune', mortal_rituals: 'Lucky coin (Fortune 1)' });
  assert.deepEqual(courseGaps(st, computeCreation(st)).powers, ['Say how you work your magic.']); assert.deepEqual(keys(st), []);
});
test('the lists agree with each other', () => {
  for (const p of Object.keys(PRACTICE_ABILITIES)) assert.ok(PRACTICES[p], p);
  for (const p of Object.keys(PRACTICES)) assert.ok(PRACTICE_ABILITIES[p], p);
  for (const p of Object.keys(ASPECTS)) assert.ok(PATHS.some(([n]) => n === p), p);
  const known = new Set(Object.values(PRACTICE_ABILITIES).flatMap(([, l]) => l.map(abilityKey)));
  for (const [n] of MAGE_ABILITIES) assert.ok(known.has(abilityKey(n)), n);
  for (const f of FELLOWSHIPS) f[3].forEach(p => assert.ok(PATHS.some(([n]) => n === p), p));
  for (const p of ['Alchemy', 'Enchantment', 'Summoning, Binding, and Warding']) for (const l of [1, 2, 3, 4, 5]) { assert.ok(ritualsFor(p, l).length >= 2, `${p} ${l}`); assert.ok(!ritualsFor(p, l).some(([n]) => /spell$/i.test(n))); }
  assert.ok(ritualsFor('Weather Control', 2).length === 0 && Object.keys(RITUALS).length > 15 && EFFECTS.length === 8 && BLOOD_PATHS.Necromancy.length === 8);
});
test('hunters are offered their own book, and shared names say which book', () => {
  assert.equal(fromHunters('Pyrokinesis (Hunters Hunted II)').page, 'Hunters Hunted II p.81'); assert.ok(fromHunters('Telekinesis')); assert.equal(fromHunters('Pyrokinesis'), null);
  assert.equal(choices({ splat: 'mortal', inputs: { mortal_char_type: 'Ordinary' } }, 'adv_0')[0].heading, 'For hunters');
  assert.ok(!choices({ splat: 'mortal', inputs: { mortal_char_type: 'Psychic' } }, 'adv_0').some(g => g.heading === 'For hunters'));
});
test('every specialty is one or two words and not the trait again', () => {
  for (const [t, list] of Object.entries(SPECIALTIES)) { assert.ok(new Set(list).size >= 4, t); list.forEach(s => assert.ok(goodSpecialty(t, s), `${t}: ${s}`)); }
  for (const [who, st] of Object.entries(SAMPLE_CHARACTERS)) for (const [k, v] of Object.entries(st.inputs)) if (/_(attr|abi_\d)_.*_spec$/.test(k) && v) assert.ok(goodSpecialty(k.replace(/^.*_(attr|abi_\d)_|_spec$/g, ''), v), `${who} ${k}: ${v}`);
});
test('no sample breaks a rule', () => {
  for (const [who, st] of Object.entries(SAMPLE_CHARACTERS)) assert.deepEqual(liveWarnings(st, computeCreation(st)).filter(w => !w.agreed).map(w => `${w.key}: ${w.text}`), [], who);
});
test('a new character gets one dot of True Faith, unless the Storyteller says otherwise', () => {
  const st = { splat: 'mortal', inputs: { mortal_char_type: 'True Faith' }, dots: { mortal_faith_dots: 1 }, health: {} };
  assert.equal(ruleLimit(st, 'mortal_faith_dots', 2, '', true).key, 'faith');
  agree(st, 'faith'); assert.equal(ruleLimit(st, 'mortal_faith_dots', 2, '', true), null);
});
test('the same power on two lines is pointed out', () => {
  const st = sorcerer([['Hellfire (Occult)', 2], ['Hellfire (Science)', 1]], { mortal_abi_2_occult: 3, mortal_abi_2_science: 3 });
  assert.ok(courseGaps(st, computeCreation(st)).powers.includes('Hellfire is there twice.'));
});
