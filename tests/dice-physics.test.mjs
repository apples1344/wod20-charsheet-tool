import test from 'node:test';
import assert from 'node:assert/strict';
import { planThrow, topOf, turnTo, REST } from '../assets/js/dice-physics.js';
import { __test } from '../assets/js/dice3d.js';
const { D10, qRot } = __test;
const seeded = (a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

test('turning a die from any side to any other leaves its shape as it was', () => {
  for (let a = 0; a < 10; a++) for (let b = 0; b < 10; b++) {
    const q = turnTo(a, b), moved = D10.verts.map(v => qRot(q, v));
    assert.ok(moved.every(m => D10.verts.some(v => Math.hypot(m[0] - v[0], m[1] - v[1], m[2] - v[2]) < 1e-6)), `${a} to ${b}`);
    const n = qRot(q, D10.faces[a].normal);
    assert.ok(Math.hypot(...n.map((x, i) => x - D10.faces[b].normal[i])) < 1e-6);
  }
});
test('every thrown die lands flat, on the table, apart from the others, showing its number', () => {
  let bad = 0, longest = 0, runs = 0;
  for (const [w, h] of [[16, 9], [9, 12], [22, 11], [6, 10]]) for (const n of [1, 2, 5, 8, 12, 20]) {
    if (n > w * h / 6) continue;
    for (let s = 0; s < 12; s++) {
      const rng = seeded(s * 977 + n * 13 + w), values = Array.from({ length: n }, () => 1 + Math.floor(rng() * 10));
      const t = planThrow(values, w, h, rng); runs++;
      if (!t.good) bad++;
      longest = Math.max(longest, t.time);
      const end = t.path[t.path.length - 1];
      end.forEach((d, i) => {
        const top = topOf(d.slice(3));
        assert.equal(D10.faces[top.at].value, values[i]);
        assert.ok(top.flat > 0.99999);
        assert.ok(Math.abs(d[2] - REST) < 1e-6);
        assert.ok(Math.abs(d[0]) < w && Math.abs(d[1]) < h, 'on the table');
      });
      if (t.good) for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) assert.ok(Math.hypot(end[i][0] - end[j][0], end[i][1] - end[j][1]) > 1.7, 'apart');
    }
  }
  assert.ok(bad / runs < 0.02, `${bad} of ${runs} did not settle by themselves`);
  assert.ok(longest < 4.05, `${longest}s`);
});
test('the path is the same whatever the numbers are', () => {
  const a = planThrow([1, 1, 1], 14, 8, seeded(4)), b = planThrow([10, 7, 4], 14, 8, seeded(4));
  assert.deepEqual(a.path.map(f => f.map(d => d.slice(0, 3))), b.path.map(f => f.map(d => d.slice(0, 3))));
});
