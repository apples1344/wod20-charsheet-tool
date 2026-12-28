import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { startingLimit } from '../assets/js/starting.js';
import { fillStep, takeBack } from '../assets/js/fill.js';
import { QUICK_ROLES } from '../assets/js/quickstart.js';
import { computeCreation } from '../assets/js/creation.js';
import { startingDots, follow } from '../assets/js/identity.js';

let seed = 1;
const rng = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const WHO = {
  mortal: [{}, { mortal_char_type: 'Ordinary' }, { mortal_char_type: 'Psychic' }, { mortal_char_type: 'True Faith' }],
  vampire: [{ vampire_char_clan: 'Brujah', vampire_char_gen: '13th' }, { vampire_char_clan: 'Nosferatu' }, { vampire_char_clan: 'Caitiff' }],
  werewolf: [{ werewolf_char_breed: 'Homid', werewolf_char_auspice: 'Ahroun', werewolf_char_tribe: 'Silver Fangs' }, { werewolf_char_breed: 'Lupus', werewolf_char_auspice: 'Theurge', werewolf_char_tribe: 'Red Talons' }],
  mage: [{ mage_char_affiliation: 'Verbena' }], changeling: [{ changeling_char_seeming: 'Wilder', changeling_char_kith: 'Pooka' }], wraith: [{}]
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
  Object.assign(st.dots, startingDots(st));
  return st;
}
const traitsOf = (st) => Object.keys(st.dots).filter(k => /_(attr|abi|adv)_|_dots$/.test(k)).map(id => ({ id, val: st.dots[id], name: st.inputs[id.replace(/_dots$/, '_name')] ?? id.replace(/^.*_(abi|adv)_\d_/, '').replace(/^.*_attr_/, '').replace(/_dots$/, '') })).filter(t => t.name);
const step = (st, key, role = '') => { const f = fillStep(st, key, { role, traits: traitsOf(st), rng }); Object.assign(f.state.dots, follow(st, f.state)); return f; };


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
      for (const key of ['attributes', 'abilities', 'powers']) st = step(st, key, role).state;
      let c = computeCreation(st);
      const label = `${sp} ${role} ${n}`;
      assert.equal(c.attributes.left + c.attributes.over, 0, `${label} attributes`);
      assert.equal(c.abilities.left + c.abilities.over + c.abilities.aboveThree, 0, `${label} abilities`);
      assert.equal(c.freebies.used, 0, `${label} nothing spent ${JSON.stringify(c.freebies.parts)}`);
      for (const t of c.traits) if (!['Gifts', 'Numina', 'True Faith', 'Arcanoi', 'Passions', 'Fetters'].includes(t.label) && !(sp === 'wraith' || (who.vampire_char_clan === 'Caitiff' && t.label === 'Disciplines'))) assert.equal(t.left, 0, `${label} ${t.label}`);
      st = step(st, 'freebies', role).state;
      c = computeCreation(st);
      assert.equal(c.freebies.left, 0, `${label} freebies ${JSON.stringify(c.freebies.parts)}`);
      assert.equal(c.highSphere, '', label);
      for (const [k, v] of Object.entries(start.dots)) assert.ok(st.dots[k] >= v, `${label} lowered ${k}`);
      for (const [k, v] of Object.entries(st.dots)) if (/_(attr|abi|adv)_/.test(k)) assert.ok(v <= 5, `${label} ${k} ${v}`);
      if (/Nosferatu/.test(who.vampire_char_clan || '')) assert.equal(st.dots.vampire_attr_app, 0);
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
