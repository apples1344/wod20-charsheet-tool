import test from 'node:test';
import assert from 'node:assert/strict';
import { situationsFor, situationTotal, pressSituation, withSituation, speeds, lifts, fallDamage, castingReach, rankNumber, rankCalm, CASTING_CHANGES } from '../assets/js/situation.js';

const t = (s, on) => { const r = situationTotal(s, on); return [r.diff, r.dice]; };
test('each game keeps its own numbers', () => {
  assert.deepEqual(t('vampire', { back: 1 }), [0, 2]); // V20 p.274: dice
  for (const s of ['werewolf', 'mage']) assert.deepEqual(t(s, { back: 1 }), [-2, 0]); // W20 p.297, M20 p.448: difficulty
  assert.deepEqual(t('vampire', { held: 1 }), [0, 2]);
  assert.deepEqual(t('changeling', { held: 1 }), [-2, 0]);
  assert.deepEqual(t('mage', { wall: 1, aim: 3, more: 2 }), [4, 3]);
  assert.equal(situationsFor('wraith'), null);
});
test('a lent rule never names the game’s own book', () => {
  const own = { mortal: 'V20', vampire: 'V20', werewolf: 'W20', mage: 'M20', changeling: 'C20' };
  for (const [s, b] of Object.entries(own)) for (const x of Object.values(situationsFor(s)).flat()) assert.notEqual(x.from, b, `${s} ${x.key}`);
  for (const s of Object.keys(own)) { const k = Object.values(situationsFor(s)).flat().map(x => x.key); assert.equal(new Set(k).size, k.length); }
});
test('pressing: counts up, wraps to off, and one kind of cover at a time', () => {
  let on = pressSituation('mage', {}, 'wall');
  on = pressSituation('mage', on, 'head');
  assert.deepEqual(on, { head: 1 });
  let n = {}; for (let i = 0; i < 4; i++) n = pressSituation('vampire', n, 'more');
  assert.equal(n.more, 4); assert.deepEqual(pressSituation('vampire', n, 'more'), {});
  assert.equal(withSituation(9, 3), 10); assert.equal(withSituation(3, -2), 2);
});
test('moving, lifting, falling', () => {
  assert.match(speeds(3), /walk 7, jog 15, run 29/);
  assert.match(speeds(3, { form: 'lupus' }), /walk 14, jog 30, run 58/);
  assert.match(speeds(3, { hurt: 2 }), /run 14 while injured/);
  assert.match(speeds(3, { hurt: 3 }), /Too hurt to run/);
  assert.match(speeds(3, { hurt: 5 }), /crawl/);
  assert.equal(lifts(4), 180);
  assert.deepEqual(fallDamage(10), { dice: 3, type: 'bashing' });
  assert.deepEqual(fallDamage(90), { dice: 10, type: 'lethal' });
  assert.equal(fallDamage(2).dice, 0);
});
test('magick and Rank', () => {
  assert.match(castingReach(3), /6 levels.*one day/);
  assert.match(castingReach(1), /no damage.*one turn/);
  assert.match(castingReach(7), /14 levels/);
  assert.equal(castingReach(0), '');
  assert.ok(CASTING_CHANGES.every(([, by]) => by && Math.abs(by) <= 3));
  assert.deepEqual([rankNumber('Adren'), rankNumber('3'), rankNumber('Athro (4)'), rankNumber('')], [3, 3, 4, 0]);
  assert.deepEqual(rankCalm(3), { harder: 1, needs: 4 });
  assert.deepEqual(rankCalm(5), { harder: 2, needs: 5 });
});
