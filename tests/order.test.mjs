import test from 'node:test';
import assert from 'node:assert/strict';
import { choose, orderOf, withOrder } from '../assets/js/order.js';
import { computeCreation, nextStep } from '../assets/js/creation.js';
import { guidedSteps } from '../assets/js/steps.js';
const N = null, put = (l) => Object.fromEntries(l.map(([c, a, n]) => [`vampire_abi_${c}_${a}`, n]));
const at = (dots, agreed = '') => ({ splat: 'vampire', inputs: { vampire_agreed: agreed }, health: {}, dots: put(dots) });
const abi = (st) => computeCreation(st).abilities;

test('choosing: the last one fills itself in, a taken one swaps, the same again lets go', () => {
  assert.deepEqual(choose([N, N, N], 1, 0), [N, 0, N]);
  assert.deepEqual(choose([N, 0, N], 0, 1), [1, 0, 2]);
  assert.deepEqual(choose([1, 0, 2], 0, 0), [0, 1, 2]);
  assert.deepEqual(choose([N, 0, N], 0, 0), [0, N, N]);
  assert.deepEqual(choose([0, 1, 2], 0, 0), [N, 1, 2]);
});
test('the order is kept beside what the table agreed to, and nonsense in a file is ignored', () => {
  const st = at([], 'cap:Fortune');
  st.inputs.vampire_agreed = withOrder(st, 'abilities', [1, 0, 2]);
  assert.equal(st.inputs.vampire_agreed, 'cap:Fortune | order:abilities=1,0,2');
  assert.deepEqual(orderOf(st, 'abilities'), [1, 0, 2]);
  assert.deepEqual(orderOf(st, 'attributes'), [N, N, N]);
  st.inputs.vampire_agreed = withOrder(st, 'abilities', [N, N, N]);
  assert.equal(st.inputs.vampire_agreed, 'cap:Fortune');
  for (const bad of ['order:abilities=0,0,0', 'order:abilities=<b>', 'order:abilities=1,2']) assert.deepEqual(orderOf(at([], bad), 'abilities'), [N, N, N]);
});
test('nobody is told how many more before somebody has said nine of what', () => {
  const st = at([[0, 'brawl', 3], [0, 'alertness', 1], [1, 'melee', 2]]);
  assert.equal(abi(st).decided, false);
  const need = guidedSteps(computeCreation(st), { state: st }).find(s => s.key === 'abilities').need;
  assert.doesNotMatch(need, /more|\bof\b \d/); assert.match(need, /Which one gets the most/);
  st.inputs.vampire_agreed = 'order:abilities=1,0,2';
  assert.deepEqual(abi(st).groups.map(g => [g.name, g.spent, g.slot, g.left]), [['Talents', 4, 9, 5], ['Skills', 2, 13, 11], ['Knowledges', 0, 5, 5]]);
  assert.match(guidedSteps(computeCreation(st), { state: st }).find(s => s.key === 'abilities').need, /Skills 2 of 13, Talents 4 of 9, Knowledges 0 of 5/);
});
test('a chosen group with too many says so, and it is not turned round behind the player', () => {
  const st = at([[0, 'brawl', 3], [0, 'alertness', 3], [0, 'athletics', 1]], 'order:abilities=2,0,1');
  const b = abi(st); assert.equal(b.groups[0].slot, 5); assert.equal(b.groups[0].over, 2); assert.equal(b.over, 2);
});
test('dots that leave one order only have settled it', () => {
  const st = at([[0, 'brawl', 3], [0, 'alertness', 3], [0, 'athletics', 3], [0, 'empathy', 1]]);
  assert.deepEqual(abi(st).ranks, [0, N, N]);
  st.dots = { ...st.dots, ...put([[2, 'law', 3], [2, 'occult', 3]]) };
  assert.deepEqual(abi(st).ranks, [0, 2, 1]); assert.equal(abi(st).decided, true);
});
