// What a character calls things. Labels only: the book's name is what is kept and counted.
import test from 'node:test';
import assert from 'node:assert/strict';
import { groupNames, readNames, setName, setGroupNames, usesGroupNames, ownName, callIt, bookPath, alsoCalled } from '../assets/js/names.js';
import { pathParts, courseGaps, warnings } from '../assets/js/course.js';
import { computeCreation } from '../assets/js/creation.js';
import { ritualsFor } from '../assets/js/starters.js';
import { followText, fillBloodPaths } from '../assets/js/people.js';
import { magicOf } from '../assets/js/paths.js';
import { clanOf, choices } from '../assets/js/lists.js';

const st = (sp, inputs = {}, dots = {}) => ({ splat: sp, health: {}, inputs: { [`${sp}_names`]: '', ...Object.fromEntries(Object.entries(inputs).map(([k, v]) => [`${sp}_${k}`, v])) }, dots: Object.fromEntries(Object.entries(dots).map(([k, v]) => [`${sp}_${k}`, v])) });

test('each Convention gets the names the book gives it, and only those', () => {
  assert.equal(groupNames(st('mage', { char_affiliation: 'New World Order' })).Correspondence, 'Data');
  assert.equal(groupNames(st('mage', { char_affiliation: 'Syndicate' })).Prime, 'Primal Utility');
  assert.equal(groupNames(st('mage', { char_affiliation: 'Void Engineers' })).Spirit, 'Dimensional Science');
  const x = groupNames(st('mage', { char_affiliation: 'Iteration X' }));
  assert.equal(x.Arete, 'Enlightenment');
  assert.equal(x.Correspondence, undefined);
  assert.deepEqual(groupNames(st('mage', { char_affiliation: 'Virtual Adepts' })), { Correspondence: 'Data' });
  assert.equal(groupNames(st('mage', { char_affiliation: 'Verbena' })), null);
  assert.equal(groupNames(st('mortal', { char_affiliation: 'Technocratic Union' })).Hellfire, 'Pyrotechnics');
});
test('the own word first, the book\u2019s beside it, the Ability left out', () => {
  const s = st('mortal');
  setName(s, 'Hellfire (Science)', 'Pyrotechnics');
  assert.equal(s.inputs.mortal_names, 'Hellfire: Pyrotechnics');
  assert.equal(callIt(s, 'Hellfire (Science)'), 'Pyrotechnics (Hellfire)');
  assert.equal(callIt(s, 'Healing (Medicine)'), 'Healing (Medicine)');
  setName(s, 'Hellfire', 'My; fire: (x)');
  assert.equal(ownName(s, 'Hellfire'), 'My fire x');
  setName(s, 'Hellfire', '');
  assert.deepEqual(readNames(s), []);
});
test('switching the group\u2019s names off keeps the player\u2019s own', () => {
  const s = st('mage', { char_affiliation: 'Syndicate' });
  setName(s, 'Forces', 'Leverage');
  setGroupNames(s, true);
  assert.ok(usesGroupNames(s));
  setGroupNames(s, false);
  assert.deepEqual(readNames(s), [['Forces', 'Leverage']]);
});
test('leaving the group leaves its words behind; another Convention brings its own', () => {
  const a = st('mage', { char_affiliation: 'New World Order' });
  setGroupNames(a, true);
  const verbena = { ...a, inputs: { ...a.inputs, mage_char_affiliation: 'Verbena' } }, bank = { ...a, inputs: { ...a.inputs, mage_char_affiliation: 'Syndicate' } };
  assert.equal(followText(a, verbena).mage_names, '');
  assert.match(followText(a, bank).mage_names, /Prime: Primal Utility/);
  assert.doesNotMatch(followText(a, bank).mage_names, /Data/);
  assert.equal(followText(a, { ...a, inputs: { ...a.inputs, mage_char_name: 'X' } }).mage_names, undefined);
});
test('a Path typed as "Pyrotechnics" is Hellfire: its rituals, page and rules are found', () => {
  assert.equal(bookPath('Engineering'), 'Enchantment');
  assert.deepEqual(pathParts('Pyrotechnics (Science)'), { path: 'Hellfire', ability: 'Science' });
  assert.ok(ritualsFor(pathParts('Pyrotechnics').path, 2).some(r => r[0] === 'Hellblade'));
  assert.match(alsoCalled(st('mage'), 'Arcane'), /Cloaking/);
});
test('Assamite Sorcery is Thaumaturgy under another name (V20 p.440)', () => {
  assert.equal(magicOf('Assamite Sorcery'), 'Thaumaturgy');
  const s = st('vampire', { char_clan: 'Assamite Sorcerer', adv_0_0_name: 'Assamite Sorcery', paths: '', weakness_box: '' }, { adv_0_0_dots: 3 });
  assert.equal(clanOf(s), 'Assamite Sorcerer');
  assert.ok(choices(s, 'adv_0')[0].items.some(i => i.name === 'Assamite Sorcery'));
  assert.ok(courseGaps(s, computeCreation(s)).disciplines.includes('Choose your first path of Assamite Sorcery.'));
  assert.ok(!warnings(s, computeCreation(s)).some(w => /clan:/.test(w.key)));
  fillBloodPaths(s);
  assert.match(s.inputs.vampire_paths, / 3$/);
  assert.ok(!(courseGaps(s, computeCreation(s)).disciplines || []).some(t => /first path/.test(t)));
  assert.equal(clanOf(st('vampire', { char_clan: 'Assamite' })), 'Assamite');
});
test('names change nothing that is counted', () => {
  const a = st('mage', { char_affiliation: 'Syndicate', adv_1_0_name: 'Sanctum' }, { adv_1_0_dots: 2, arete_dots: 2, adv_0_prime: 1 }), b = structuredClone(a);
  setGroupNames(b, true);
  assert.deepEqual(computeCreation(a).freebies, computeCreation(b).freebies);
});
test('what a step hides is never remembered on another game\u2019s sheet', async () => {
  const fs = await import('node:fs'), css = fs.readFileSync(new URL('../assets/css/refresh.css', import.meta.url), 'utf8'), js = fs.readFileSync(new URL('../assets/js/steps.js', import.meta.url), 'utf8');
  assert.doesNotMatch(css, /\.sheet-wrapper:has\(/);
  assert.match(js, /document\.body\.classList\.toggle\('steps-bare'/);
});
test('a new werewolf starts at Rank 1, and a rank already written stays', () => {
  const st2 = (rank, moon) => ({ splat: 'werewolf', dots: {}, health: {}, inputs: { werewolf_rank_val: rank, werewolf_char_auspice: moon } });
  assert.equal(followText(st2('', ''), st2('', 'Ahroun')).werewolf_rank_val, '1 (Cliath)');
  assert.equal(followText(st2('2 (Fostern)', ''), st2('2 (Fostern)', 'Ahroun')).werewolf_rank_val, undefined);
});
