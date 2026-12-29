// The ready-made characters: legal at creation, whole, and together they show what the sheet can do.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { SAMPLE_CHARACTERS as S, SAMPLE_TIERS as T, SAMPLE_NOTES as N } from '../assets/js/sampleCharacters.js';
import { computeCreation } from '../assets/js/creation.js';
import { courseGaps } from '../assets/js/course.js';
import { sanitizeImport } from '../assets/js/import-guard.js';
import { goodSpecialty } from '../assets/js/starters.js';
import { parseXpLog, xpTotals } from '../assets/js/tools.js';
import { ADDONS } from '../assets/js/addons.js';
import { IDENTITY } from '../assets/js/identity.js';

const LINES = ['mortal', 'vampire', 'werewolf', 'mage', 'changeling', 'wraith'];
const all = Object.entries(S), of = (sp) => all.filter(([, s]) => s.splat === sp);
const at = (s, k) => s.inputs[`${s.splat}_${k}`] || '';

test('ten or more for each game, every tier in each, all in the menu', () => {
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  for (const sp of LINES) { assert.ok(of(sp).length >= 10, `${sp} ${of(sp).length}`); for (const t of ['Starter', 'Developed', 'Legendary']) assert.ok(of(sp).filter(([k]) => T[k] === t).length >= 2, `${sp} ${t}`); }
  for (const [k] of all) { assert.ok(html.includes(`<option value="${k}">[${T[k]}] ${N[k][0]}`), k); assert.ok(N[k].every(Boolean), k); }
  assert.deepEqual(Object.keys(T).sort(), Object.keys(S).sort());
});
for (const [key, v] of all.filter(([k]) => T[k] === 'Starter')) {
  test(`starter ${key} spends its creation dots and Freebies exactly, and breaks no rule`, () => {
    const c = computeCreation(v);
    assert.equal(c.freebies.used, c.freebies.budget);
    assert.equal(c.attributes.left, 0);
    assert.equal(c.abilities.left, 0);
    c.traits.forEach(t => assert.equal(t.left, 0, t.label));
    c.pools.forEach(p => assert.ok(p.value >= p.base, p.label));
    assert.deepEqual(Object.values(courseGaps(v, c)).flat(), []);
  });
}
test('the site takes every one of them whole: words, dots, rolls, stars and cards', () => {
  for (const [k, s] of all) {
    const r = sanitizeImport(structuredClone(s));
    assert.equal(r.kind, 'single', k);
    for (const m of ['inputs', 'dots']) for (const [id, x] of Object.entries(s[m])) assert.equal(String(r.state[m][id]), String(x), `${k} ${id}`);
    assert.equal(r.rolls.length, (s.savedRolls || []).length, k); assert.equal(r.cards.length, (s.powerCards || []).length, k); assert.equal(r.pins.length, s.pinnedRolls.length, k);
  }
});
test('each has a face: name, words, gear, stars, a roll of its own, and an attack that knows its roll', () => {
  const names = new Set();
  for (const [k, s] of all) {
    for (const f of ['char_name', 'history', 'desc', 'gear', 'locations', 'exp_bgs']) assert.ok(at(s, f).length > 3, `${k} ${f}`);
    assert.ok(s.pinnedRolls.length >= 3 && s.savedRolls.length >= 1, k);
    assert.ok(at(s, 'combat_0_roll'), `${k} attack`);
    assert.ok(N[k][2].split(' ').length <= 3, `${k}: ${N[k][2]}`);
    assert.ok(!names.has(at(s, 'char_name')), k); names.add(at(s, 'char_name'));
    for (const [id, x] of Object.entries(s.inputs)) { assert.ok(!/[\[(](Starter|Developed|Legendary)[\])]/.test(x), `${k} ${id}`); if (/_(attr_\w{3}|abi_\d_\w+)_spec$/.test(id)) { assert.ok(s.dots[id.replace(/_spec$/, '')] >= 4, `${k} ${id}`); assert.ok(x.split(' ').length <= 2 && goodSpecialty('', x), `${k} ${x}`); } }
    if (T[k] !== 'Legendary') for (const [id, n] of Object.entries(s.dots)) if (/_(attr|abi_\d)_/.test(id) && !/custom/.test(id) && n >= 4) assert.ok(s.inputs[`${id}_spec`], `${k} ${id} has no specialty`);
  }
});
test('developed ones have an XP log that adds up', () => {
  for (const [k, s] of all.filter(([x]) => T[x] === 'Developed')) { const t = xpTotals(parseXpLog(at(s, 'xplog'))); assert.ok(t.earned >= 20 && t.left >= 0 && t.left < 10, `${k} ${JSON.stringify(t)}`); }
});
test('together they show the whole sheet', () => {
  assert.deepEqual([...new Set(of('mortal').map(([, s]) => at(s, 'char_type')))].sort(), ['Ordinary', 'Sorcerer', 'Psychic', 'True Faith', ...Object.keys(ADDONS)].sort());
  assert.ok(new Set(of('vampire').map(([, s]) => at(s, 'char_clan'))).size >= 10);
  assert.equal(new Set(of('werewolf').map(([, s]) => at(s, 'char_auspice'))).size, 5);
  assert.equal(new Set(of('werewolf').map(([, s]) => at(s, 'char_breed'))).size, 3);
  assert.equal(new Set(of('werewolf').map(([, s]) => at(s, 'char_tribe'))).size, 10);
  assert.ok(new Set(of('mage').map(([, s]) => at(s, 'char_affiliation'))).size >= 10);
  assert.ok(new Set(of('changeling').map(([, s]) => at(s, 'char_kith'))).size >= 9);
  assert.equal(new Set(of('changeling').map(([, s]) => at(s, 'char_seeming'))).size, 3);
  const some = (f) => all.some(([, s]) => f(s));
  assert.ok(some(s => /Lure of Flames/.test(at(s, 'paths'))) && some(s => /Sepulchre/.test(at(s, 'paths'))) && some(s => at(s, 'names')) && some(s => at(s, 'rituals')) && some(s => /Inner Voice/.test(at(s, 'path_name'))) && some(s => s.isTenDotMode));
});
test('only the oldest go above 5 dots', () => {
  for (const [k, s] of all) if (!s.isTenDotMode) for (const [id, n] of Object.entries(s.dots)) if (/_(attr|abi)_|_adv_\d_/.test(id)) assert.ok(n <= 5, `${k} ${id}`);
});
test('Garou have the Renown their Rank asks for (W20 p.251)', () => {
  const need = { Theurge: { 1: [0, 0, 3], 2: [1, 0, 5], 5: [4, 9, 10] }, Philodox: { 1: [0, 3, 0], 5: [4, 10, 9] }, Galliard: { 1: [2, 0, 1] }, Ahroun: { 1: [2, 1, 0], 2: [4, 1, 1] } }, any = { 1: 3, 2: 7 };
  for (const [k, s] of of('werewolf')) {
    const rank = parseInt(at(s, 'rank_val'), 10), has = ['glory', 'honor', 'wisdom'].map(r => s.dots[`werewolf_${r}_dots`] || 0);
    if (at(s, 'char_auspice') === 'Ragabash') assert.ok(has[0] + has[1] + has[2] >= any[rank], k); else need[at(s, 'char_auspice')][rank].forEach((n, i) => assert.ok(has[i] >= n, `${k} ${has}`));
  }
});
test('Thresholds use the names of the book, Bearing follows the rating', () => {
  const musing = ['Inspire Creativity', 'Create Hope', 'Create Love', 'Create Calm', 'Foster Trust', 'Help Those in Need', 'Foster Dreams'], ravaging = ['Exhaust Creativity', 'Destroy Hope', 'Destroy Love', 'Create Anger', 'Break Trust', 'Exploit Dependence', 'Destroy Illusions'];
  for (const [k, s] of of('changeling')) { const [r, m] = at(s, 'thresholds').split(' / '); assert.ok(musing.includes(m) && ravaging.includes(r), k); }
  for (const [k, s] of of('vampire')) { const n = s.dots.vampire_path_dots; assert.equal(/-1/.test(at(s, 'path_bearing')), n >= 8 && n <= 9, k); }
  assert.ok(IDENTITY.vampire);
});
