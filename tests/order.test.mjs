/** The turn order: the rules one by one, then thousands of random fights in which nothing may go wrong. */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as O from '../owlbear/order.js';

const fight = (o = {}, ...names) => O.start({ id: 'fight-1', by: 'gm', mode: 'turn', declare: false, list: names.map(n => ({ id: n, name: n, owner: n === 'Thug' ? '' : `user-${n}`, given: null })), ...o });
const press = (f, who) => O.next(f, f.serial, who);

test('the fastest acts first, a tie goes to the higher Dexterity + Wits, a full tie acts together', () => {
  const f = fight({}, 'Dewi', 'Raka', 'Sari', 'Thug');
  O.roll(f, 'Dewi', 3, 6); O.roll(f, 'Raka', 8, 6); O.roll(f, 'Sari', 9, 5); O.roll(f, 'Thug', 3, 6);
  assert.deepEqual(f.list.map(p => p.id), ['Raka', 'Sari', 'Dewi', 'Thug']);
  assert.deepEqual(f.now, ['Raka']);
  press(f); press(f);
  assert.deepEqual(f.now, ['Dewi', 'Thug']);
  press(f, 'Dewi');
  assert.deepEqual(f.now, ['Thug']);
});
test('only the first roll of a turn counts, and only the one who is up can say done', () => {
  const f = fight({}, 'Dewi', 'Raka');
  assert.ok(O.roll(f, 'Dewi', 2, 5));
  assert.ok(!O.roll(f, 'Dewi', 10, 5));
  O.roll(f, 'Raka', 9, 5);
  assert.ok(!press(f, 'Dewi'));
  const s = f.serial;
  assert.ok(O.next(f, s, 'Raka'));
  assert.ok(!O.next(f, s), 'the Storyteller pressed at the same moment');
  assert.deepEqual(f.now, ['Dewi']);
});
test('a turn waits at its end, and declaring comes before acting', () => {
  const f = fight({ declare: true }, 'Dewi');
  O.roll(f, 'Dewi', 2, 5);
  assert.equal(f.stage, 'declare'); press(f);
  assert.equal(f.stage, 'act'); press(f);
  assert.equal(f.stage, 'end'); press(f);
  assert.equal(f.stage, 'roll'); assert.equal(f.round, 2); assert.equal(f.list[0].init, null);
});
test('once per fight keeps the numbers, and an order made by hand', () => {
  const f = fight({ mode: 'fight' }, 'Dewi', 'Raka');
  O.roll(f, 'Dewi', 2, 5); O.roll(f, 'Raka', 9, 5);
  O.move(f, 'Dewi', -1);
  press(f); press(f); press(f);
  assert.equal(f.round, 2);
  assert.deepEqual(f.list.map(p => p.id), ['Dewi', 'Raka']);
  assert.deepEqual(f.now, ['Dewi']);
});
test('going back never takes a roll away', () => {
  const f = fight({}, 'Dewi', 'Raka');
  O.roll(f, 'Dewi', 2, 5); O.roll(f, 'Raka', 9, 5); press(f); press(f);
  const end = structuredClone(f);
  press(f); O.roll(f, 'Dewi', 1, 5);
  const b = O.back(f, end);
  assert.equal(b.round, 1); assert.equal(b.stage, 'end');
  press(b);
  assert.equal(O.find(b, 'Dewi').init, 6);
  assert.ok(!O.roll(b, 'Dewi', 10, 5));
});
test('players get no name or number of a hidden one, and nothing at all of an ambush', () => {
  const f = fight({}, 'Dewi', 'Thug', 'Sniper');
  O.change(f, 'Thug', { show: 'mask' }); O.change(f, 'Sniper', { show: 'none' });
  O.roll(f, 'Dewi', 2, 5); O.roll(f, 'Thug', 7, 4); O.roll(f, 'Sniper', 10, 9);
  const o = O.open(f), t = JSON.stringify(o);
  assert.ok(!/Thug.*"n"|Sniper|"n":"Thug"|11|19/.test(t.replace(/"id":"Thug"/g, '')), t);
  assert.ok(o.busy && !o.now.length);
  assert.equal(O.read(o).list.find(p => p.id === 'Thug').name, '?');
});
test('what comes from the room is checked', () => {
  for (const bad of [null, 1, {}, { v: 1 }, { v: 1, id: 'abcd', list: 5, stage: 'act' }, { v: 1, id: '<b>', list: [], stage: 'act' }, { v: 1, over: 'x' }]) assert.equal(O.read(bad), null);
  const r = O.read({ v: 1, id: 'abcd', stage: 'act', serial: 'x', round: -4, now: ['a', 'zz'], list: [{ id: 'a', n: '<img>'.repeat(50), i: 1e9, d: 99 }, null, { id: '"><' }, ...Array(99).fill({ id: 'b' })] });
  assert.ok(r.list.length <= O.MOST && r.list[0].name.length <= 40 && r.list[0].init === 120 && r.list[0].die === 10);
  assert.deepEqual(r.now, ['a']);
  const big = fight({ list: Array.from({ length: 40 }, (_, i) => ({ id: crypto.randomUUID(), owner: crypto.randomUUID(), name: 'W'.repeat(40), given: 9 })) });
  big.list.forEach(p => O.roll(big, p.id, 5, 5));
  assert.ok(JSON.stringify(O.open(big)).length < 8000, 'fits the 16 kB of a room with room to spare');
});

test('4000 random fights: nobody is passed over, acts twice or gets the fight stuck', () => {
  let seed = 7;
  const R = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 2147483648 * n); };
  for (let g = 0; g < 4000; g++) {
    let f = O.start({ id: 'fight-1', by: 'gm', mode: R(2) ? 'turn' : 'fight', declare: Boolean(R(2)), list: [] }), n = 0, hist = [], acted = new Set();
    const log = [], join = () => O.add(f, { id: `p${++n}`, name: `p${n}`, owner: R(2) ? 'u' : '' }), fail = (t) => assert.fail(`${t}: ${log.slice(-8).join(' > ')}`);
    for (let i = 0; i < 2 + R(5); i++) join();
    for (let s = 0; s < 70; s++) {
      const was = structuredClone(f), p = f.list[R(f.list.length)], k = R(18);
      let did = '';
      if (k < 9) {
        if (f.stage === 'roll') { const q = O.missing(f)[0]; if (q) { did = `roll ${q.id}`; O.roll(f, q.id, 1 + R(10), 2 + R(9)); } }
        else {
          const who = f.now[0], key = `${f.round}${who}`, serial = f.serial, stage = f.stage;
          did = 'next';
          const ok = O.next(f, serial);
          if (!ok && f.list.some(x => !x.out)) fail('Next did nothing');
          if (ok && stage === 'act') { if (acted.has(key)) fail('somebody acted twice in a turn'); acted.add(key); }
          const b = JSON.stringify(f); O.next(f, serial); if (JSON.stringify(f) !== b) fail('a double press went two steps');
          if (ok && stage === 'end' && was.list.some(x => !x.out && !x.late && x.init !== null && !acted.has(`${was.round}${x.id}`))) fail('somebody was passed over');
        }
      } else if (k < 11 && p) { did = `late roll ${p.id}`; O.roll(f, p.id, 1 + R(10), 2 + R(9)); }
      else if (k === 11 && p) { did = `out ${p.id}`; O.out(f, p.id, true); }
      else if (k === 12 && p) { did = `back in ${p.id}`; O.out(f, p.id, false); }
      else if (k === 13) { did = 'join'; if (f.list.length < 9) join(); }
      else if (k === 14 && p) { did = `move ${p.id}`; O.move(f, p.id, R(2) ? 1 : -1); }
      else if (k === 15 && p) { did = `number ${p.id}`; O.change(f, p.id, { init: R(25) }); }
      else if (k === 16 && p && f.list.length > 2) { did = `leave ${p.id}`; O.remove(f, p.id); }
      else if (k === 17 && hist.length) {
        did = 'undo';
        const old = hist.pop(), had = f.list.filter(x => x.init !== null && !x.out).map(x => x.id), round = f.round;
        f = O.back(f, old);
        if (round === f.round && had.some(id => O.find(f, id) && !O.find(f, id).out && O.find(f, id).init === null)) fail('undo took a roll away');
        acted = new Set([...acted].filter(a => !f.list.some(x => a === `${f.round}${x.id}` && !x.went)));
      }
      if (did && did !== 'undo' && !did.includes('roll') && JSON.stringify(f) !== JSON.stringify(was)) hist = [...hist, was].slice(-10);
      log.push(`${did}[${f.stage} ${f.now}]`);
      if (f.stage === 'act' && !f.now.length) fail('nobody is up');
      if (f.now.some(id => !O.find(f, id) || O.find(f, id).out || O.find(f, id).went)) fail('the turn is on somebody who can’t act');
      if (f.stage === 'roll' && f.list.some(x => !x.out) && !O.missing(f).length) fail('everyone rolled and it still waits');
      if (!O.read(O.open(f))) fail('the players can’t read it');
    }
  }
});

test('damage counts as on the Storyteller screen, and a group that is down leaves the order', async () => {
  const N = await import('../owlbear/npc.js'), { markDamage } = await import('../assets/js/tools.js');
  for (let g = 0; g < 400; g++) {
    let a = '', b = Array(7).fill('empty');
    for (let i = 0; i < 12; i++) { const t = N.TYPES[Math.floor(Math.random() * 3)]; a = N.hit(a, t); b = markDamage('mortal', b, t, 1).boxes; assert.equal(a, b.filter(x => x !== 'empty').map(x => x[0]).join('')); }
  }
  const f = O.start({ id: 'fight-1', by: 'gm', mode: 'turn', declare: false, list: [{ id: 'T', name: 'Thugs (2)', many: 2 }, { id: 'D', name: 'Dewi', owner: 'u' }] });
  assert.equal(f.list[0].npc.h.length, 2); assert.equal(f.list[1].npc, undefined);
  O.roll(f, 'T', 9, 5); O.roll(f, 'D', 1, 5);
  O.wound(f, 'T', 0, 'lethal', 7);
  assert.deepEqual(f.now, ['T']);
  O.wound(f, 'T', 1, 'bashing', 7);
  assert.ok(f.list[0].out); assert.deepEqual(f.now, ['D']);
  O.wound(f, 'T', 1, '');
  assert.ok(!f.list[0].out && f.list[0].late);
  assert.ok(!/npc|atk|soak|"h"/.test(JSON.stringify(O.open(f))), 'nothing of it goes to the room');
  assert.deepEqual(O.wake(JSON.parse(JSON.stringify(f))).list[0].npc, f.list[0].npc);
  assert.ok(!O.wound(f, 'D', 0, 'lethal') && !O.wound(f, 'T', 9, 'lethal') && !O.numbers(f, 'D', { atk: 5 }));
  O.numbers(f, 'T', { atk: 999, soak: 'x', type: 'evil' });
  assert.equal(f.list[0].npc.atk, 30); assert.equal(f.list[0].npc.type, 'bashing');
});
