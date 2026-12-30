/**
 * finish.js: "Finish it for me" and "Fix these for me". No DOM.
 * Finishing walks the steps in order and gives each what it still needs. It keeps every choice that is a real one.
 * The one die a vampire rolls for Blood stays the player's to roll.
 */
import { fillStep, needMentor, dropOdd } from './fill.js';
import { mindRole } from './suggest.js';
import { computeCreation } from './creation.js';
import { course, courseGaps, warnings, tribeRules, pathParts, scattered, ritualList, ritualDots, sphereCap, isBatini, startingRenown, affinityOf } from './course.js';
import { agreements, bloodPath, magicOf, readPaths, writePaths, pathProblems, BLOOD_PATHS } from './paths.js';
import { follow } from './identity.js';
import { groupOf } from './starting.js';
import { rowsOn, CLAN_DISCIPLINES, clanOf } from './lists.js';
import { clearOdd, followText, planRituals, giveAbilities, fixAffinity, fillBloodPaths, fixVirtues } from './people.js';
import { humanType, psychicCap, faithDots, PATHS, PHENOMENA } from './human.js';
import { addonOf, familyCap, FOMOR_COMMON } from './addons.js';

const copy = (st) => ({ ...st, inputs: { ...st.inputs }, dots: { ...st.dots } });
const val = (st, id) => Number(st.dots?.[id]) || 0;
const norm = (s) => String(s).toLowerCase().replace(/[^a-z]/g, '');

/** Rules that a sheet breaks because something was changed later: the least that puts it right. Changes `st`. */
function putRight(st) {
  if (['vampire', 'mortal'].includes(st.splat)) fixVirtues(st);
  const sp = st.splat, yes = agreements(st), clear = (r) => { st.dots[r.id] = 0; st.inputs[r.id.replace(/_dots$/, '_name')] = ''; };
  if (sp === 'vampire') {
    const own = CLAN_DISCIPLINES[clanOf(st)], c = computeCreation(st), over = c.traits.find(t => t.label === 'Disciplines')?.over || 0;
    if (own) { const others = rowsOn(st, 'adv_0').filter(r => r.dots && !own.some(d => norm(r.name).startsWith(norm(d))) && !bloodPath(r.name) && !yes.has(`clan:${norm(r.name)}`)); if (others.reduce((s, r) => s + r.dots, 0) > over) others.forEach(clear); }
  }
  if (sp === 'vampire') { // later blood paths stay under the first one, as far as the book asks
    let list = readPaths(st.inputs.vampire_paths);
    for (const d of Object.keys(BLOOD_PATHS)) {
      const top = Math.min(5, rowsOn(st, 'adv_0').find(r => r.dots && magicOf(r.name) === d)?.dots || 0), wrong = new Set(pathProblems(list, d, top).map(p => p.key).filter(k => !yes.has(k)));
      if (!top || !wrong.size) continue;
      const rest = list.filter(p => p.of === d).slice(1), few = d === 'Thaumaturgy' ? (top < 2 ? 0 : 99) : (top < 3 ? 0 : 1);
      rest.forEach((p, i) => { p.dots = i >= few ? 0 : (d === 'Thaumaturgy' ? Math.min(p.dots, top - 1) : p.dots); });
      list = list.filter(p => p.dots > 0);
      st.inputs.vampire_paths = writePaths(list);
    }
  }
  const power = { mortal: 'adv_0', vampire: 'adv_0', changeling: 'adv_1', wraith: 'adv_1' }[sp]; // the same power on two lines: the higher one stays
  if (power) { const had = new Set(); rowsOn(st, power).filter(r => r.dots).sort((a, b) => b.dots - a.dots).forEach(r => { const k = norm(sp === 'mortal' ? pathParts(r.name).path : r.name); if (had.has(k)) clear(r); else had.add(k); }); }
  if (sp === 'werewolf') {
    const seen = new Set(); // one Gift written twice: the second line opens up for another
    rowsOn(st, 'adv_1').forEach(r => { const k = norm(r.name); if (seen.has(k)) clear(r); else seen.add(k); });
    rowsOn(st, 'adv_1').forEach(r => { if (!r.dots && rowsOn(st, 'adv_1').reduce((n, x) => n + x.dots, 0) < 3) st.dots[r.id] = 1; }); // chosen, but its dot was taken off
    const ids = ['glory', 'honor', 'wisdom'].map(k => `werewolf_${k}_dots`), sum = () => ids.reduce((s, id) => s + val(st, id), 0);
    if (sum() < 3) Object.assign(st.dots, startingRenown(st)); // set by the auspice; a Ragabash gets the rest where there is least
    while (sum() < 3) { const id = [...ids].sort((a, b) => val(st, a) - val(st, b))[0]; st.dots[id] = val(st, id) + 1; }
    const t = tribeRules(st);
    if (t) rowsOn(st, 'adv_0').filter(r => t.never.some(n => r.name.toLowerCase().startsWith(n.toLowerCase())) && !yes.has(`tribe:${norm(r.name)}`)).forEach(clear);
    if (t?.needs && !yes.has('tribe:needs')) { // make room for what the tribe needs
      let has = rowsOn(st, 'adv_0').find(r => /^pure breed/i.test(r.name))?.dots || 0;
      const left = () => computeCreation(st).traits.find(x => x.label === 'Backgrounds').left;
      while (has + left() < t.needs[1]) { const r = rowsOn(st, 'adv_0').filter(x => x.dots && !/^pure breed/i.test(x.name)).sort((a, b) => b.dots - a.dots)[0]; if (!r) break; if (r.dots === 1) clear(r); else st.dots[r.id] -= 1; has = rowsOn(st, 'adv_0').find(x => /^pure breed/i.test(x.name))?.dots || 0; }
    }
  }
  if (sp === 'mage') {
    const top = sphereCap(st);
    Object.keys(st.dots).filter(k => k.startsWith('mage_adv_0_') && val(st, k) > top && !yes.has(`sphere:${norm(k.replace('mage_adv_0_', ''))}`)).forEach(k => { st.dots[k] = top; });
    if (isBatini(st) && !yes.has('batini')) st.dots.mage_adv_0_entropy = 0;
  }
  if (sp === 'mage' && !yes.has('affinity')) { // one dot moves to the group's own Sphere
    const aff = affinityOf(st), id = (n) => `mage_adv_0_${n}`, most = Object.keys(st.dots).filter(k => k.startsWith('mage_adv_0_') && val(st, k)).sort((a, b) => val(st, b) - val(st, a))[0];
    if (Array.isArray(aff) && aff.length && most && !aff.some(n => val(st, id(n)))) { st.dots[most] -= 1; st.dots[id(aff.find(n => n !== 'entropy') || aff[0])] = 1; }
  }
  const kind = humanType(st)?.key;
  if (['Psychic', 'Sorcerer'].includes(kind) && !yes.has('mixed')) { // the powers of the other kind go
    const other = new Set((kind === 'Psychic' ? PATHS : PHENOMENA).map(([n]) => norm(n)));
    rowsOn(st, 'adv_0').filter(r => other.has(norm(pathParts(r.name).path))).forEach(clear);
  }
  needMentor(st, yes);
  if (addonOf(st)) {
    Object.keys(st.dots).filter(k => familyCap(st, k) && val(st, k) > familyCap(st, k) && !yes.has('family')).forEach(k => { st.dots[k] = familyCap(st, k); });
    for (let i = 0; i < 12; i += 1) { // what belongs to another kind, or goes too high, makes room
      const w = warnings(st, computeCreation(st)).find(x => x.stops && !x.agreed && /^(row|clan|cap|tribe|arts|heave|common|heritage|potence)/.test(x.key)), rows = rowsOn(st, 'adv_0').filter(r => r.dots), backs = rowsOn(st, 'adv_1').filter(r => r.dots);
      if (!w) break;
      const key = w.key.split(':')[1] || '', hit = [...rows, ...(w.step === 'backgrounds' ? backs : [])].find(r => norm(r.name) === key);
      if (/^(row|clan)/.test(w.key) && hit) clear(hit);
      else if (/^cap/.test(w.key) && hit) st.dots[hit.id] -= 1;
      else if (w.key === 'tribe:most') { const r = backs.find(x => /^resources/i.test(x.name)); if (!r) break; st.dots[r.id] = 3; }
      else if (w.key === 'tribe:needs') { if (computeCreation(st).traits.find(t => t.label === 'Backgrounds').left > 0) break; const r = [...backs].sort((a, b) => b.dots - a.dots)[0]; if (!r) break; if (r.dots === 1) clear(r); else st.dots[r.id] -= 1; }
      else if (/^tribe/.test(w.key) && hit) clear(hit);
      else if (w.key === 'heave') { const r = rows.find(x => /^hazardous heave/i.test(x.name)); if (!r) break; clear(r); }
      else if (['potence', 'common', 'heritage', 'arts'].includes(w.key)) { const r = rows.filter(x => !(w.key === 'common' && FOMOR_COMMON.includes(x.name)))[rows.length - 1] || rows[rows.length - 1]; if (!r || computeCreation(st).traits.some(t => ['Disciplines', 'Powers', 'Realms'].includes(t.label) && t.left > 0 && w.key !== 'arts')) break; clear(r); }
      else break;
    }
  }
  const type = humanType(st)?.key;
  if (type === 'Psychic') { const top = psychicCap(val(st, 'mortal_wp_dots')); rowsOn(st, 'adv_0').filter(r => r.dots > top && !yes.has(`cap:${norm(r.name)}`)).forEach(r => { st.dots[r.id] = top; }); }
  if (type === 'Sorcerer') { giveAbilities(st); }
}

/** True Faith costs 7 Freebies and is what that kind of human is about. When they are gone, the highest dots bought with them make room. */
function makeRoomForFaith(st) {
  if (humanType(st)?.key !== 'True Faith' || faithDots(st)) return;
  const used = () => computeCreation(st).freebies.used;
  for (let i = 0; i < 200 && computeCreation(st).freebies.left < 7; i += 1) {
    const now = used();
    const id = Object.keys(st.dots).filter(k => /_(attr|abi|custom_abi|adv)_|_wp_dots$|humanity_dots$/.test(k) && val(st, k) > (/_attr_|_adv_2_|_wp_|humanity/.test(k) ? 1 : 0)).sort((a, b) => val(st, b) - val(st, a)).find(k => { st.dots[k] -= 1; const less = used() < now; st.dots[k] += 1; return less; });
    if (!id) return;
    st.dots[id] -= 1;
  }
}

/** One step. When something there breaks a rule, adding dots can't help, so that is put right first. */
export function fillOrMend(state, step, options) {
  const f = fillStep(state, step, options), gaps = (st) => (courseGaps(st, computeCreation(st))[step] || []).length;
  if (f.added && !gaps(f.state)) return f;
  // a clan or auspice that is no real word leaves nothing to choose from
  const base = ['concept', 'who', 'attributes', 'abilities', 'freebies'].includes(step) ? copy(state) : fillStep(state, 'who', options).state;
  putRight(base);
  if (step === 'freebies') makeRoomForFaith(base);
  const again = fillStep(base, step, { ...options, traits: options.traits.map(t => ({ ...t, val: t.id in base.dots ? base.dots[t.id] : t.val })) });
  return gaps(again.state) < gaps(f.state) || (!f.added && JSON.stringify(again.state.dots) !== JSON.stringify(state.dots)) ? { ...again, added: again.added || 1 } : f;
}

/** 'attributes' or 'abilities' when a starting dot is still free there. */
const guidedGap = (st) => { const c = computeCreation(st); return ['attributes', 'abilities'].find(k => c[k].groups.some(g => g.left > 0)); };

/** Everything still missing, in the order of the steps. `traits(st)` lists the traits of the sheet. Returns { state, role }. */
export function finishAll(state, { role = '', traits, rng = Math.random, freebies = true } = {}) {
  let st = copy(state), key = role;
  const kept = new Set(Object.keys(state.dots).filter(k => /_abi_/.test(k) && val(state, k))); // set by the player
  const run = (step, groups) => {
    const f = fillStep(st, step, { role: key, traits: traits(st), rng, ...(groups ? { groups } : {}) });
    const next = f.state;
    Object.assign(next.dots, follow(st, next));
    Object.assign(next.inputs, followText(st, next));
    st = next;
    if (!key && !mindRole(st, '')) key = f.role.key; // nobody said who this is: the first guess stays the same to the end
  };
  ['adv_0', 'adv_1', 'adv_2'].forEach(part => clearOdd(st, part));
  run('concept'); run('who');
  dropOdd(st);
  run('attributes'); run('abilities');
  st = mend(st, { role: key, traits, only: 'abilities', kept }).state;
  for (let pass = 0; pass < 2; pass += 1) {
    putRight(st);
    for (const s of course(st)) if (s.groups.length) run(s.key, s.groups);
    if (st.splat === 'vampire') fillBloodPaths(st);
    if (!Object.keys(courseGaps(st, computeCreation(st))).some(k => !['freebies', 'blood'].includes(k))) break;
  }
  if (st.splat === 'vampire') run('blood');
  if (freebies) makeRoomForFaith(st);
  if (freebies && computeCreation(st).freebies.left > 0) {
    run('freebies');
  }
  // a dot bought in one group can make it the bigger one, and leave a starting dot free in another
  for (let i = 0; i < 2; i += 1) { const gap = guidedGap(st); if (!gap) break; run(gap); }
  if (freebies && computeCreation(st).freebies.left > 0) run('freebies'); // that may have made something cheaper
  if (st.splat === 'vampire') fillBloodPaths(st);
  return { state: st, role: key };
}

/* ---------- weak spots, put right with the dots that are there ---------- */

const FIGHT = ['brawl', 'melee', 'firearms', 'martialarts'], HIDE = ['stealth'], NOTICE = ['alertness', 'awareness'];
const TALK = ['subterfuge', 'empathy', 'leadership', 'expression', 'intimidation', 'etiquette', 'persuasion', 'streetwise'];

/**
 * Moves starting dots from what this person hardly needs to what would get them killed. Nothing is bought.
 * Returns { state, moved: ['Alertness 0 to 1'] }.
 */
export function mend(state, { role = '', traits, only = '', kept = new Set() } = {}) {
  const st = copy(state), before = state, all = traits(st).filter(t => /_abi_/.test(t.id) && !/_custom_/.test(t.id));
  const c = computeCreation(st);
  if (!c.abilities.started) return { state: st, moved: [] };
  const by = (id) => all.find(t => norm(t.name) === id), v = (id) => (by(id) ? val(st, by(id).id) : 0), top = (ids) => Math.max(0, ...ids.map(v));
  const magic = new Set(rowsOn(st, 'adv_0').map(r => norm(pathParts(r.name).ability)).filter(Boolean));
  const liked = new Set(mindRole(state, role)?.picks || []);
  const needed = new Set();
  const lift = (id, to) => {
    const t = by(id);
    if (!t) return false;
    const group = groupOf(st, t.id)?.label;
    const spare = () => all.filter(o => o.id !== t.id && !kept.has(o.id) && groupOf(st, o.id)?.label === group && val(st, o.id) > 0 && val(st, o.id) <= 3 && !needed.has(norm(o.name)) && !(st.splat === 'mortal' && magic.has(norm(o.name))))
      .sort((a, b) => Number(liked.has(norm(a.name))) - Number(liked.has(norm(b.name))) || val(st, a.id) - val(st, b.id))[0];
    while (val(st, t.id) < to) { const o = spare(); if (!o) return val(st, t.id) > val(before, t.id); st.dots[o.id] -= 1; st.dots[t.id] = val(st, t.id) + 1; }
    return true;
  };
  const best = (ids) => [...ids].filter(by).sort((a, b) => v(b) - v(a) || Number(liked.has(b)) - Number(liked.has(a)));
  const guard = (ids, n) => ids.filter(i => v(i) >= n).slice(0, 1).forEach(i => needed.add(i));
  if (!c.abilities.left) {
    if (st.splat === 'changeling' && !v('kenning')) { lift('kenning', 1); } needed.add('kenning');
    if (top(NOTICE) < 1) lift('alertness', 1);
    NOTICE.forEach(i => { if (v(i)) needed.add(i); });
    if (top(FIGHT) < 2 && top(HIDE) < 2) best([...FIGHT, ...HIDE]).some(i => lift(i, 2) && v(i) >= 2);
    guard([...FIGHT, ...HIDE], 2);
    if (top(TALK) < 2 && val(st, `${st.splat}_attr_app`) < 3) best(TALK).some(i => lift(i, 2) && v(i) >= 2);
    guard(TALK, 2);
    const dodge = 3 - val(st, `${st.splat}_attr_dex`);
    if (v('athletics') < dodge) lift('athletics', Math.min(3, dodge));
  }
  if (!only) gather(st);
  const moved = Object.keys(st.dots).filter(k => val(st, k) !== val(before, k)).map(k => ({ id: k, from: val(before, k), to: val(st, k) }));
  return { state: st, moved };
}

/** Five powers of one dot each become two that work. */
function gather(st) {
  const r = scattered(st);
  if (!r.length) return;
  const extras = Math.max(0, ritualList(st).length - ritualDots(st)), type = humanType(st)?.key, total = r.reduce((s, x) => s + x.dots, 0), order = [...r].sort((a, b) => b.dots - a.dots);
  const best = Object.fromEntries(Object.keys(st.dots).filter(k => /_abi_/.test(k)).map(k => [norm(k.replace(/^.*_abi_\d_/, '')), val(st, k)]));
  const max = (x) => (type === 'Sorcerer' ? best[norm(pathParts(x.name).ability)] || 1 : (type === 'Psychic' ? psychicCap(val(st, 'mortal_wp_dots')) : 3));
  let left = total;
  order.forEach(x => { st.dots[x.id] = 0; });
  for (const x of order) { const n = Math.min(left, 3, max(x)); st.dots[x.id] = n; left -= n; if (!n) st.inputs[x.id.replace(/_dots$/, '_name')] = ''; }
  if (type === 'Sorcerer') { fixAffinity(st); planRituals(st, { extras }); }
}
