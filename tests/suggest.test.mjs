// "Suits you": ideas are allowed, have a reason, and stay quiet when there is none.
import test from 'node:test';
import assert from 'node:assert/strict';
import { suitAttributes, suitAbilities, suitBackgrounds, suitPowers, suitGifts, suitSpheres, suitRealms, suitSocieties, suitPractices, suitMerits, meritList, jobOf, kindOf, lean, BACKGROUNDS, GHOSTS } from '../assets/js/suggest.js';
import { choices, LISTS } from '../assets/js/lists.js';
import { QUICK_ROLES } from '../assets/js/quickstart.js';
import { FELLOWSHIPS } from '../assets/js/starters.js';
import { backgroundNote } from '../assets/js/course.js';
import { PATHS, PHENOMENA } from '../assets/js/human.js';

const A = { str: 1, dex: 1, sta: 1, cha: 1, man: 1, app: 1, per: 1, int: 1, wit: 1 };
const make = (sp, { attrs = {}, dots = {}, inputs = {} } = {}) => ({
  splat: sp, health: {}, inputs: { ...Object.fromEntries([0, 1].flatMap(p => [0, 1, 2, 3, 4].map(i => [`${sp}_adv_${p}_${i}_name`, '']))), ...Object.fromEntries(Object.entries(inputs).map(([k, v]) => [`${sp}_${k}`, v])) },
  dots: { ...Object.fromEntries([0, 1].flatMap(p => [0, 1, 2, 3, 4].map(i => [`${sp}_adv_${p}_${i}_dots`, 0]))), ...Object.fromEntries(Object.entries({ ...A, ...attrs }).map(([k, v]) => [`${sp}_attr_${k}`, v])), ...Object.fromEntries(Object.entries(dots).map(([k, v]) => [`${sp}_${k}`, v])) }
});
const names = (l) => l.map(x => x.name);

test('a Ventrue good at Manipulation and Intimidation is told about Dominate, and why', () => {
  const st = make('vampire', { inputs: { char_clan: 'Ventrue' }, attrs: { man: 4 }, dots: { abi_0_intimidation: 3 } });
  const [first, ...rest] = suitPowers(st, 'adv_0');
  assert.equal(first.name, 'Dominate');
  assert.equal(first.why, 'you are good at Manipulation and Intimidation');
  assert.equal(rest.length, 0, 'three to choose from, so one idea');
});
test('a Discipline from outside the clan is never an idea for starting dots', () => {
  const st = make('vampire', { inputs: { char_clan: 'Brujah' }, attrs: { man: 5, cha: 4, str: 4 }, dots: { abi_0_intimidation: 3, abi_0_brawl: 3 } });
  assert.ok(suitPowers(st, 'adv_0').every(x => ['Celerity', 'Potence', 'Presence'].includes(x.name)));
});
test('no reason, no idea', () => {
  assert.deepEqual(suitPowers(make('vampire', { inputs: { char_clan: 'Ventrue' } }), 'adv_0'), []);
  assert.deepEqual(suitAttributes(make('changeling')), []);
  assert.deepEqual(suitAbilities(make('mage'), { traits: [] }), []);
  assert.equal(kindOf(make('mortal')), null);
  assert.equal(lean(make('mortal'), undefined), null);
});
test('the concept comes first, then what was picked, and both say so', () => {
  const nurse = make('mortal', { inputs: { char_concept: 'Night nurse' } });
  assert.equal(jobOf(nurse).role, 'healer');
  assert.equal(kindOf(nurse).why, 'fits a nurse');
  const both = kindOf(nurse, 'artist');
  assert.deepEqual(both.keys, ['healer', 'artist']);
  assert.equal(both.whyOf('artist'), 'you picked Art');
  assert.equal(kindOf(make('mortal', { inputs: { char_concept: 'Zxcv of the Deep' } }), 'artist').why, 'you picked Art');
});
test('Backgrounds: what a tribe can\u2019t or shouldn\u2019t have is left out, what it needs comes first', () => {
  for (const tribe of ['Silver Fangs', 'Bone Gnawers', 'Red Talons', 'Glass Walkers', 'Wendigo']) for (const r of QUICK_ROLES) {
    const st = make('werewolf', { inputs: { char_tribe: tribe, char_breed: 'Homid', char_auspice: 'Ahroun' } }), l = suitBackgrounds(st, { role: r.key });
    for (const x of l) assert.doesNotMatch(backgroundNote(st, x.name), /not for|discouraged|only/, `${tribe} ${x.name}`);
    if (tribe === 'Silver Fangs') assert.equal(l[0].name, 'Pure Breed');
  }
});
test('Paths: from the society where there is one, and never "you are good at": the dice don\u2019t care', () => {
  const st = make('mortal', { inputs: { char_type: 'Sorcerer', char_affiliation: 'Cult of Isis', char_concept: 'Nurse' }, attrs: { cha: 4 } });
  const l = suitPowers(st, 'adv_0');
  assert.equal(l[0].name, 'Healing');
  assert.ok(l.every(x => /society/.test(x.why)));
  st.inputs.mortal_char_affiliation = 'Unaligned';
  assert.ok(suitPowers(st, 'adv_0').every(x => x.why === 'fits a nurse'));
});
test('somebody with two powers sees both ways on: make one stronger, or start another', () => {
  const st = make('vampire', { inputs: { char_clan: 'Ventrue', adv_0_0_name: 'Dominate', adv_0_1_name: 'Presence' }, dots: { adv_0_0_dots: 1, adv_0_1_dots: 1 }, attrs: { sta: 5 } });
  const l = suitPowers(st, 'adv_0');
  assert.deepEqual(names(l), ['Dominate', 'Fortitude', 'Presence']);
  assert.match(l[0].why, /opens its next power/);
  assert.match(l[1].why, /^new for you: /);
  assert.ok(!l.some(x => /beats/.test(x.why)));
});
test('societies are ranked by what they cast with', () => {
  const st = make('mortal', { inputs: { char_type: 'Sorcerer' }, attrs: { cha: 4, per: 4, wit: 4 } }), l = suitSocieties(st);
  assert.equal(l.length, 3);
  for (const x of l) assert.ok(FELLOWSHIPS.find(f => f[0] === x.name)[2].some(a => ['Charisma', 'Perception', 'Wits'].includes(a)));
  assert.equal(l[0].name, 'The Silver Portal');
});
test('a practice with a long list in the book gets no extra points, and at most three are named', () => {
  const st = make('mortal', { inputs: { char_type: 'Sorcerer' }, dots: { abi_2_medicine: 3, abi_2_occult: 3, abi_1_crafts: 2, abi_1_survival: 2 } }), l = suitPractices(st);
  assert.ok(l.length <= 3 && l.length > 0);
  assert.ok(l.every(x => (x.why.match(/Medicine|Occult|Crafts|Survival/g) || []).length === 2), JSON.stringify(l));
  assert.match(l[0].why, /^uses your /);
});
test('Gifts say which trait helps; Affinity Spheres and a kith\u2019s Realm come first', () => {
  const wolf = make('werewolf', { attrs: { per: 4 }, dots: { 'abi_2_occult': 2 } });
  assert.deepEqual(suitGifts(wolf, ['Sense Wyrm', 'Spirit Speech', 'Umbral Tether']), { 'Sense Wyrm': 'you are good at Perception and Occult' });
  const mage = make('mage', { inputs: { char_affiliation: 'Verbena' }, dots: { arete_dots: 3, wp_dots: 5, adv_0_life: 0, adv_0_forces: 0, adv_0_mind: 0, adv_0_prime: 0 } });
  assert.match(suitSpheres(mage, { role: 'healer' })[0].name, /Life|Forces/);
  const troll = make('changeling', { inputs: { char_kith: 'Eshu', char_seeming: 'Wilder' }, dots: { adv_2_scene: 0, adv_2_actor: 0, adv_2_prop: 0 } });
  assert.equal(suitRealms(troll, { role: 'sneak' })[0].name, 'Scene');
});
test('every name the tables hold is on the site\u2019s own lists', () => {
  const plain = (s) => s.toLowerCase().replace(/[^a-z]/g, ''), offered = (sp, kind, inputs = {}) => { const part = Object.keys(LISTS[sp]).find(p => LISTS[sp][p][0] === kind); return choices(make(sp, { inputs }), part).flatMap(g => g.items.map(i => plain(i.name))); };
  const backs = ['mortal', 'vampire', 'werewolf', 'mage', 'changeling', 'wraith'].flatMap(sp => offered(sp, 'Backgrounds'));
  for (const l of Object.values(BACKGROUNDS)) for (const n of l) assert.ok(backs.includes(plain(n)), n);
  for (const l of Object.values(GHOSTS)) for (const n of l) assert.ok(offered('wraith', 'Arcanoi').includes(plain(n)), n);
  for (const r of QUICK_ROLES) {
    const sorcerer = suitPowers(make('mortal', { inputs: { char_type: 'Sorcerer', char_affiliation: 'Unaligned' } }), 'adv_0', { role: r.key }), psychic = suitPowers(make('mortal', { inputs: { char_type: 'Psychic' }, dots: { wp_dots: 5 } }), 'adv_0', { role: r.key }), fae = suitPowers(make('changeling'), 'adv_1', { role: r.key });
    assert.ok(sorcerer.length >= 2 && sorcerer.every(x => PATHS.some(p => p[0] === x.name)), `${r.key} Paths ${names(sorcerer)}`);
    assert.ok(psychic.length >= 2 && psychic.every(x => PHENOMENA.some(p => p[0] === x.name)), `${r.key} Phenomena ${names(psychic)}`);
    assert.ok(fae.length >= 2, `${r.key} Arts ${names(fae)}`);
  }
});
test('Merits build on a real strength, stay affordable, and Flaws stop at seven points', () => {
  const st = make('vampire', { inputs: { char_clan: 'Toreador' }, attrs: { cha: 5 }, dots: { abi_1_performance: 3 } }), l = suitMerits(st, { role: 'artist' });
  assert.ok(names(l).includes('Enchanting Voice'));
  assert.equal(l.filter(x => x.flaw).length, 1);
  Object.assign(st.inputs, { vampire_flaw_0_name: 'Hunted', vampire_flaw_0_cost: '4', vampire_flaw_1_name: 'Lame', vampire_flaw_1_cost: '3' });
  assert.equal(suitMerits(st, { role: 'artist' }).filter(x => x.flaw).length, 0);
  assert.deepEqual(suitMerits(make('wraith'), { role: 'artist' }), []);
  for (const t of Object.values(meritList())) for (const rows of Object.values(t)) for (const m of rows) assert.ok(m.cost >= 1 && m.page > 0 && m.tags.length, m.name);
});
test('Technocratic Backgrounds: offered to a sorcerer of the Union, not to others', () => {
  const st = make('mortal', { inputs: { char_type: 'Sorcerer' } });
  assert.equal(backgroundNote(st, 'Requisitions'), 'if you serve the Technocracy');
  st.inputs.mortal_char_affiliation = 'Technocratic Union';
  assert.equal(backgroundNote(st, 'Requisitions'), '');
  st.inputs.mortal_char_affiliation = 'Cult of Isis';
  assert.equal(backgroundNote(st, 'Requisitions'), 'Technocracy only');
  assert.ok(choices(st, 'adv_1')[0].items.some(i => i.name === 'Secret Weapons'));
});
