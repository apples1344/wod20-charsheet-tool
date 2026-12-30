// "What are they good at?": every skill finds a real Ability in every game, and the picks get their dots.
import test from 'node:test';
import assert from 'node:assert/strict';
import { blank, traitsOf } from './sheet-helper.mjs';
import { SKILLS, GROUPS, picksOf, abilityFor, findSkills, modern, ownSkill, skillBy, __test } from '../assets/js/skills.js';
import { __test as concepts, readConcept } from '../assets/js/concept.js';
import { ATTRIBUTES } from '../assets/js/suggest.js';
import { QUICK_ROLES } from '../assets/js/quickstart.js';
import { fillStep } from '../assets/js/fill.js';
import { finishAll } from '../assets/js/finish.js';

const GAMES = ['mortal', 'vampire', 'werewolf', 'mage', 'changeling', 'wraith'];
const abis = (st) => traitsOf(st).filter(t => /_abi_/.test(t.id));
const plain = (s) => String(s).toLowerCase().replace(/[^a-z]/g, '');
const seeded = (n) => () => { n = n * 16807 % 2147483647; return n / 2147483647; };

test('every skill has real traits, its own key, and an Ability in all six games', () => {
  assert.equal(new Set(SKILLS.map(s => s.key)).size, SKILLS.length);
  for (const s of SKILLS) {
    assert.ok(QUICK_ROLES.some(r => r.key === s.role) && s.attrs.length && s.attrs.every(a => ATTRIBUTES[a]), s.label);
    for (const sp of GAMES) assert.ok(abilityFor(s, abis(blank(sp)).map(t => t.name)), `${s.label} in ${sp}`);
  }
  for (const sp of GAMES) for (const t of abis(blank(sp))) assert.ok(__test.ROLE_OF[plain(t.name)], `own word for ${t.name}`);
  assert.equal(GROUPS.flatMap(g => g.items).filter(Boolean).length, 36);
  for (const w of concepts.WORDS) for (const i of w.ideas) assert.ok(skillBy(i), `${w.word}: ${i}`);
});
test('words in two languages find it', () => {
  for (const [q, label] of [['nego', 'Negotiating'], ['akting', 'Acting'], ['silat', 'Martial arts'], ['ngaji', 'Faith'], ['Tawar-menawar', 'Haggling'], ['cook', 'Cooking']]) assert.equal(findSkills(q)[0]?.label, label, q);
  assert.deepEqual(findSkills('qqqq'), []);
});
test('older types carry over, own words stay, nonsense goes', () => {
  assert.equal(modern('face+artist'), 'talking+art');
  const [a, b] = picksOf(`haggling+zzz+${ownSkill('Be+kam ~ kering', 'Medicine')}`);
  assert.equal(a.label, 'Haggling'); assert.equal(b.label, 'Be kam kering'); assert.deepEqual(b.abis, ['medicine']);
});
test('five picks get 3, 3, 2, 2 and 1, the concept 3, in every game', () => {
  const rng = seeded(19);
  for (const sp of GAMES) for (let i = 0; i < 10; i += 1) {
    const st = blank(sp), keys = [...SKILLS].sort(() => rng() - 0.5).slice(0, 5).map(s => s.key), role = keys.join('+'), names = abis(st).map(t => t.name);
    if (i % 2 && sp !== 'changeling') st.inputs[sp === 'wraith' ? 'wraith_char_life' : `${sp}_char_concept`] = 'Pedagang';
    const o = fillStep(st, 'abilities', { role, traits: traitsOf(st), rng }).state, v = (n) => abis(o).find(t => t.name === n).val, seen = [];
    if (i % 2 && sp !== 'changeling') { assert.equal(v('Streetwise'), 3); seen.push('Streetwise'); }
    let n = 0;
    for (const p of picksOf(role)) { const a = abilityFor(p, names).name; if (seen.includes(a)) continue; seen.push(a); assert.ok(v(a) >= [3, 3, 2, 2, 1][n], `${sp} ${role}: ${p.label} ${a} ${v(a)}`); n += 1; }
  }
});
test('the first pick reaches 4 with Freebies', () => {
  const st = blank('vampire');
  assert.equal(finishAll(st, { role: 'acting+haggling', traits: traitsOf, rng: seeded(4) }).state.dots.vampire_abi_1_performance, 4);
});
test('honest work is not read as lying or stealing', () => {
  for (const c of ['Pedagang', 'Penjual', 'Tukang Bakso', 'Waitress', 'Tukang Ojek', 'Anak Yatim', 'Journalist', 'Lawyer']) assert.ok(!readConcept(c).abis.some(a => ['Subterfuge', 'Larceny'].includes(a)), c);
  assert.equal(readConcept('Pedagang Cangcimen').word, 'cangcimen'); assert.equal(readConcept('Pedagang Cangcimen').means, 1);
  assert.equal(readConcept('Penipu').abis[0], 'Subterfuge');
});
