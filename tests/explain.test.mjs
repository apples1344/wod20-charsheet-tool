import test from 'node:test';
import assert from 'node:assert/strict';
import { explainRoll, explainResult, rollFor, finalRoll, makePractice, PRACTICE_ANSWERS, AVRAE_SETUP } from '../assets/js/explain.js';
import { resolveRoll } from '../assets/js/dice.js';

const seq = (list) => { let i = 0; return () => list[i++ % list.length]; };
const base = { parts: [['Dexterity', 3], ['Firearms', 2]], pool: 5, difficulty: 6 };

test('explains a roll with the character\'s own numbers', () => {
  const t = explainRoll({ ...base, wound: { penalty: -1 }, applyWound: true });
  assert.equal(t[0], 'Dexterity 3 + Firearms 2 = 5 dice.');
  assert.match(t[1], /−1, so roll 4 dice/);
  assert.match(t.join(' '), /Difficulty 6: each die showing 6 or more/);
  assert.match(explainRoll({ ...base, pool: 7 })[0], /changed by hand to 7 dice/);
  assert.match(explainRoll({ ...base, noWounds: true, wound: { penalty: -2 }, applyWound: true })[1], /don't apply/);
});

test('uses the same number of dice as the roller', () => {
  for (const wound of [null, { penalty: -2 }, { penalty: -99, incapacitated: true }]) {
    for (const pool of [0, 1, 5, 60]) {
      const n = resolveRoll({ pool, difficulty: 6, wound, applyWound: true }).effectivePool;
      assert.equal(finalRoll({ pool, difficulty: 6, wound, applyWound: true }).count, n);
    }
  }
});

test('reads results back', () => {
  const read = (vals, diff, opt = {}) => explainResult(resolveRoll({ pool: vals.length, difficulty: diff, ...opt, rng: seq(vals) }), opt).join(' ');
  assert.match(read([8, 3, 10, 1, 7], 7), /3 dice reached 7: 3 successes\. The 1 cancels one: 2 successes left\. Final: 2 successes/);
  assert.match(read([1, 3, 4], 6), /a botch/);
  assert.match(read([1, 1, 9], 6), /failure, not a botch/);
  assert.match(read([10, 2], 6, { specialty: true }), /the 10 counts twice: 2 successes/);
  assert.match(read([1, 1, 2], 6, { willpower: true }), /Final: 1 success\./);
});

test('writes the roll for other tools', () => {
  assert.equal(rollFor('roll20', base).text, '/roll 5d10>6f1');
  assert.equal(rollFor('avrae', base).text, '!r 5d10 Dexterity + Firearms, difficulty 6');
  assert.equal(rollFor('avrae', { ...base, specialty: true, willpower: true }, { avraeCommand: true }).text, '!wod 5 6 spec wp "Dexterity + Firearms"');
  const odd = rollFor('avrae', { ...base, who: 'A "B" @everyone `x`', title: 'Mother\'s Touch' }, { avraeCommand: true }).text;
  assert.equal(odd, '!wod 5 6 "A B everyone x: Mother\'s Touch (Dexterity + Firearms)"', 'nothing Discord or Avrae would act on');
  assert.match(rollFor('plain', { ...base, specialty: true }).text, /^Roll 5d10\. Each 6 or more is a success, and each 10 counts as two\./);
  assert.equal(rollFor('plain', { ...base, pool: 0 }).text, '');
  assert.ok(AVRAE_SETUP.length < 1950, 'fits one Discord message');
  assert.ok(!/^\s+\S/m.test(AVRAE_SETUP), 'no indented lines to lose when pasting');
});

test('practice answers are always one of the choices', () => {
  for (let i = 0; i < 300; i++) {
    const p = makePractice();
    assert.ok(PRACTICE_ANSWERS.includes(p.answer));
    assert.ok(p.steps.length);
  }
});
