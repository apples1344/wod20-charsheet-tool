import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { startingLimit } from '../assets/js/starting.js';
import { fillStep, takeBack } from '../assets/js/fill.js';
import { QUICK_ROLES } from '../assets/js/quickstart.js';
import { computeCreation } from '../assets/js/creation.js';
import { startingDots, follow } from '../assets/js/identity.js';
import { IDENTITY } from '../assets/js/identity.js';
import { LISTS, choices } from '../assets/js/lists.js';
import { wordsFor, askFor } from '../assets/js/words.js';
import { course, courseGaps, advice } from '../assets/js/course.js';

let seed = 1;
const rng = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const WHO = {
  mortal: [{}, { mortal_char_type: 'Ordinary' }, { mortal_char_type: 'Psychic' }, { mortal_char_type: 'Sorcerer' }, { mortal_char_type: 'True Faith' }],
  vampire: [{ vampire_char_clan: 'Brujah', vampire_char_gen: '13th' }, { vampire_char_clan: 'Nosferatu' }, { vampire_char_clan: 'Caitiff' }],
  werewolf: [{ werewolf_char_breed: 'Homid', werewolf_char_auspice: 'Ahroun', werewolf_char_tribe: 'Silver Fangs' }, { werewolf_char_breed: 'Lupus', werewolf_char_auspice: 'Theurge', werewolf_char_tribe: 'Red Talons' }, { werewolf_char_breed: 'Metis', werewolf_char_auspice: 'Ragabash', werewolf_char_tribe: 'Glass Walkers' }],
  mage: [{ mage_char_affiliation: 'Verbena' }, { mage_char_affiliation: 'Order of Hermes' }, { mage_char_affiliation: 'Hollow Ones' }], changeling: [{ changeling_char_seeming: 'Wilder', changeling_char_kith: 'Pooka' }, { changeling_char_seeming: 'Grump', changeling_char_kith: 'Autumn Sidhe' }], wraith: [{}]
};
/** A blank sheet with the ids of the page. */
function blank(sp, inputs = {}) {
  const at = html.indexOf(`id="splat-${sp}"`), end = html.indexOf('class="splat-container"', at + 80);
  const part = html.slice(at, end < 0 ? undefined : end);
  const st = { splat: sp, inputs: {}, dots: {}, dynCounts: {} };
  for (const m of part.matchAll(new RegExp(`data-id="(${sp}_[^"]+)"`, 'g'))) st.dots[m[1]] = 0;
  for (const k of Object.keys(st.dots)) { if (/_adv_\d_\d+_dots$/.test(k)) st.inputs[k.replace(/_dots$/, '_name')] = ''; if (/_attr_/.test(k)) st.dots[k] = 1; }
  Object.assign(st.inputs, inputs);
  if (/Nosferatu/.test(inputs.vampire_char_clan || '')) st.dots.vampire_attr_app = 0;
  Object.assign(st.dots, startingDots(st), follow({ ...st, inputs: {} }, st));
  return st;
}
const traitsOf = (st) => Object.keys(st.dots).filter(k => /_(attr|abi|adv)_|_dots$/.test(k)).map(id => ({ id, val: st.dots[id], name: st.inputs[id.replace(/_dots$/, '_name')] ?? id.replace(/^.*_(abi|adv)_\d_/, '').replace(/^.*_attr_/, '').replace(/_dots$/, '') })).filter(t => t.name);
const step = (st, key, role = '', groups) => { const f = fillStep(st, key, { role, traits: traitsOf(st), rng, ...(groups ? { groups } : {}) }); Object.assign(f.state.dots, follow(st, f.state)); return f; };


test('a fourth Ability dot does not use a starting dot as well', () => {
  const st = blank('vampire');
  st.dots.vampire_abi_0_brawl = 3;
  const a = computeCreation(st);
  st.dots.vampire_abi_0_brawl = 5;
  const b = computeCreation(st);
  assert.equal(b.abilities.left, a.abilities.left);
  assert.equal(b.freebies.used - a.freebies.used, 4);
});
test('starting dots stop at 3 for an Ability, and when a group is full', () => {
  const st = blank('vampire');
  assert.deepEqual(startingLimit(st, 'vampire_abi_0_brawl', 3), { to: 3, note: '' });
  const four = startingLimit(st, 'vampire_abi_0_brawl', 5);
  assert.equal(four.to, 3); assert.match(four.note, /3 is the most/);
  Object.assign(st.dots, { vampire_attr_str: 5, vampire_attr_dex: 4 }); // 7 placed: the biggest group is full
  const full = startingLimit(st, 'vampire_attr_sta', 3);
  assert.equal(full.to, 1); assert.match(full.note, /Physical dots are all placed/);
  assert.equal(startingLimit(st, 'vampire_attr_cha', 5).to, 5);
  Object.assign(st.dots, { vampire_attr_cha: 5 });
  assert.equal(startingLimit(st, 'vampire_attr_man', 5).to, 2); // second group: 5
  assert.equal(startingLimit(st, 'vampire_attr_str', 2).to, 2); // lowering is always fine
  const w = blank('werewolf', { werewolf_adv_1_0_name: 'x' });
  assert.equal(startingLimit(w, 'werewolf_adv_1_0_dots', 3, 'x').to, 1);
  const m = blank('mortal', { mortal_char_type: 'Ordinary' });
  assert.match(startingLimit(m, 'mortal_adv_0_0_dots', 1, 'x').note, /Freebie Points/);
});
for (const [sp, whos] of Object.entries(WHO)) for (const who of whos) {
  test(`fill the rest: ${sp} ${Object.values(who).join(' ')}`, () => {
    for (const role of ['', ...QUICK_ROLES.map(r => r.key)]) for (let n = 0; n < 6; n += 1) {
      let st = blank(sp, who);
      const mine = { [`${sp}_attr_dex`]: 4, [`${sp}_abi_1_firearms`]: 3 };
      if (n % 2) for (const [k, v] of Object.entries(mine)) if (k in st.dots) st.dots[k] = v;
      const start = structuredClone(st);
      st = step(step(st, 'attributes', role).state, 'abilities', role).state;
      for (const s of course(st)) st = step(st, s.key, role, s.groups).state;
      let c = computeCreation(st);
      const label = `${sp} ${role} ${n}`;
      assert.equal(c.attributes.left + c.attributes.over, 0, `${label} attributes`);
      assert.equal(c.abilities.left + c.abilities.over + c.abilities.aboveThree, 0, `${label} abilities`);
      assert.equal(c.freebies.used, 0, `${label} nothing spent ${JSON.stringify(c.freebies.parts)}`);
      for (const t of c.traits) if (!['Gifts', 'Numina', 'True Faith', 'Arcanoi', 'Passions', 'Fetters'].includes(t.label) && !(sp === 'wraith' || (who.vampire_char_clan === 'Caitiff' && t.label === 'Disciplines'))) assert.equal(t.left, 0, `${label} ${t.label}`);
      const gaps = Object.fromEntries(Object.entries(courseGaps(st, c)).filter(([k]) => !['focus', 'renown', 'birthright', 'freebies'].includes(k) && who.mortal_char_type !== 'Sorcerer'));
      assert.deepEqual(gaps, {}, label);
      st = step(st, 'freebies', role).state;
      c = computeCreation(st);
      assert.equal(c.freebies.left, 0, `${label} freebies ${JSON.stringify(c.freebies.parts)}`);
      assert.equal(c.highSphere, '', label);
      if (who.mortal_char_type === 'True Faith') assert.equal(st.dots.mortal_faith_dots, 1, label);
      for (const [k, v] of Object.entries(start.dots)) assert.ok(st.dots[k] >= v, `${label} lowered ${k}`);
      for (const [k, v] of Object.entries(st.dots)) if (/_(attr|abi|adv)_/.test(k)) assert.ok(v <= 5, `${label} ${k} ${v}`);
      if (/Nosferatu/.test(who.vampire_char_clan || '')) assert.equal(st.dots.vampire_attr_app, 0);
      if (!(n % 2)) assert.ok(!Object.entries(st.dots).some(([k, v]) => /_(attr|abi)_/.test(k) && v >= 5 && !/_app$/.test(k)), `${label} made a legend`);
    }
  });
}
test('taking a fill back leaves what the player changed since', () => {
  const st = blank('vampire', { vampire_char_clan: 'Tremere' });
  const f = step(st, 'attributes', 'scholar');
  const now = structuredClone(f.state);
  now.dots.vampire_attr_int += 1;
  const back = takeBack(now, { before: st, after: f.state });
  assert.equal(back.dots.vampire_attr_int, now.dots.vampire_attr_int);
  assert.equal(back.dots.vampire_attr_wit, st.dots.vampire_attr_wit);
});

test('each game goes in its own order, and a power never comes before what limits it', () => {
  const keys = (sp, who) => course(blank(sp, who)).map(s => s.key);
  assert.deepEqual(keys('mortal', { mortal_char_type: 'Psychic' }), ['backgrounds', 'willpower', 'powers']);
  assert.deepEqual(keys('mortal', { mortal_char_type: 'Sorcerer' }), ['backgrounds', 'powers']);
  assert.deepEqual(keys('mortal', { mortal_char_type: 'Ordinary' }), ['backgrounds', 'virtues']);
  assert.deepEqual(keys('vampire'), ['disciplines', 'backgrounds', 'virtues']);
  assert.deepEqual(keys('werewolf'), ['backgrounds', 'powers', 'renown']);
  assert.deepEqual(keys('mage'), ['backgrounds', 'focus', 'powers']);
  assert.equal(course(blank('mage')).at(-1).stepper.id, 'mage_arete_dots');
  for (const [sp, whos] of Object.entries(WHO)) for (const who of whos) for (const s of course(blank(sp, who))) assert.ok(s.rule.length > 20 && s.rule.length < 330 && !/undefined|NaN/.test(s.rule), s.rule);
});
test('the limits of each book', () => {
  const to = (st, id, n, name) => startingLimit(st, id, n, name).to;
  const psy = blank('mortal', { mortal_char_type: 'Psychic' });
  assert.equal(psy.dots.mortal_wp_dots, 5);
  assert.equal(to(psy, 'mortal_adv_0_0_dots', 5, 'Telepathy'), 2);
  psy.dots.mortal_wp_dots = 6;
  assert.equal(to(psy, 'mortal_adv_0_0_dots', 5, 'Telepathy'), 3);
  const sor = blank('mortal', { mortal_char_type: 'Sorcerer' });
  assert.equal(to(sor, 'mortal_adv_0_0_dots', 5, 'Fortune'), 1); // its Ability comes first
  assert.match(startingLimit(sor, 'mortal_adv_0_0_dots', 5, 'Fortune').note, /choose the Ability/);
  Object.assign(sor.dots, { mortal_abi_2_occult: 1, mortal_abi_0_athletics: 3 });
  assert.equal(to(sor, 'mortal_adv_0_0_dots', 5, 'Fortune (Occult)'), 1); // the best Ability does not matter, the chosen one does
  assert.equal(to(sor, 'mortal_adv_0_0_dots', 5, 'Fortune (Athletics)'), 3);
  const v = blank('vampire', { vampire_char_clan: 'Brujah' });
  assert.equal(to(v, 'vampire_adv_0_0_dots', 3, 'Celerity'), 3);
  assert.equal(to(v, 'vampire_adv_0_0_dots', 3, 'Dominate'), 0);
  assert.equal(to(blank('vampire', { vampire_char_clan: 'Nosferatu' }), 'vampire_attr_app', 2), 0);
  const w = blank('werewolf', { werewolf_char_breed: 'Homid', werewolf_char_auspice: 'Galliard', werewolf_char_tribe: 'Bone Gnawers' });
  assert.equal(to(w, 'werewolf_adv_0_0_dots', 2, 'Pure Breed'), 0);
  assert.deepEqual([w.dots.werewolf_glory_dots, w.dots.werewolf_honor_dots, w.dots.werewolf_wisdom_dots, w.dots.werewolf_glory_sq], [2, 0, 1, 0]);
  const m = blank('mage', { mage_char_affiliation: 'Verbena' });
  assert.equal(to(m, 'mage_adv_0_life', 3), 1);
  m.dots.mage_arete_dots = 2;
  assert.equal(to(m, 'mage_adv_0_life', 3), 2);
  m.dots.mage_adv_0_mind = 1;
  assert.match(courseGaps(m, computeCreation(m)).powers.join(), /Life or Forces/);
});
test('kith and clan dots are free and follow the choice', () => {
  const s = blank('changeling', { changeling_char_seeming: 'Wilder', changeling_char_kith: 'Arcadian Sidhe' });
  assert.equal(s.dots.changeling_attr_app, 3);
  assert.equal(computeCreation(s).attributes.spent, 0);
  const next = { ...s, inputs: { ...s.inputs, changeling_char_kith: 'Satyr' } }, f = follow(s, next);
  assert.equal(f.changeling_attr_app, 1);
  assert.equal(f.changeling_attr_sta, 2);
  const v = blank('vampire', { vampire_char_clan: 'Brujah' });
  assert.equal(v.dots['vampire_adv_2_courage'], 1);
  assert.equal(follow(v, { ...v, inputs: { ...v.inputs, vampire_char_clan: 'Nosferatu' } }).vampire_attr_app, 0);
});

test('the Storyteller can change two starting numbers, and extra rituals cost 3', () => {
  const v = blank('vampire', { vampire_char_clan: 'Brujah', vampire_table: 'inhuman' });
  assert.deepEqual(computeCreation(v).traits.map(t => t.limit), [4, 0, 10]);
  const h = blank('mortal', { mortal_char_type: 'Ordinary', mortal_table: 'expert' });
  assert.deepEqual(computeCreation(h).attributes.priorities, [7, 5, 3]);
  const s = blank('mortal', { mortal_char_type: 'Sorcerer', mortal_adv_0_0_name: 'Fortune (Occult)', mortal_rituals: 'a\nb\nc' });
  Object.assign(s.dots, { mortal_abi_2_occult: 3, mortal_adv_0_0_dots: 2 });
  assert.equal(computeCreation(s).freebies.used, 3);
});
test('advice is short, never more than three, and silent on a blank sheet', () => {
  assert.deepEqual(advice(blank('vampire'), computeCreation(blank('vampire'))), []);
  const v = blank('vampire', { vampire_char_clan: 'Brujah' });
  Object.assign(v.dots, { vampire_attr_str: 4, vampire_abi_0_brawl: 3 });
  const a = advice(v, computeCreation(v));
  assert.ok(a.length > 0 && a.length <= 3 && /Willpower 1/.test(a[0]), a.join('|'));
});
test('every choice has a plain line of its own', () => {
  for (const [sp, fields] of Object.entries(IDENTITY)) for (const f of fields) if (f.key !== 'char_gen') for (const [v] of f.options) assert.ok(wordsFor(f.key, v), `${sp} ${v}`);
  for (const [sp, parts] of Object.entries(LISTS)) for (const [part, [kind]] of Object.entries(parts)) for (const g of choices({ splat: sp, inputs: {}, dots: {} }, part)) for (const i of g.items) assert.ok(wordsFor(kind, i.name), `${kind} ${i.name}`);
  for (const sp of Object.keys(WHO)) for (const s of ['concept', 'attributes', 'freebies', 'review', ...course(blank(sp)).map(x => x.key)]) assert.match(askFor(s, sp), /\?$|character$/, `${sp} ${s}`);
});
