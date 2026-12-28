import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CLAN_DISCIPLINES, LISTS, choices, giftSources, rowsOn, rowFor, setRow } from '../assets/js/lists.js';
import { IDENTITY } from '../assets/js/identity.js';
import { guidedSteps } from '../assets/js/steps.js';
import { computeCreation } from '../assets/js/creation.js';
import { fit, findRolls } from '../assets/js/find-roll.js';
import { commonRolls } from '../assets/js/common-rolls.js';
import { cleanPins } from '../assets/js/saved-rolls.js';
import { sanitizeImport } from '../assets/js/import-guard.js';
import { NEWS } from '../assets/js/whats-new.js';
import { SAMPLE_CHARACTERS as S } from '../assets/js/sampleCharacters.js';

const v = (clan) => ({ splat: 'vampire', dots: {}, inputs: { vampire_char_clan: clan, vampire_adv_0_0_name: '', vampire_adv_1_0_name: 'Allies (Bandmates)' } });
test('every clan offers its own three Disciplines first; Caitiff and unknown clans get one list', () => {
  for (const [clan] of IDENTITY.vampire[0].options) {
    const g = choices(v(clan), 'adv_0');
    if (clan === 'Caitiff') { assert.equal(g.length, 1); continue; }
    assert.deepEqual(g[0].items.map(i => i.name).sort(), [...CLAN_DISCIPLINES[clan]].sort(), clan);
    assert.ok(g[0].items.every(i => /^V20 p\.\d+$/.test(i.page)));
  }
  assert.equal(choices(v('Old Clan Tzimisce'), 'adv_0').length, 1);
});
test('lists hold names and pages only', () => {
  for (const [splat, parts] of Object.entries(LISTS)) for (const part of Object.keys(parts)) for (const g of choices({ splat, inputs: {} }, part)) for (const i of g.items) {
    assert.deepEqual(Object.keys(i).sort(), ['name', 'page']);
    assert.ok(i.name.length < 40 && /p\.\d+$/.test(i.page), i.name);
  }
  assert.equal(LISTS.wraith, undefined); // that book was not opened
  assert.equal(LISTS.werewolf.adv_1, undefined); // Gifts: pages, not a list
});
test('rows: made, raised, found by their name, cleared again', () => {
  const st = v('Brujah');
  setRow(st, 'adv_0', 'Celerity', 1); setRow(st, 'adv_0', 'Potence', 2);
  assert.deepEqual(rowsOn(st, 'adv_0').map(r => [r.name, r.dots]), [['Celerity', 1], ['Potence', 2]]);
  assert.equal(st.dynCounts.adv_0, 2);
  setRow(st, 'adv_0', 'Celerity', 0);
  assert.equal(rowFor(st, 'adv_0', 'Celerity'), undefined);
  setRow(st, 'adv_1', 'Allies', 3); // the player's own wording stays
  assert.deepEqual(rowsOn(st, 'adv_1').map(r => [r.name, r.dots]), [['Allies (Bandmates)', 3]]);
  setRow(st, 'adv_1', 'Allies', 0);
  assert.equal(rowsOn(st, 'adv_1').length, 1);
});
test('Gift pages for every breed, auspice and tribe offered', () => {
  const [b, a, t] = IDENTITY.werewolf.map(f => f.options.map(o => o[0]));
  const at = (breed, auspice, tribe) => giftSources({ inputs: { werewolf_char_breed: breed, werewolf_char_auspice: auspice, werewolf_char_tribe: tribe } }).map(g => g.page);
  for (const x of t) assert.ok(at(b[0], a[0], x).every(Boolean), x);
  for (const x of [...b.map(x => [x, a[0], t[0]]), ...a.map(x => [b[0], x, t[0]])]) assert.ok(at(...x).every(Boolean));
});
test('steps: a finished sample is all done, a blank one starts at Who', () => {
  assert.ok(guidedSteps(computeCreation(S.vampire_brujah), { state: { ...S.vampire_brujah, splat: 'vampire' } }).every(s => s.done), JSON.stringify(guidedSteps(computeCreation(S.vampire_brujah), { state: { ...S.vampire_brujah, splat: 'vampire' } }).filter(s => !s.done)));
  const blank = guidedSteps(computeCreation({ splat: 'vampire', inputs: {}, dots: {} }));
  assert.deepEqual(blank.map(s => s.key), ['concept', 'who', 'attributes', 'abilities', 'disciplines', 'backgrounds', 'virtues', 'blood', 'freebies']);
  assert.ok(blank.every(s => !s.done));
  assert.deepEqual(guidedSteps(computeCreation({ splat: 'wraith', inputs: {}, dots: {} })).slice(0, 2).map(s => s.key), ['concept', 'attributes']);
});
test('finding a roll by what you want to do', () => {
  const names = commonRolls('vampire', () => true).map(r => r.name);
  const best = (q) => findRolls(q, names.map(name => ({ name }))).map(e => e.name);
  for (const [q, want] of [['sneak past the guard', 'Sneak'], ['lying to the police', 'Lie'], ['lie', 'Lie'], ['climb a wall', 'Climb'], ['steal', 'Pick a lock'], ['shoot gun', 'Shoot'], ['heal', 'Treat a wound'], ['running', 'Chase or flee'], ['bohong', 'Lie'], ['hide', 'Sneak'], ['intimidate', 'Threaten']]) assert.ok(best(q).slice(0, 4).includes(want), `${q}: ${best(q).slice(0, 4)}`);
  assert.deepEqual(best('xyzzy'), []);
  assert.deepEqual(best(''), []);
  assert.equal(fit('sneak guard', { name: 'Sneak' }), 0);
});
test('starred cards survive a file, and junk does not', () => {
  assert.deepEqual(cleanPins(['Do|Sneak', 'Do|Sneak', 'Nope|x', 5, 'Fight|']), ['Do|Sneak']);
  assert.equal(cleanPins(Array.from({ length: 99 }, (_, i) => `Do|${i}`)).length, 40);
  const one = sanitizeImport({ ...structuredClone(S.vampire_brujah), splat: 'vampire', pinnedRolls: ['Do|Sneak', '<x>'] });
  assert.deepEqual(one.pins, ['Do|Sneak']);
  assert.deepEqual(sanitizeImport({ ...structuredClone(S.vampire_brujah), splat: 'vampire' }).pins, []);
});
test('the update note belongs to this version and stays short', () => {
  const minor = (v) => v.split('.').slice(0, 2).join('.'); // a small fix is not news
  assert.equal(minor(NEWS.version), minor(JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url))).version));
  assert.ok(NEWS.lines.length <= 3 && NEWS.lines.every(l => l.length <= 75));
});
