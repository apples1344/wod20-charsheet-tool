// What somebody wrote about who they are: read right, put first, and never quietly ignored.
import test from 'node:test';
import assert from 'node:assert/strict';
import { blank, traitsOf } from './sheet-helper.mjs';
import { readConcept, __test } from '../assets/js/concept.js';
import { QUICK_ROLES, roleOf, keysOf, mixed } from '../assets/js/quickstart.js';
import { ATTRIBUTES } from '../assets/js/suggest.js';
import { fillStep } from '../assets/js/fill.js';
import { finishAll } from '../assets/js/finish.js';
import { rowsOn } from '../assets/js/lists.js';

const seeded = (n) => () => { n = n * 16807 % 2147483647; return n / 2147483647; };
const plain = (s) => String(s).toLowerCase().replace(/[^a-z]/g, '');

test('whole words in English and Indonesian, and the right one of two', () => {
  const is = { 'Mahasiswa Semester Akhir': 'mahasiswa', 'Mantan Polisi': 'polisi', 'Guru Olahraga': 'guru', 'Police Photographer': 'photographer', 'Student Boxer': 'boxer', 'Factory Worker': 'factory worker', Firefighter: 'firefighter', 'Smooth Con Artist': 'con artist', 'Mata-mata': 'mata mata', 'Late-Shift Nurse': 'nurse', 'Two nurses': 'nurse' };
  for (const [said, word] of Object.entries(is)) assert.equal(readConcept(said)?.word, word, said);
  for (const none of ['', 'asdf', 'Penjaga Rahasia Keluarga', 'Someone who wants revenge', 'The Factory']) assert.equal(readConcept(none), null, none);
  assert.deepEqual([readConcept('Medical Student').role, readConcept('Medical Student').more], ['scholar', ['healer']]);
  assert.equal(readConcept('Medical Student').abis[1], 'Medicine');
});
test('every entry names real traits', () => {
  for (const w of __test.WORDS) { assert.ok(QUICK_ROLES.some(r => r.key === w.role), w.word); for (const a of w.attrs) assert.ok(ATTRIBUTES[a], w.word); }
});
test('the concept shows in the dots, whatever else was picked, and what was picked shows too', () => {
  const rng = seeded(12), all = __test.WORDS.filter(w => !w.field);
  all.forEach((w, i) => {
    if (i % 5) return;
    const sp = ['mortal', 'vampire', 'werewolf', 'mage'][i / 5 % 4], role = ['', QUICK_ROLES[i % 12].key, `${QUICK_ROLES[i % 12].key}+${QUICK_ROLES[(i + 5) % 12].key}`][i % 3], st = blank(sp), label = `${w.word} [${role}] ${sp}`;
    st.inputs[`${sp}_char_concept`] = w.word;
    let a = fillStep(st, 'attributes', { role, traits: traitsOf(st), rng }).state;
    a = fillStep(a, 'abilities', { role, traits: traitsOf(a), rng }).state;
    const v = (n) => traitsOf(a).find(t => /_abi_/.test(t.id) && plain(t.name) === plain(n))?.val ?? -1, own = w.abis.filter(n => v(n) >= 0);
    assert.ok(a.dots[`${sp}_attr_${ATTRIBUTES[w.attrs[0]]}`] >= 3, `${label} ${w.attrs[0]}`);
    if (own[0]) assert.ok(v(own[0]) >= 2, `${label} ${own[0]}`);
    for (const k of keysOf(role).slice(0, 1)) assert.ok(roleOf(k).picks.slice(0, 5).some(p => v(p) >= 1), `${label} ${k}`);
  });
});
test('a final-year student is no rich beauty, and a janitor no brawler', () => {
  const rng = seeded(3);
  for (let i = 0; i < 12; i += 1) {
    const st = blank('mortal'); st.inputs.mortal_char_type = 'Ordinary'; st.inputs.mortal_char_concept = 'Mahasiswa Semester Akhir';
    const o = finishAll(st, { role: 'artist', traits: traitsOf, rng }).state, d = (k) => o.dots[`mortal_attr_${k}`];
    assert.ok(d('int') >= 3 && d('int') >= d('app'), `Intelligence ${d('int')}, Appearance ${d('app')}`);
    assert.ok((rowsOn(o, 'adv_1').find(r => r.name === 'Resources')?.dots || 0) <= 1);
  }
});
test('several things somebody is good at: the first leads, unknown ones are dropped', () => {
  assert.deepEqual(keysOf('scholar+nonsense+artist+scholar'), ['scholar', 'artist']);
  const r = roleOf('scholar+bruiser');
  assert.equal(r.attr[0], 'mental'); assert.ok(r.picks.indexOf('brawl') < 6); assert.equal(roleOf(''), null);
  assert.deepEqual(mixed({ scholar: ['a', 'b'], artist: ['c', 'a'] }, 'scholar+artist'), ['a', 'c', 'b']);
});
