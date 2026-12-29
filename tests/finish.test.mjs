import { ADDONS } from '../assets/js/addons.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { blank, traitsOf } from './sheet-helper.mjs';
import { finishAll, mend } from '../assets/js/finish.js';
import { guidedSteps } from '../assets/js/steps.js';
import { computeCreation } from '../assets/js/creation.js';
import { advice, ritualList, scattered, courseGaps } from '../assets/js/course.js';
import { sensible } from '../assets/js/sense.js';
import { IDENTITY, follow } from '../assets/js/identity.js';
import { QUICK_ROLES } from '../assets/js/quickstart.js';
import { giftSources, giftNames, rowsOn, giftPage } from '../assets/js/lists.js';
import { GIFTS, GIFT_SOURCES, RITUALS, FELLOWSHIPS, PARADIGMS, PRACTICES, INSTRUMENTS, GROUP_FOCUS, ARCHETYPES, WEAKNESS, birthrightText } from '../assets/js/starters.js';
import { TYPE_AHEAD } from '../assets/js/words.js';
import { PATHS } from '../assets/js/human.js';

let seed = Number(process.env.SEED) || 7;
const RUNS = Number(process.env.RUNS) || 12;
const rng = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const pick = (l) => l[Math.floor(rng() * l.length)];
const JUNK = ['4', 'idk?', 'asdf', '???', 'x', 'lol', '1', 'none', 'aaaa', 'qwerty', '-', 'no idea'];
/** Somebody who types whatever and clicks dots without reading. */
function mess(sp, type) {
  const st = blank(sp);
  if (type) st.inputs.mortal_char_type = type;
  for (const f of IDENTITY[sp] || []) if (f.key !== 'char_type' && rng() < 0.6) st.inputs[`${sp}_${f.key}`] = rng() < 0.15 ? pick(JUNK) : pick(f.options)[0];
  Object.assign(st.dots, follow(blank(sp), st));
  for (const k of Object.keys(st.inputs)) if (/char_(name|concept|nature|demeanor|court|legacies|essence|life|death|affiliation)|cast|affinity|rituals|focus|birthright|antithesis|weakness/.test(k) && !/char_affiliation/.test(sp === 'mage' ? k : '') && rng() < 0.5) st.inputs[k] = /rituals/.test(k) ? Array.from({ length: 1 + Math.floor(rng() * 7) }, () => pick(JUNK)).join('\n') : pick(JUNK);
  for (const k of Object.keys(st.inputs)) if (/_adv_\d_\d+_name$/.test(k) && rng() < 0.12) { st.inputs[k] = pick(JUNK); st.dots[k.replace(/_name$/, '_dots')] = 1; }
  if (rng() < 0.2) { const k = Object.keys(st.inputs).find(x => /_flaw_0_cost$/.test(x)); if (k) st.inputs[k] = '7'; }
  return st;
}
const KINDS = [['mortal', 'Ordinary'], ['mortal', 'Sorcerer'], ['mortal', 'Psychic'], ['mortal', 'True Faith'], ['mortal', ''], ...Object.keys(ADDONS).map(t => ['mortal', t]), ['vampire'], ['werewolf'], ['mage'], ['changeling'], ['wraith']];
/** An outside look at the sheet: nothing here asks the site whether it is content. */
function wrong(st) {
  const sp = st.splat, t = (k) => st.inputs[`${sp}_${k}`] || '', out = [];
  const c = computeCreation(st);
  for (const k of ['char_name', ...{ mortal: ['char_concept', 'char_nature', 'char_demeanor'], vampire: ['char_concept', 'char_nature', 'char_demeanor', 'weakness_box'], werewolf: ['char_concept'], mage: ['char_concept', 'char_nature', 'char_essence', 'focus_paradigm', 'focus_practice'], changeling: ['char_court', 'char_legacies', 'birthright_box', 'antithesis'], wraith: ['char_life', 'char_death', 'char_nature'] }[sp]]) if (t(k).replace(/[^\p{L}]/gu, '').length < 3 || JUNK.includes(t(k))) out.push(`${k}=${t(k)}`);
  if (c.attributes.left || c.abilities.left) out.push('dots left');
  for (const x of c.traits) if (x.left) out.push(`${x.label} ${x.left} left`);
  if (c.freebies.left < 0) out.push('overspent');
  for (const r of ['adv_0', 'adv_1', 'adv_2'].flatMap(p => rowsOn(st, p))) if (JUNK.includes(r.name)) out.push(`row ${r.name}`);
  const names = ['adv_0', 'adv_1', 'adv_2'].flatMap(p => rowsOn(st, p)).map(r => r.name.toLowerCase());
  if (new Set(names).size < names.length) out.push('a row twice');
  if (st.inputs.mortal_char_type === 'Sorcerer') {
    const paths = rowsOn(st, 'adv_0'), r = ritualList(st), dots = paths.reduce((s, p) => s + p.dots, 0);
    if (r.length !== dots) out.push(`${r.length} rituals for ${dots} dots`);
    if (r.some(x => JUNK.includes(x.name) || !x.path)) out.push('ritual');
    if (!paths.some(p => p.name.startsWith(t('affinity')))) { const f = FELLOWSHIPS.find(y => y[0] === t('char_affiliation')); if (!f?.[3].includes(t('affinity'))) out.push(`affinity ${t('affinity')}`); }
    if (!paths.every(p => /\([A-Z]/.test(p.name))) out.push('path without Ability');
    if (!(st.dots[`mortal_attr_${t('cast_attr').slice(0, 3).toLowerCase()}`] > 0)) out.push('cast');
  }
  if (sp === 'werewolf') for (const g of giftSources(st)) if (!rowsOn(st, 'adv_1').some(r => giftNames(g).includes(r.name))) out.push(`no ${g.kind} Gift`);
  if (sp === 'mage' && t('focus_instruments').split(',').filter(x => x.trim().length > 2).length < 7) out.push('instruments');
  const low = advice(st, c).filter(a => /neither fight|Alertness|easy to hit|powers and none|scene is about talking/.test(a));
  if (low.length) out.push(...low);
  return out;
}

test('nonsense is told apart from an answer', () => {
  for (const s of [...JUNK, 'IDK', 'i dont know', 'test', 'n/a', 'hjkl', 'xxxx', '123', '...', 'ENTAH', '   ']) assert.equal(sensible(s), false, s);
  for (const s of ['Healing', 'Low Self-Image', 'Jo Vance', 'Schwartz', 'Knightsbridge', 'Ayu', 'Nguyen', '夜', 'Ольга', 'cop', 'Dr. No', 'Lyn', 'my old house', 'Testament of Ruth', 'Whatever It Takes', 'Asdis', 'Awareness', 'Tywyn']) assert.equal(sensible(s), true, s);
  assert.equal(sensible('Bo', 2), true);
});
test('from any mess, in every game, one press gives a sheet that stands up', () => {
  const bad = {};
  for (const [sp, type] of KINDS) for (let i = 0; i < RUNS; i += 1) {
    const { state } = finishAll(mess(sp, type), { traits: traitsOf, rng, role: rng() < 0.4 ? pick(QUICK_ROLES).key : '' });
    if (sp === 'vampire') state.dots.vampire_blood_sq1 = 5; // the player's own die
    const w = wrong(state), open = guidedSteps(computeCreation(state), { state, name: state.inputs[`${sp}_char_name`], affordable: false }).filter(s => !s.done);
    if (w.length || open.length) (bad[`${sp} ${type || ''}`] ||= []).push([...w, ...open.map(o => `${o.key}: ${o.need}`)].join(' | '));
  }
  assert.deepEqual(Object.fromEntries(Object.entries(bad).map(([k, v]) => [k, [v.length, ...new Set(v)].slice(0, 5)])), {});
});
test('finishing keeps every real choice', () => {
  const st = blank('mortal');
  Object.assign(st.inputs, { mortal_char_type: 'Sorcerer', mortal_char_name: 'Alan Rickman', mortal_char_affiliation: 'The Arcanum', mortal_adv_0_0_name: 'Alchemy (Science)', mortal_rituals: 'Stronger spell (Alchemy 1)\n4\n4' });
  Object.assign(st.dots, { mortal_adv_0_0_dots: 1, mortal_abi_2_science: 2, mortal_attr_int: 4 });
  const { state } = finishAll(st, { traits: traitsOf, rng, role: 'scholar' });
  assert.equal(state.inputs.mortal_char_name, 'Alan Rickman');
  assert.equal(state.inputs.mortal_char_affiliation, 'The Arcanum');
  assert.match(state.inputs.mortal_adv_0_0_name, /^Alchemy \(/);
  assert.match(state.inputs.mortal_rituals, /Stronger spell \(Alchemy 1\)/);
  assert.ok(!/^4$/m.test(state.inputs.mortal_rituals));
  assert.ok(state.dots.mortal_attr_int >= 4);
  for (const k of Object.keys(st.dots)) if (/_abi_|_attr_/.test(k)) assert.ok(state.dots[k] >= Math.min(st.dots[k], 3) || st.dots[k] === 0, k);
});
test('the sheet the author made as a lost player is stopped, and can be put right', () => {
  const st = finishAll(blankSorcerer(), { traits: traitsOf, rng, role: 'face', freebies: false }).state;
  ['Alchemy', 'Conjuration', 'Conveyance', 'Divination', 'Ephemera'].forEach((p, i) => { st.inputs[`mortal_adv_0_${i}_name`] = `${p} (Academics)`; st.dots[`mortal_adv_0_${i}_dots`] = 1; });
  Object.assign(st.inputs, { mortal_affinity: 'idk?', mortal_rituals: '4\n4\n4\n4\n4' });
  st.dots.mortal_abi_2_academics = Math.max(3, st.dots.mortal_abi_2_academics);
  const gaps = courseGaps(st, computeCreation(st)).powers.join(' ');
  assert.match(gaps, /comes easiest/); assert.match(gaps, /5 more rituals/);
  assert.equal(scattered(st).length, 5);
  const m = mend(st, { traits: traitsOf, role: 'face' }).state;
  assert.equal(scattered(m).length, 0);
  assert.equal(computeCreation(m).freebies.used, computeCreation(st).freebies.used - 0);
});
function blankSorcerer() { const st = blank('mortal'); st.inputs.mortal_char_type = 'Sorcerer'; return st; }
test('mending moves dots and buys nothing', () => {
  for (const [sp, type] of KINDS) for (let i = 0; i < 25; i += 1) {
    const st = blank(sp); if (type) st.inputs.mortal_char_type = type;
    const ids = Object.keys(st.dots).filter(k => /_abi_\d_/.test(k) && !/custom/.test(k)), c0 = computeCreation(st);
    for (let n = 0; n < 400 && computeCreation(st).abilities.left; n += 1) { const k = pick(ids), was = st.dots[k]; if (was >= 3) continue; st.dots[k] += 1; if (computeCreation(st).freebies.used > c0.freebies.used) st.dots[k] = was; }
    const m = mend(st, { traits: traitsOf, role: pick(QUICK_ROLES).key }).state, a = computeCreation(st), b = computeCreation(m);
    assert.equal(b.freebies.used, a.freebies.used); assert.equal(b.abilities.left, 0);
    assert.deepEqual(advice(m, b).filter(t => /neither fight|Alertness/.test(t)), [], sp);
  }
});
test('every list a player picks from is complete', () => {
  for (const [src, names] of Object.entries(GIFT_SOURCES)) { assert.equal(names.length, 5, src); names.forEach(n => assert.ok(GIFTS[n] && giftPage(n), n)); }
  for (const f of ['char_breed', 'char_auspice', 'char_tribe'].map(k => IDENTITY.werewolf.find(x => x.key === k))) for (const [o] of f.options) assert.equal(giftNames(giftSources({ inputs: { [`werewolf_${f.key}`]: o } }).find(s => s.who)).length, 5, o);
  const paths = PATHS.map(p => p[0]);
  Object.keys(RITUALS).forEach(p => assert.ok(paths.includes(p), p));
  FELLOWSHIPS.forEach(f => f[3].forEach(p => assert.ok(paths.includes(p), p)));
  for (const [, belief, practice, tools] of GROUP_FOCUS) { assert.ok(PARADIGMS[belief], belief); assert.ok(PRACTICES[practice], practice); assert.equal(tools.split(', ').length, 7); tools.split(', ').forEach(t => assert.ok(INSTRUMENTS.includes(t), t)); }
  Object.values(TYPE_AHEAD).forEach(f => [...(f.char_nature || []), ...(f.char_demeanor || [])].forEach(n => assert.ok(ARCHETYPES[n], n)));
  IDENTITY.vampire[0].options.forEach(([c]) => assert.ok(WEAKNESS[c], c));
  IDENTITY.changeling[1].options.forEach(([k]) => assert.ok(birthrightText(k), k));
});
test('odd sheets that once could not be finished', () => {
  const run = (sp, type, change) => { const st = mess(sp, type); change(st); const { state } = finishAll(st, { traits: traitsOf, rng }); if (sp === 'vampire') state.dots.vampire_blood_sq1 = 5; return guidedSteps(computeCreation(state), { state, name: 'x', affordable: false }).filter(s => !s.done).map(s => s.need); };
  for (let i = 0; i < 6; i += 1) {
    assert.deepEqual(run('werewolf', '', st => { st.inputs.werewolf_adv_1_0_name = st.inputs.werewolf_adv_1_1_name = 'Persuasion'; st.dots.werewolf_adv_1_0_dots = st.dots.werewolf_adv_1_1_dots = 1; st.dots.werewolf_glory_dots = 1; }), []);
    assert.deepEqual(run('changeling', '', st => { st.inputs.changeling_char_kith = 'Satyr'; st.dots.changeling_attr_sta = 1; }), []);
    assert.deepEqual(run('vampire', '', st => { st.dots.vampire_adv_2_courage = 0; }), []);
    assert.deepEqual(run('mortal', 'True Faith', st => { Object.keys(st.dots).filter(k => /_abi_0_/.test(k)).forEach(k => { st.dots[k] = 5; }); }), []);
  }
});

test('a change of mind after everything is spent can still be put right', () => {
  const bad = {}, lists = { vampire: ['char_clan'], werewolf: ['char_breed', 'char_auspice', 'char_tribe'], mage: ['char_affiliation'], changeling: ['char_seeming', 'char_kith'], mortal: ['char_type'] };
  const humans = KINDS.filter(k => k[0] === 'mortal').map(k => k[1]);
  for (const [sp, type] of KINDS.filter(k => lists[k[0]])) for (let i = 0; i < Math.min(RUNS, Number(process.env.RUNS) || 3); i += 1) {
    const first = finishAll({ ...blank(sp), inputs: { ...blank(sp).inputs, ...(type ? { mortal_char_type: type } : {}) } }, { traits: traitsOf, rng }).state;
    const key = pick(lists[sp]), options = sp === 'mortal' ? humans : IDENTITY[sp].find(f => f.key === key).options.map(o => o[0]);
    const was = first.inputs[`${sp}_${key}`], now = pick(options);
    first.inputs[`${sp}_${key}`] = now;
    if (sp === 'mage') { const ids = Object.keys(first.dots).filter(k => k.startsWith('mage_adv_0_')); ids.forEach(k => { first.dots[k] = 0; }); ids.sort(() => rng() - 0.5).slice(0, 6).forEach(k => { first.dots[k] = 1; }); }
    const { state } = finishAll(first, { traits: traitsOf, rng });
    if (sp === 'vampire') state.dots.vampire_blood_sq1 = 5;
    const open = guidedSteps(computeCreation(state), { state, name: 'x', affordable: false }).filter(s => !s.done && s.key !== 'freebies');
    if (open.length) (bad[`${sp} ${key}`] ||= []).push(`${was} > ${now}: ${open.map(o => `${o.key}: ${o.need}`).join(' | ')}`);
  }
  assert.deepEqual(Object.fromEntries(Object.entries(bad).map(([k, v]) => [k, [v.length, ...new Set(v)].slice(0, 9)])), {});
});

test('blood paths that break the order of the book are put right', () => {
  for (const [d, dots, paths] of [['Thaumaturgy', 2, 'Weather Control 2, The Path of Technomancy 2'], ['Thaumaturgy', 1, 'Path of Blood 1, The Lure of Flames 1'], ['Thaumaturgy', 3, 'Path of Blood 3, The Lure of Flames 5'], ['Necromancy', 2, 'The Sepulchre Path 2, The Ash Path 1'], ['Necromancy', 3, 'The Sepulchre Path 3, The Ash Path 1, The Bone Path 2']]) {
    const st = blank('vampire');
    Object.assign(st.inputs, { vampire_char_clan: d === 'Necromancy' ? 'Giovanni' : 'Tremere', vampire_adv_0_0_name: d, vampire_paths: paths });
    st.dots.vampire_adv_0_0_dots = dots;
    const { state } = finishAll(st, { traits: traitsOf, rng });
    assert.deepEqual((courseGaps(state, computeCreation(state)).disciplines || []), [], paths);
    assert.ok(state.inputs.vampire_paths.startsWith(paths.split(/ \d/)[0]), state.inputs.vampire_paths);
  }
});
