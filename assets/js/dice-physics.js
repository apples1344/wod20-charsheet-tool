/**
 * dice-physics.js: how thrown dice fly, bounce and settle. It knows nothing about the screen.
 * The numbers are always picked first (dice.js). A throw is worked out in full before it is shown;
 * then each die is turned in the hand, before it leaves it, so that the side that ends on top is
 * the number that was rolled. The path is the same whichever number that is.
 */
import { D10, qRot, qMul, qFromTo, cross, dot } from './dice3d.js';

export const STEP = 1 / 240;
const KEEP = 2;                 // every second step is kept: 120 a second
export const FRAME = STEP * KEEP;
const GRAVITY = 74, BOUNCE = 0.34, GRIP = 0.32, SPIN_MASS = 0.26;
const ROOM = 0.96;              // two dice never come nearer than two of these
export const REST = dot(D10.faces[0].center, D10.faces[0].normal); // middle of a die that lies flat
const UP = [0, 0, 1];

/** The side on top, and how flat the die lies (1 is perfectly flat). */
export function topOf(q) {
  let best = -2, at = 0;
  D10.faces.forEach((f, i) => { const d = qRot(q, f.normal)[2]; if (d > best) { best = d; at = i; } });
  return { at, flat: best };
}

/** The turn that puts side `from` where side `to` is. A d10 looks the same from all ten sides. */
export function turnTo(from, to) {
  const a = D10.faces[from], b = D10.faces[to];
  const q1 = qFromTo(a.normal, b.normal), u = qRot(q1, a.up);
  const ang = Math.atan2(dot(cross(u, b.up), b.normal), dot(u, b.up)), s = Math.sin(ang / 2);
  return qMul([Math.cos(ang / 2), b.normal[0] * s, b.normal[1] * s, b.normal[2] * s], q1);
}

/** One attempt. `w` and `h` are half the table; the dice come in over one edge. */
function attempt(n, w, h, rng) {
  const side = rng() < 0.5 ? -1 : 1, slope = (rng() - 0.5) * 0.7;
  const inX = w - 1.6, inY = h - 1.6;
  const speed = Math.min(44, 9 + w * 1.0);
  const dice = Array.from({ length: n }, (_, i) => {
    const rows = n > 12 ? 6 : 4, row = i % rows, col = Math.floor(i / rows);
    return {
      p: [side * (w + 2 + col * 2.3 + rng() * 0.5), (row - Math.min(rows - 1, n - 1) / 2) * 2.3 - slope * h * 0.6 + (rng() - 0.5) * 0.5, 2.6 + rng() * 2.4],
      v: [-side * speed * (0.72 + rng() * 0.5), slope * speed * 0.35 + (rng() - 0.5) * 9, 2 + rng() * 6],
      q: norm4([rng() - 0.5, rng() - 0.5, rng() - 0.5, rng() - 0.5]),
      o: [(rng() - 0.5) * 34, -side * (10 + rng() * 20), (rng() - 0.5) * 22],
      in: false
    };
  });
  const path = [], hits = [];
  let calm = 0, step = 0;
  for (; step < 960 && calm < 30; step++) {
    let still = true;
    for (const d of dice) {
      d.v[2] -= GRAVITY * STEP;
      for (let k = 0; k < 3; k++) d.p[k] += d.v[k] * STEP;
      const o = d.o, q = d.q, s = STEP / 2;
      d.q = norm4([
        q[0] - s * (o[0] * q[1] + o[1] * q[2] + o[2] * q[3]),
        q[1] + s * (o[0] * q[0] + o[1] * q[3] - o[2] * q[2]),
        q[2] + s * (o[1] * q[0] + o[2] * q[1] - o[0] * q[3]),
        q[3] + s * (o[2] * q[0] + o[0] * q[2] - o[1] * q[1])
      ]);
      if (!d.in && Math.abs(d.p[0]) < inX) d.in = true;
      if (!d.in) d.v[0] = -side * Math.max(speed * 0.8, -side * d.v[0]); // nobody stops before the table
      // the edges of the table
      for (const [k, lim] of [[0, inX], [1, inY]]) {
        if (k === 0 && !d.in) continue;
        const over = Math.abs(d.p[k]) - lim;
        if (over > 0) {
          const s2 = Math.sign(d.p[k]);
          d.p[k] = s2 * lim;
          if (d.v[k] * s2 > 0) { if (Math.abs(d.v[k]) > 4) hits.push([step, Math.min(1, Math.abs(d.v[k]) / 30)]); d.v[k] *= -0.55; d.o[2] += (rng() - 0.5) * 8; }
        }
      }
      // the table itself: every corner that touches it pushes back
      if (d.p[2] < 1.25) {
        let deep = 0, loud = 0;
        for (const c of D10.verts) {
          const r = qRot(d.q, c), z = d.p[2] + r[2];
          if (z > 0) continue;
          deep = Math.max(deep, -z);
          const vel = [d.v[0] + d.o[1] * r[2] - d.o[2] * r[1], d.v[1] + d.o[2] * r[0] - d.o[0] * r[2], d.v[2] + d.o[0] * r[1] - d.o[1] * r[0]];
          if (vel[2] >= 0) continue;
          const push = (-(1 + (vel[2] < -2.2 ? BOUNCE : 0)) * vel[2]) / (1 + (r[0] * r[0] + r[1] * r[1]) / SPIN_MASS);
          loud = Math.max(loud, -vel[2]);
          const slide = Math.hypot(vel[0], vel[1]) || 1;
          const rub = Math.min(GRIP * push, slide / (1 + 1 / SPIN_MASS));
          const j = [-vel[0] / slide * rub, -vel[1] / slide * rub, push];
          for (let k = 0; k < 3; k++) d.v[k] += j[k];
          d.o[0] += (r[1] * j[2] - r[2] * j[1]) / SPIN_MASS;
          d.o[1] += (r[2] * j[0] - r[0] * j[2]) / SPIN_MASS;
          d.o[2] += (r[0] * j[1] - r[1] * j[0]) / SPIN_MASS;
        }
        if (deep) {
          d.p[2] += deep * 0.5;
          for (let k = 0; k < 3; k++) { d.o[k] *= 0.992; if (k < 2) d.v[k] *= 0.994; }
          if (loud > 5) hits.push([step, Math.min(1, loud / 26)]);
        }
      }
      if (Math.hypot(...d.v) > 0.8 || Math.hypot(...d.o) > 1 || !d.in) still = false;
    }
    // dice against dice
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const a = dice[i], b = dice[j], g = [b.p[0] - a.p[0], b.p[1] - a.p[1], b.p[2] - a.p[2]], l = Math.hypot(...g);
      if (l >= ROOM * 2 || !l) continue;
      const u = g.map(x => x / l), gap = (ROOM * 2 - l) / 2, near = dot([b.v[0] - a.v[0], b.v[1] - a.v[1], b.v[2] - a.v[2]], u);
      for (let k = 0; k < 3; k++) { a.p[k] -= u[k] * gap * 0.6; b.p[k] += u[k] * gap * 0.6; }
      if (near < 0) {
        const push = -near * 0.72;
        for (let k = 0; k < 3; k++) { a.v[k] -= u[k] * push; b.v[k] += u[k] * push; }
        if (near < -5) hits.push([step, Math.min(1, -near / 30)]);
      }
      if (near < -0.8 || gap > 0.06) still = false; // side by side is not a clash
    }
    if (still && dice.every(d => topOf(d.q).flat > 0.995)) calm++; else calm = 0;
    if (step % KEEP === 0) path.push(dice.map(d => [d.p[0], d.p[1], d.p[2], d.q[0], d.q[1], d.q[2], d.q[3]]));
  }
  const good = calm >= 30 && dice.every(d => Math.abs(d.p[0]) <= inX + 0.1 && Math.abs(d.p[1]) <= inY + 0.1);
  return { path, hits: hits.map(([s, loud]) => [s * STEP, loud]), good, flat: Math.min(...dice.map(d => topOf(d.q).flat)) };
}
const norm4 = (q) => { const l = Math.hypot(...q) || 1; return q.map(x => x / l); };

/**
 * A throw of these values: { path: [frame][die] = [x, y, z, qw, qx, qy, qz], hits: [[time, loudness]], time }.
 * The last frames ease each die the last hair's breadth to dead flat.
 */
export function planThrow(values, w, h, rng = Math.random) {
  let best = null;
  for (let i = 0, tries = values.length > 12 ? 3 : 6; i < tries && !best?.good; i++) { const t = attempt(values.length, w, h, rng); if (!best || t.good || t.flat > best.flat) best = t; }
  const last = best.path[best.path.length - 1];
  const ends = last.map((d, i) => {
    const q = d.slice(3), top = topOf(q).at;
    const flat = qMul(qFromTo(qRot(q, D10.faces[top].normal), UP), q);
    const turn = turnTo(D10.faces.findIndex(f => f.value === values[i]), top);
    return { flat, turn };
  });
  const ease = Math.min(24, best.path.length);
  best.path.forEach((frame, f) => {
    const t = Math.max(0, (f - (best.path.length - 1 - ease)) / ease), k = t * t * (3 - 2 * t);
    frame.forEach((d, i) => {
      let q = d.slice(3);
      if (k > 0) {
        const to = ends[i].flat, s = q[0] * to[0] + q[1] * to[1] + q[2] * to[2] + q[3] * to[3] < 0 ? -1 : 1;
        q = norm4(q.map((x, n) => x + (to[n] * s - x) * k));
        d[2] += (REST - d[2]) * k;
      }
      q = qMul(q, ends[i].turn);
      for (let n = 0; n < 4; n++) d[3 + n] = q[n];
    });
  });
  return { path: best.path, hits: best.hits, time: best.path.length * FRAME, good: best.good };
}
