import test from 'node:test';
import assert from 'node:assert/strict';
import { computeCreation } from '../assets/js/creation.js';
import { faithDots, faithRoll, pathRoll, psychicRoll, psychicCap, PATHS, PHENOMENA } from '../assets/js/human.js';
import { soakPool, damageAfterSoak, markDamage, nextHealing, startingPools } from '../assets/js/tools.js';

const mortal = (type, dots = {}, inputs = {}) => ({ splat: 'mortal', inputs: { mortal_char_type: type, ...inputs }, dots });

test('Human types use their own creation numbers', () => {
  assert.deepEqual(computeCreation(mortal('Ordinary')).abilities.priorities, [13, 9, 5]);
  const s = computeCreation(mortal('Sorcerer'));
  assert.deepEqual(s.abilities.priorities, [11, 7, 4]);
  assert.equal(s.traits.find(t => t.label === 'Numina').limit, 5);
  assert.equal(s.traits.some(t => t.label === 'Virtues'), false);
  assert.equal(startingPools(mortal('Psychic')).options[0].dots.mortal_wp_dots, 5);
});

test('True Faith: 7 Freebies for one dot, the rest from the Storyteller, +1 Willpower each', () => {
  const v = { 'mortal_adv_2_conscience': 4, 'mortal_adv_2_self-control': 3, 'mortal_adv_2_courage': 3, mortal_wp_dots: 4, mortal_humanity_dots: 7 };
  const one = computeCreation(mortal('True Faith', { ...v, mortal_faith_dots: 1 }));
  assert.equal(one.freebies.used, 7);
  assert.equal(one.xp.beyond, false);
  const three = computeCreation(mortal('True Faith', { ...v, mortal_wp_dots: 6, mortal_faith_dots: 3 }));
  assert.deepEqual(three.xp.storyteller, [{ label: 'True Faith', dots: 2 }]);
  assert.equal(three.xp.total, 0);
  // older sheets kept it in a Numina row, sometimes in both places: count it once
  const old = mortal('', { mortal_adv_0_0_dots: 1, mortal_faith_dots: 1 }, { mortal_adv_0_0_name: 'True Faith' });
  assert.equal(faithDots(old), 1);
  assert.equal(computeCreation(old).freebies.parts.reduce((s, p) => s + p.pts, 0), 7);
});

test('rolls', () => {
  assert.deepEqual(faithRoll('repel', 2, 8), { pool: 2, difficulty: 8 });
  assert.deepEqual(faithRoll('resist', 2, 8), { pool: 2, difficulty: 7 });
  assert.deepEqual(pathRoll({ attribute: 4, ability: 3, level: 2 }), { pool: 7, difficulty: 6 });
  assert.deepEqual(psychicRoll({ willpower: 6, level: 3 }), { pool: 6, difficulty: 6 });
  assert.equal(psychicCap(7), 3);
  assert.equal(PATHS.length, 21);
  assert.equal(PHENOMENA.length, 22);
});

const body = (splat, inputs = {}, extra = {}) => ({ splat, inputs: { [`${splat}_armor_rating`]: '2', ...inputs }, dots: { [`${splat}_attr_sta`]: 3, ...extra.dots }, werewolfForm: extra.form });

test('soak by game line', () => {
  for (const sp of ['mortal', 'mage']) {
    assert.equal(soakPool(body(sp), 'bashing').pool, 5);
    assert.equal(soakPool(body(sp), 'lethal').pool, 2);
  }
  const v = body('vampire', { vampire_adv_0_0_name: 'Fortitude' }, { dots: { vampire_adv_0_0_dots: 2 } });
  assert.equal(soakPool(v, 'lethal').pool, 7);
  assert.equal(soakPool(v, 'aggravated').pool, 4);
  assert.equal(soakPool(v, 'aggravated', true).pool, 2);
  const w = (form) => body('werewolf', { werewolf_char_breed: 'Homid' }, { form });
  assert.equal(soakPool(w('homid'), 'lethal').pool, 2);
  assert.equal(soakPool(w('crinos'), 'aggravated').pool, 8);
  assert.equal(soakPool(w('crinos'), 'aggravated', true).pool, 0);
  assert.equal(soakPool(body('changeling'), 'lethal').pool, 2);
  assert.equal(soakPool(body('changeling'), 'lethal', true).pool, 5);
  assert.equal(soakPool(body('wraith'), 'bashing'), null);
});

test('marking and healing', () => {
  assert.equal(damageAfterSoak('vampire', 'bashing', 6, 1), 2);
  assert.equal(damageAfterSoak('mortal', 'bashing', 6, 1), 5);
  const e = Array(7).fill('empty');
  const m = markDamage('mortal', ['bashing', ...e.slice(1)], 'lethal', 2);
  assert.deepEqual(m.boxes.slice(0, 4), ['lethal', 'lethal', 'bashing', 'empty']);
  const full = Array(7).fill('bashing');
  assert.equal(markDamage('mortal', full, 'bashing', 2).boxes.filter(b => b === 'lethal').length, 2);
  assert.equal(markDamage('vampire', full, 'bashing', 1).status, 'Torpor');
  assert.equal(markDamage('vampire', full, 'aggravated', 1).status, 'Final Death');
  assert.match(markDamage('mage', full, 'lethal', 1).status, /death/);
  const h = nextHealing('mortal', m.boxes);
  assert.deepEqual([h.level, h.type, h.time], ['Injured', 'bashing', '1 hour']);
  assert.equal(nextHealing('mortal', h.boxes).time, '3 days');
  assert.equal(nextHealing('mortal', e), null);
  assert.match(nextHealing('werewolf', m.boxes).time, /1 turn/);
  assert.equal(nextHealing('werewolf', m.boxes, { human: true }).time, '1 hour');
});
