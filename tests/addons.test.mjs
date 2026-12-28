// Humans touched by another game: ghouls, revenants, kinfolk, fomori, kinain, the enchanted, consors and acolytes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ADDONS, FAMILIES, FOMOR_POWERS, KITH_REALM, KITH_BIRTHRIGHTS, KIN_TRIBES, bloodCap, donorCap, powerRows, isRealm } from '../assets/js/addons.js';
import { HUMAN_TYPES, noVirtues } from '../assets/js/human.js';
import { identityOf, follow } from '../assets/js/identity.js';
import { followText } from '../assets/js/people.js';
import { computeCreation } from '../assets/js/creation.js';
import { guidedSteps } from '../assets/js/steps.js';
import { finishAll } from '../assets/js/finish.js';
import { fillStep } from '../assets/js/fill.js';
import { ruleLimit, warnings, course } from '../assets/js/course.js';
import { listsOn } from '../assets/js/lists.js';
import { buildQuickStart, QUICK_ROLES } from '../assets/js/quickstart.js';
import { suitAttributes, suitAbilities, suitBackgrounds, suitPowers, suitSpheres } from '../assets/js/suggest.js';
import { blank, traitsOf } from './sheet-helper.mjs';

let seed = 11;
const rng = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const choose = (st, field, value) => {
  const next = { ...st, inputs: { ...st.inputs, [field]: value }, dots: { ...st.dots } };
  Object.assign(next.dots, follow(st, next)); Object.assign(next.inputs, followText(st, next));
  return next;
};
const human = (type, kin) => { const st = choose(blank('mortal'), 'mortal_char_type', type); return kin ? choose(st, 'mortal_char_kin', kin) : st; };
const kinds = Object.keys(ADDONS).flatMap(t => { const f = identityOf(human(t)).find(x => x.key === 'char_kin'); return f ? f.options.map(([o]) => [t, o]) : [[t, '']]; });

test('every type can be picked, says which game it is from, and asks its own question', () => {
  for (const t of Object.keys(ADDONS)) assert.ok(HUMAN_TYPES.find(h => h.key === t)?.from, t);
  assert.equal(Object.keys(FAMILIES).length, 12);
  assert.equal(FOMOR_POWERS.length, 62);
  for (const k of Object.keys(KITH_REALM)) assert.equal(KITH_BIRTHRIGHTS[k]?.length, 2, k);
});
test('one press finishes every family, clan, tribe and heritage by its book', () => {
  for (const [t, kin] of kinds) for (const role of [QUICK_ROLES[0].key, 'artist']) {
    const { state } = finishAll(human(t, kin), { traits: traitsOf, rng, role }), c = computeCreation(state), who = `${t} ${kin}`;
    assert.deepEqual(guidedSteps(c, { state, name: 'x', affordable: false }).filter(s => !s.done).map(s => s.need), [], who);
    assert.ok(c.freebies.left >= 0 && !c.xp.beyond, who);
    assert.deepEqual(warnings(state).map(w => w.text || w), [], who);
    if (kin) assert.equal(state.inputs.mortal_char_kin, kin);
    if (noVirtues(state)) assert.ok(!Object.entries(state.dots).some(([k, v]) => v && /_adv_2_|humanity/.test(k)), who);
  }
});
test('quick start uses the numbers of the type', () => {
  const abilities = { 0: [], 1: [], 2: [] };
  Object.keys(blank('mortal').dots).forEach(k => { const m = /^mortal_abi_(\d)_([a-z_]+)$/.exec(k); if (m) abilities[k === 'mortal_abi_1_technology' ? 2 : m[1]].push({ id: k, name: m[2].replace(/_/g, ' ') }); });
  const virtueIds = ['conscience', 'self-control', 'courage'].map(v => `mortal_adv_2_${v}`);
  for (const t of Object.keys(ADDONS)) for (const r of QUICK_ROLES) for (const style of ['jack', 'rounded', 'specialist']) {
    const q = buildQuickStart({ splat: 'mortal', roleKey: r.key, style, abilities, virtueIds, type: t }), st = human(t);
    Object.assign(st.dots, q.dots);
    const c = computeCreation(st), v = c.traits.find(x => x.label === 'Virtues'), who = `${t} ${r.key} ${style}`;
    for (const b of [c.attributes, c.abilities]) { assert.equal(b.left, 0, who); assert.equal(b.over, 0, who); }
    assert.equal(c.freebies.used, 0, who);
    if (noVirtues(st)) assert.equal(st.dots.mortal_wp_dots, 3, who); else assert.equal(v.left, 0, who);
  }
});
test('ghouls: Potence comes free, an older domitor allows more, age holds more Blood', () => {
  const st = human('Ghoul', 'Gangrel');
  assert.deepEqual(powerRows(st).map(r => [r.name, r.dots]), [['Potence', 1]]);
  assert.equal(st.dots.mortal_blood_dots, 2);
  assert.equal(bloodCap('Ghoul', '600'), 5); assert.equal(bloodCap('Revenant', '600'), 8); assert.equal(bloodCap('Ghoul', 'junk'), 2);
  assert.deepEqual([0, 3, 4, 5].map(donorCap), [1, 1, 2, 3]);
  st.inputs.mortal_adv_0_1_name = 'Animalism'; st.dots.mortal_adv_0_1_dots = 1;
  assert.ok(ruleLimit(st, 'mortal_adv_0_1_dots', 2, 'Animalism'));
});
test('changing the type takes its own things along, and leaves what the player wrote', () => {
  let st = human('Ghoul', 'Gangrel');
  st.inputs.mortal_history = 'My own words.';
  st = choose(st, 'mortal_char_type', 'Kinain');
  assert.equal(st.dots.mortal_blood_dots || 0, 0); assert.equal(st.dots.mortal_glamour_dots, 2);
  assert.ok(!powerRows(st).some(r => r.name === 'Potence'));
  assert.equal(st.inputs.mortal_history, 'My own words.');
  st = choose(st, 'mortal_char_type', 'Ordinary');
  assert.equal(st.dots.mortal_glamour_dots || 0, 0); assert.equal(st.inputs.mortal_kin_box, '');
});
test('a kinain starts with one Art and two Realms, one of them the heritage\u2019s', () => {
  const { state } = finishAll(human('Kinain', 'Troll'), { traits: traitsOf, rng, role: 'soldier', freebies: false }), rows = powerRows(state);
  assert.equal(rows.filter(r => !isRealm(r.name)).reduce((a, r) => a + r.dots, 0), 1);
  assert.equal(rows.filter(r => isRealm(r.name)).reduce((a, r) => a + r.dots, 0), 2);
  assert.ok(rows.some(r => r.name === KITH_REALM.Troll[0]));
});
test('a tribe\u2019s Background rule reaches its Kinfolk', () => {
  for (const [name, t] of Object.entries(KIN_TRIBES)) for (const never of t.never || []) {
    const st = human('Kinfolk', name); st.inputs.mortal_adv_1_0_name = never; st.dots.mortal_adv_1_0_dots = 1;
    assert.ok(warnings(st).length, `${name} ${never}`);
  }
});

/* What went wrong before 1.32.0: ideas went by the character type alone in every game but Vampire and Werewolf. */
const byType = /^(fits|your dots look)/i;
const own = (l) => l.some(x => !byType.test(x.why));
test('ideas come from who the character is, in every game, not from the type alone', () => {
  const people = [
    ['mage', { char_affiliation: 'Akashayana' }], ['mage', { char_affiliation: 'Virtual Adepts' }], ['mage', { char_affiliation: 'Iteration X' }],
    ['changeling', { char_seeming: 'Wilder', char_kith: 'Boggan' }], ['changeling', { char_seeming: 'Wilder', char_kith: 'Nocker' }],
    ['vampire', { char_clan: 'Toreador', char_gen: '13th Generation' }], ['werewolf', { char_breed: 'Homid', char_auspice: 'Ahroun', char_tribe: 'Fianna' }],
    ['mortal', { char_type: 'Sorcerer', char_affiliation: 'Cult of Isis' }], ...kinds.filter(([, k]) => k).map(([t, k]) => ['mortal', { char_type: t, char_kin: k }])
  ];
  const poor = []; let ideas = 0;
  for (const [sp, who] of people) for (const role of ['artist', 'soldier']) {
    let st = blank(sp);
    for (const [k, v] of Object.entries(who)) st = choose(st, `${sp}_${k}`, v);
    const o = () => ({ role, traits: traitsOf(st) }), label = `${Object.values(who).join('/')} ${role}`;
    const attrs = suitAttributes(st, o()); assert.ok(attrs.length, label);
    st = fillStep(st, 'attributes', { role, traits: traitsOf(st), rng }).state;
    assert.ok(own(suitAbilities(st, o())), `${label} abilities`);
    st = fillStep(st, 'abilities', { role, traits: traitsOf(st), rng }).state;
    for (const s of course(st)) {
      const lists = listsOn(st), part = Object.keys(lists).find(p => s.groups.includes(lists[p][0]));
      const l = s.groups.includes('Backgrounds') ? suitBackgrounds(st, o()) : (s.groups.includes('Spheres') ? suitSpheres(st, o()) : (part && s.key === 'powers' ? suitPowers(st, part, o()) : null));
      if (l?.length) { ideas += 1; if (!own(l)) poor.push(`${label} ${s.key}: ${l.map(x => x.why).join('; ')}`); }
    }
  }
  assert.ok(poor.length <= ideas * 0.05, `${poor.length} of ${ideas}: ${poor.join(' | ')}`);
});
test('a mage\u2019s group, a kith and a society reach the Attributes too', () => {
  const at = (sp, who) => { let st = blank(sp); for (const [k, v] of Object.entries(who)) st = choose(st, `${sp}_${k}`, v); return suitAttributes(st, { role: 'soldier' }); };
  assert.ok(own(at('mage', { char_affiliation: 'Akashayana' })));
  assert.ok(own(at('changeling', { char_seeming: 'Wilder', char_kith: 'Boggan' })));
  assert.ok(own(at('mortal', { char_type: 'Sorcerer', char_affiliation: 'Cult of Isis' })));
});
test('two groups of the same game do not get the same ideas', () => {
  const abil = (sp, who) => { let st = blank(sp); for (const [k, v] of Object.entries(who)) st = choose(st, `${sp}_${k}`, v); return suitAbilities(st, { role: 'scholar', traits: traitsOf(st) }).map(x => x.name).join(); };
  assert.notEqual(abil('mage', { char_affiliation: 'Akashayana' }), abil('mage', { char_affiliation: 'Virtual Adepts' }));
  assert.notEqual(abil('changeling', { char_kith: 'Boggan' }), abil('changeling', { char_kith: 'Redcap' }));
});
