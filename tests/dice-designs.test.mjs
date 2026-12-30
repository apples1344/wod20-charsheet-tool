import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
globalThis.innerWidth = 1366; globalThis.innerHeight = 800;
const box = new Map();
globalThis.localStorage = { getItem: k => box.get(k) ?? null, setItem: (k, v) => box.set(k, v), removeItem: k => box.delete(k) };
const d = await import('../assets/js/dice-designs.js');
test('seven designs, and each game starts with its own', () => {
  assert.equal(Object.keys(d.DESIGNS).length, 7);
  assert.equal(new Set(Object.values(d.DESIGNS).map(x => x.kind)).size, 7);
  for (const g of ['mortal', 'vampire', 'werewolf', 'mage', 'changeling', 'wraith']) assert.equal(d.designFor(g), g);
  assert.equal(d.designFor('nobody'), 'neutral');
});
test('any game can roll any design, until the player goes back to matching', () => {
  d.setDice({ design: 'changeling' }); assert.equal(d.designFor('vampire'), 'changeling');
  d.setDice({ design: 'match' }); assert.equal(d.designFor('vampire'), 'vampire');
  d.setDice({ design: 'nonsense' }); assert.equal(d.designFor('mage'), 'mage');
});
test('computers and tablets start with thrown dice, phones with the box, and the choice wins', () => {
  d.forgetDice(); assert.equal(d.diceStyle(), 'throw');
  innerWidth = 390; assert.equal(d.diceStyle(), 'box');
  d.setDice({ style: 'throw' }); assert.equal(d.diceStyle(), 'throw');
  innerWidth = 1366; d.setDice({ style: 'box' }); assert.equal(d.diceStyle(), 'box');
  d.forgetDice(); box.set('wod_sheet_dice3d_v1', '0'); assert.equal(d.diceStyle(), 'off', 'somebody who had 3D dice off keeps it so');
});
test('the roller offers all of them', () => {
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  for (const k of ['match', ...Object.keys(d.DESIGNS)]) assert.ok(html.includes(`data-dice="${k}"`), k);
});
