import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
globalThis.document ||= { body: { dataset: {} }, getElementById: () => null };
const { ringParts, sealSvg, setLook, lookOn } = await import('../assets/js/seal.js');
const GAMES = ['mortal', 'vampire', 'werewolf', 'mage', 'changeling', 'wraith'];

test('the ring lights one part for each thing done', () => {
  for (const [done, total] of [[0, 8], [5, 8], [8, 8], [1, 1], [7, 10]]) {
    const r = ringParts(done, total);
    assert.equal((r.match(/ring-on/g) || []).length, done);
    assert.equal((r.match(/<path/g) || []).length, total);
    assert.ok(!r.includes('NaN'));
  }
  assert.equal(ringParts(0, 0), '');
});
test('every game has its own seal, and two on one page do not share colour names', () => {
  setLook(true, false);
  assert.equal(new Set(GAMES.map(g => sealSvg(g))).size, 6);
  for (const g of GAMES) {
    const s = sealSvg(g, { id: 'x' });
    for (const [, id] of s.matchAll(/url\(#([^)]+)\)/g)) { assert.ok(id.endsWith('-x')); assert.ok(s.includes(`id="${id}"`)); }
  }
});
test('plain look: one simple seal for all games', () => {
  setLook(false, false);
  assert.equal(lookOn(), false);
  assert.equal(new Set(GAMES.map(g => sealSvg(g))).size, 1);
  setLook(true, false);
});
test('a number on the seal can only be a number', () => {
  assert.ok(sealSvg('mage', { number: '<b>' }).includes('NaN'));
  assert.ok(!sealSvg('mage', { number: '<b>' }).includes('<b>'));
});
test('every material in the style sheet has its picture, and nothing leaks into print or the plain look', () => {
  const css = fs.readFileSync(new URL('../assets/css/materials.css', import.meta.url), 'utf8');
  for (const g of GAMES) { assert.ok(css.includes(`back-${g}.webp`)); assert.ok(fs.existsSync(new URL(`../assets/img/back-${g}.webp`, import.meta.url))); }
  for (const line of css.split('\n').filter(l => /--back|::before|btn-accent|\.dot/.test(l) && l.includes('{') && !l.includes('--ring'))) assert.ok(line.includes('data-look="game"'), line);
  assert.equal((css.match(/^@media/gm) || []).length, 3);
});
