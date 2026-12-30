// node tools/samples/make.mjs ID ID   -> makes these characters from people.mjs again; new ones are always made, the others stay as they are
// node tools/samples/make.mjs --all   -> makes every one of them again (what the site fills in by itself may then differ)
import fs from 'node:fs';
import { PEOPLE } from './people.mjs';
import { LEGENDS } from './legends.mjs';
import { blank, traitsOf } from '../../tests/sheet-helper.mjs';
import { finishAll } from '../../assets/js/finish.js';
import { computeCreation } from '../../assets/js/creation.js';
import { courseGaps, liveWarnings } from '../../assets/js/course.js';
import { guidedSteps } from '../../assets/js/steps.js';
import { sanitizeImport } from '../../assets/js/import-guard.js';
import { resolveAttack, parseDamage, NO_ROLL, CAST } from '../../assets/js/combat.js';
import { commonRolls } from '../../assets/js/common-rolls.js';
import { startingPools, xpTotals } from '../../assets/js/tools.js';
import { purchases } from '../../assets/js/buy.js';
import { goodSpecialty, specialtyIdeas, birthrightText } from '../../assets/js/starters.js';
import { setGroupNames } from '../../assets/js/names.js';
import { fillBloodPaths } from '../../assets/js/people.js';
import { hasVitae } from '../../assets/js/addons.js';
import { VAMPIRE_GENERATION } from '../../assets/js/rules.js';
import { SAMPLE_CHARACTERS as NOW } from '../../assets/js/sampleCharacters.js';

const again = (id) => !NOW[id] || process.argv.includes('--all') || process.argv.includes(id);

let seed = 1;
const rng = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const ATTR = ['str', 'dex', 'sta', 'cha', 'man', 'app', 'per', 'int', 'wit'], LONG = ['Strength', 'Dexterity', 'Stamina', 'Charisma', 'Manipulation', 'Appearance', 'Perception', 'Intelligence', 'Wits'];
const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');
const parts = (s) => String(s || '').split(/,\s*(?![^(]*\))/).map(x => x.trim()).filter(Boolean).map(x => { const m = x.match(/^(.*?)\s+(\d+)$/); if (!m) throw new Error(`no number in "${x}"`); return [m[1], Number(m[2])]; });
// [difficulty, damage, range, rate, clip, conceal], from each book's own table
const WEAPON = {
  knife: { d: [4, 'Str+1L', 'Melee', '—', '—', 'P'], vampire: [4, 'Str+1L', 'Melee', '—', '—', 'J'] }, knifeC: { d: [6, 'Str+0L', 'Melee', '—', '—', 'P'] }, club: { d: [4, 'Str+2B', 'Melee', '—', '—', 'T'], other: [5, 'Str+2B', 'Melee', '—', '—', 'T'] }, bat: { d: [5, 'Str+2B', 'Melee', '—', '—', 'T'] },
  sap: { d: [4, 'Str+1B', 'Melee', '—', '—', 'P'] }, staff: { d: [6, 'Str+1B', 'Melee', '—', '—', 'N'] }, sword: { d: [6, 'Str+2L', 'Melee', '—', '—', 'T'] }, swordC: { d: [6, 'Str+2L', 'Melee', '—', '—', 'T'] }, axe: { d: [7, 'Str+3L', 'Melee', '—', '—', 'T'] },
  cleaver: { d: [6, 'Str+2L', 'Melee', '—', '—', 'J'] }, hammer: { d: [6, 'Str+2L', 'Melee', '—', '—', 'J'] }, maceC: { d: [6, 'Str+2L', 'Melee', '—', '—', 'N'] }, spearC: { d: [6, 'Str+1L', 'Melee', '—', '—', 'N'] }, bottle: { d: [6, 'Str+1L', 'Melee', '—', '—', 'P'] }, klaive: { d: [6, 'Str+2 Agg', 'Melee', '—', '—', 'J'] },
  knuckles: { d: [6, 'Str+0L', 'Melee', '—', '—', 'P'] }, pepper: { d: [3, 'Special', '3 yds', '1', '5', 'P'] }, taser: { d: [5, '5B', '5 yds', '1', '1', 'P'] }, smg: { d: [4, '4L', '50 yds', '3', '30+1', 'T'] },
  pistolL: { d: [4, '4L', '20 yds', '4', '17+1', 'P'] }, pistolH: { d: [5, '5L', '30 yds', '3', '7+1', 'J'] }, revolverL: { d: [4, '4L', '12 yds', '3', '6', 'P'] }, rifle: { d: [8, '8L', '200 yds', '1', '5+1', 'N'] }, shotgun: { d: [8, '8L', '20 yds', '1', '5+1', 'T'] },
  clawBite: { d: [6, 'Str+1 Agg', 'Close', '—', '—', 'N/A'] }, biteW: { d: [5, 'Str+1 Agg', 'Close', '—', '—', 'N/A'] }, clawV: { d: [6, 'Str+1 Agg', 'Close', '—', '—', 'N/A'] }, punchM: { d: [6, 'Str+0B', 'Close', '—', '—', 'N/A'] }, punchC: { d: [6, 'Str+0B', 'Close', '—', '—', 'N/A'] },
  none: { d: [6, '', 'Close', '—', '—', '—'] }
};
// Merits and Flaws with the points their book gives them. M20 and Wraith use what the older samples were checked for.
const COST = JSON.parse(fs.readFileSync(new URL('./merits.json', import.meta.url)));
const TYPE = COST.types;
const costBook = (p) => (p.sp === 'mortal' ? ({ Kinfolk: 'werewolf', Fomor: 'werewolf', Kinain: 'changeling', Enchanted: 'changeling', Consor: 'vampire', Acolyte: 'vampire' }[p.f.char_type] || 'vampire') : p.sp);

const problems = [];
function make(p) {
  const bad = (t) => problems.push(`${p.id}: ${t}`), sp = p.sp, st = blank(sp);
  seed = [...p.id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 2147483646, 7) + 1;
  const put = (k, v) => { st.inputs[`${sp}_${k}`] = String(v); }, dot = (id, v) => { if (!(id in st.dots)) bad(`no dots ${id}`); st.dots[id] = v; };
  put('char_name', p.name); put('char_player', 'Sample'); put('char_chronicle', p.chronicle);
  if (p.concept && sp !== 'changeling') put('char_concept', p.concept);
  if (p.life) put('char_life', p.life);
  if (p.nature) { put('char_nature', p.nature); put('char_demeanor', p.demeanor); }
  for (const [k, v] of Object.entries(p.f)) put(k, v);
  if (sp === 'changeling') { if (!p.f.birthright_box) put('birthright_box', birthrightText(p.f.char_kith)); }
  if (p.names) setGroupNames(st, true);
  ATTR.forEach((a, i) => { st.dots[`${sp}_attr_${a}`] = Math.max(1, Number(p.a[i])); });
  if (/nosferatu/i.test(p.f.char_clan || '')) st.dots.vampire_attr_app = 0;
  // the text on the sheet (Garou write "Animal-Ken")
  const abis = Object.keys(st.dots).filter(k => /_abi_\d_/.test(k) && !/_custom_/.test(k)), abi = (n) => abis.find(k => slug(k.replace(/^.*_abi_\d_/, '')) === slug(n));
  parts(p.abi).forEach(([n, v]) => { const id = abi(n); if (!id) bad(`no Ability ${n}`); else st.dots[id] = v; });
  const counts = [0, 0, 0];
  (p.custom || []).forEach(([c, n, v]) => { const g = { talent: 0, skill: 1, knowledge: 2 }[c], i = counts[g]++; put(`custom_abi_${g}_${i}_name`, n); st.dots[`${sp}_custom_abi_${g}_${i}_dots`] = v; });
  const row = (part, list) => list.forEach(([n, v], i) => { put(`adv_${part}_${i}_name`, n); st.dots[`${sp}_adv_${part}_${i}_dots`] = v; });
  const powerPart = { mortal: 0, vampire: 0, changeling: 1, wraith: 1 }[sp], backPart = { mortal: 1, vampire: 1, werewolf: 0, mage: 1, changeling: 0, wraith: 0 }[sp];
  if (p.pow) row(powerPart, parts(p.pow));
  if (p.arts) row(1, parts(p.arts));
  row(backPart, parts(p.bg));
  if (p.gifts) row(1, p.gifts.map(g => [g, 1]));
  if (sp === 'wraith') row(2, [...parts(p.passions), ...parts(p.fetters)]);
  Object.entries(p.spheres || {}).forEach(([k, v]) => dot(`mage_adv_0_${k}`, v));
  Object.entries(p.realms || {}).forEach(([k, v]) => dot(`changeling_adv_2_${k}`, v));
  if (p.virtues) Object.keys(st.dots).filter(k => k.startsWith(`${sp}_adv_2_`)).forEach((k, i) => { st.dots[k] = p.virtues[i]; });
  if (p.faith) st.dots.mortal_faith_dots = p.faith;
  // starting values that follow from the choices
  const start = startingPools(st)?.options?.[0]?.dots || {};
  Object.entries(start).forEach(([k, v]) => { if (k in st.dots) st.dots[k] = v; });
  if (p.arete) st.dots.mage_arete_dots = p.arete;
  if (p.startRenown || p.renown) ['glory', 'honor', 'wisdom'].forEach((r, i) => { st.dots[`werewolf_${r}_dots`] = (p.startRenown || p.renown)[i]; });
  Object.entries(p.pools || {}).forEach(([k, v]) => dot(`${sp}_${k}_dots`, v));
  const book = COST[costBook(p)];
  [['merit', p.merits], ['flaw', p.flaws]].forEach(([k, l]) => parts(l).forEach(([n, v], i) => {
    const key = n.replace(/\s*\(.*/, '').toLowerCase();
    if (!(book[k][key] || []).includes(v)) bad(`${k} ${n} ${v}: the book says ${book[k][key] || 'nothing'}`);
    put(`${k}_${i}_name`, n); put(`${k}_${i}_type`, TYPE[key] || 'Mental'); put(`${k}_${i}_cost`, `${v} pt.`);
  }));
  // what the attacks and rolls use is there, then dots that would cost too much give way: what has a specialty stays
  const used = new Set([...(p.fight || []).map(f => f[2].split(' + ')[1]), ...(p.saved || []).flatMap(r => r.slice(1, 3))].filter(Boolean).map(slug));
  abis.forEach(k => { if (used.has(slug(k.replace(/^.*_abi_\d_/, ''))) && !st.dots[k]) st.dots[k] = 1; });
  const kept = new Set(Object.keys(p.spec || {}).map(n => (LONG.includes(n) ? `${sp}_attr_${ATTR[LONG.indexOf(n)]}` : abi(n))));
  for (let i = 0; i < 60; i += 1) {
    const c = computeCreation(st);
    if (c.freebies.left >= 0 && !c.xp?.beyond) break;
    const now = c.freebies.used, can = Object.keys(st.dots).filter(k => /_(attr|abi_\d)_/.test(k) && !(kept.has(k) && st.dots[k] <= 4) && st.dots[k] > (/_attr_/.test(k) ? 2 : (used.has(slug(k.replace(/^.*_abi_\d_/, ''))) ? 1 : 0)));
    const saves = can.map(k => { st.dots[k] -= 1; const n = computeCreation(st).freebies.used; st.dots[k] += 1; return [k, now - n]; }).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1] || Number(st.dots[b[0]] === 1) - Number(st.dots[a[0]] === 1) || st.dots[b[0]] - st.dots[a[0]]);
    if (!saves.length) break;
    st.dots[saves[0][0]] -= 1;
  }
  const first = computeCreation(st);
  if (first.freebies.left < 0 || first.xp?.beyond) bad(`too many dots before filling: Freebies ${first.freebies.used}/${first.freebies.budget} ${first.freebies.parts.map(x => x.label + ' ' + x.pts)}`);
  const wrote = structuredClone(st);
  let out = finishAll(st, { role: p.role, traits: traitsOf, rng }).state;
  // the tidy-up may have moved a dot away from something an attack uses: it comes back from the same column
  abis.filter(k => used.has(slug(k.replace(/^.*_abi_\d_/, ''))) && !out.dots[k]).forEach(k => { const col = k.match(/_abi_\d_/)[0], from = abis.filter(x => x.includes(col) && !used.has(slug(x.replace(/^.*_abi_\d_/, ''))) && !kept.has(x) && out.dots[x] > 0).sort((a, b) => out.dots[a] - out.dots[b])[0]; if (from) { out.dots[from] -= 1; out.dots[k] = 1; } });
  if (sp === 'vampire') { const g = VAMPIRE_GENERATION[parseInt(p.f.char_gen, 10)]; out.inputs.vampire_blood_per_turn ||= String(g.perTurn).split('/')[0]; out.inputs.vampire_path_name ||= 'Humanity'; let left = p.blood || g.max; for (let i = 1; i <= 4; i += 1) { out.dots[`vampire_blood_sq${i}`] = Math.min(10, left); left -= out.dots[`vampire_blood_sq${i}`]; } }
  for (const [k, v] of Object.entries(wrote.inputs)) if (v && out.inputs[k] !== v) bad(`filling changed ${k}: ${v} > ${out.inputs[k]}`);
  for (const [k, v] of Object.entries(wrote.dots)) if (v > (out.dots[k] || 0) && !/_sq/.test(k) && !(/_abi_/.test(k) && v < 3)) bad(`filling lowered ${k}: ${v} > ${out.dots[k]}`);
  if (['wraith', 'mage'].includes(sp)) Object.entries(startingPools(out)?.options?.[0]?.dots || {}).forEach(([k, v]) => { if (/pathos|quint/.test(k)) out.dots[k] = v; });
  const c = computeCreation(out);
  if (c.freebies.used !== c.freebies.budget || c.attributes.left || c.abilities.left || c.traits.some(t => t.left)) bad(`does not add up: Freebies ${c.freebies.used}/${c.freebies.budget}, ${c.attributes.left} ${c.abilities.left} ${c.traits.map(t => t.label + t.left)}`);
  Object.values(courseGaps(out, c)).flat().forEach(t => bad(`rule: ${t}`));
  liveWarnings(out, c).filter(w => !w.agreed).forEach(w => bad(`note: ${w.text}`));
  guidedSteps(c, { state: out, name: p.name }).filter(s => !s.done).forEach(s => bad(`open: ${s.key} ${s.need}`));
  // later: XP
  const log = [];
  for (const n of p.up || []) {
    const all = purchases(out, traitsOf(out)), pool = { willpower: 'wp', rage: 'rage', gnosis: 'gnosis', arete: 'arete' }[slug(n)], o = (pool && all.find(x => x.id === `${sp}_${pool}_dots`)) || all.find(x => slug(x.name) === slug(n)) || all.find(x => slug(x.name).startsWith(slug(n)));
    if (!o) { bad(`cannot buy ${n}`); continue; }
    const clan = o.prices.find(x => /clan|affinity|guild/i.test(x.label)) || o.prices[0];
    out.dots[o.id] = o.to; log.push(['-', clan.xp, `${pool ? n : o.name} ${o.from} to ${o.to}`]);
  }
  (p.newGifts || []).forEach(([n, level, from]) => { const i = p.gifts.length; out.inputs[`${sp}_adv_1_${i}_name`] = n; out.dots[`${sp}_adv_1_${i}_dots`] = level; log.push(['-', level * 3, `Gift: ${n} (${from})`]); });
  (p.xpNote || []).forEach(([t, n]) => log.push(['-', n, t]));
  if (log.length) {
    const spent = log.reduce((s, e) => s + e[1], 0), earned = Math.ceil((spent + 2) / 5) * 5, a = Math.ceil(earned / 2);
    const list = [['+', a, 'First story'], ['+', earned - a, 'Second story'], ...log], t = xpTotals(list);
    out.inputs[`${sp}_xplog`] = JSON.stringify(list); out.inputs[`${sp}_exp_val`] = `${t.left} left (${t.earned} earned)`;
  }
  if (sp === 'vampire') fillBloodPaths(out);
  if (p.renown) ['glory', 'honor', 'wisdom'].forEach((r, i) => { out.dots[`werewolf_${r}_dots`] = p.renown[i]; out.dots[`werewolf_${r}_sq`] = 0; });
  liveWarnings(out, computeCreation(out)).filter(w => !w.agreed).forEach(w => bad(`after XP: ${w.text}`));
  dress(p, out, bad);
  return out;
}

/** Everything around the dots: words, attacks, rolls, stars and cards. Legends get the same. */
export function dress(p, out, bad) {
  const sp = p.sp, put = (k, v) => { out.inputs[`${sp}_${k}`] = String(v); };
  // full boxes, as at the start of a night
  for (const k of Object.keys(out.dots)) if (/_(wp|rage|gnosis|glamour|humanity|blood)_sq$/.test(k) && k.replace('_sq', '_dots') in out.dots && !p.legend) out.dots[k] = out.dots[k.replace('_sq', '_dots')];
  if (sp === 'mortal' && hasVitae(out) && !p.legend) out.dots.mortal_blood_sq = out.dots.mortal_blood_dots;
  if (sp === 'wraith' && !p.legend) { out.dots.wraith_corpus_dots = 10; out.dots.wraith_corpus_sq = 10; }
  if (p.resonance) ['dynamic', 'entropic', 'static'].forEach((r, i) => { if (`mage_resonance_${r}` in out.dots) out.dots[`mage_resonance_${r}`] = p.resonance[i]; });
  const all = traitsOf(out), id = (n) => (slug(n) === 'arete' ? 'mage_arete_dots' : slug(n) === 'willpower' ? `${sp}_wp_dots` : LONG.includes(n) ? `${sp}_attr_${ATTR[LONG.indexOf(n)]}` : all.find(t => slug(t.name) === slug(n) && !/_attr_/.test(t.id))?.id);
  const spec = { ...(p.spec || {}) };
  for (const [n, v] of Object.entries(spec)) {
    const at = id(n); if (!at) { bad(`specialty for unknown ${n}`); continue; }
    if ((out.dots[at] || 0) < 4) bad(`specialty for ${n} at ${out.dots[at]}`);
    if (!goodSpecialty(n, v)) bad(`specialty ${v}`);
    out.inputs[`${at.replace(/_dots$/, '')}_spec`] = v;
  }
  all.filter(t => /_(attr|abi_\d)_/.test(t.id) && !/_custom_/.test(t.id) && (out.dots[t.id] || 0) >= 4 && !out.inputs[`${t.id}_spec`]).forEach(t => { const n = LONG[ATTR.indexOf(t.id.replace(/^.*_attr_/, ''))] || t.name, l = specialtyIdeas(n); if (p.legend || !l.length) bad(`needs a specialty: ${n}`); else out.inputs[`${t.id}_spec`] = l[p.id.length % l.length]; });
  if (p.gear) { put('gear', p.gear); put('locations', p.places); put('history', p.hist); put('desc', p.desc); put('exp_bgs', p.bgs); }
  if (p.armor) ['class', 'rating', 'penalty', 'description'].forEach((k, i) => put(`armor_${k}`, p.armor[i]));
  const ability = all.filter(t => /_abi_/.test(t.id)).map(t => ({ id: t.id, val: out.dots[t.id], name: t.name }));
  const mark = (roll) => { if (/arete/i.test(roll)) return CAST; if (/^none$/.test(roll)) return NO_ROLL; const [a, b] = roll.split(' + '), x = ability.find(q => slug(q.name) === slug(b)); if (!x || !LONG.includes(a)) { bad(`attack roll ${roll}`); return ''; } if (!x.val) bad(`attack with ${b} 0`); return `${ATTR[LONG.indexOf(a)]}+${x.name}`; };
  (p.fight || []).forEach(([w, n, roll, dmg], i) => {
    const t = w === '=' ? null : (WEAPON[w][sp] || (WEAPON[w].other && sp !== 'vampire' && sp !== 'mortal' ? WEAPON[w].other : WEAPON[w].d));
    if (t) [n, t[0], dmg || t[1], t[2], t[3], t[4], t[5]].forEach((v, c) => put(`combat_${i}_${c}`, v));
    put(`combat_${i}_roll`, mark(roll));
    const d = out.inputs[`${sp}_combat_${i}_2`];
    if (/str|\d/i.test(d) && !parseDamage(d)) bad(`damage ${d}`);
    const r = resolveAttack({ name: out.inputs[`${sp}_combat_${i}_0`], range: '', rate: '', clip: '' }, out.inputs[`${sp}_combat_${i}_roll`], sp, ability.map(q => ({ id: q.id, val: q.val, name: q.name })));
    if (!r.chosen) bad(`attack ${n}: roll not taken`);
  });
  if (p.saved) out.savedRolls = p.saved.map(([name, a, b, mod, difficulty]) => { const l = [a, b].map(n => { const i = id(n); if (!i) bad(`saved roll: no ${n}`); else if (!out.dots[i]) bad(`saved roll ${name}: ${n} is 0`); return { id: i, name: n }; }); return { name, traits: l, mod, difficulty }; });
  if (p.card) out.powerCards = p.card.map(([power, name, page, cost, pool, a, b, difficulty, notes]) => ({ power: power.toLowerCase(), name, page, notes, cost, pool, traits: [a, b].filter(Boolean).map(n => { const i = id(n); if (!i) bad(`card ${name}: no ${n}`); return { id: i, name: n }; }), difficulty }));
  const ready = commonRolls(sp, k => k in out.dots), powers = all.filter(t => /_adv_/.test(t.id)).map(t => t.name);
  out.pinnedRolls = (p.pins || []).map(n => {
    const a = (p.fight || []).findIndex(f => f[1] === n), c = (out.powerCards || []).find(x => x.name === n), r = ready.find(x => x.name === n), w = powers.find(x => slug(x) === slug(n));
    if (a >= 0) return `Fight|${out.inputs[`${sp}_combat_${a}_0`]}`;
    if (c) return `Powers|${n}`;
    if (r) return `${r.group}|${n}`;
    if (w || ['Cast a cantrip', 'Resist frenzy', 'Drink vampire blood', 'Use a Path or psychic power', 'Call on True Faith'].includes(n)) return `Powers|${n}`;
    bad(`star ${n}`); return '';
  }).filter(Boolean);
  const check = sanitizeImport(JSON.parse(JSON.stringify(out)));
  if (check.kind !== 'single') bad(`the site refuses it: ${check.reason}`);
  else { for (const m of ['inputs', 'dots']) for (const [k, v] of Object.entries(out[m])) if (String(check.state[m][k]) !== String(v)) bad(`the site changes ${k}: ${v} > ${check.state[m][k]}`); if (check.rolls.length !== (out.savedRolls || []).length || check.cards.length !== (out.powerCards || []).length || check.pins.length !== out.pinnedRolls.length) bad('a roll, card or star is dropped'); }
}

/** What is empty needs no room in the file; the page clears the sheet first. */
const slim = (st) => ({ splat: st.splat, isTenDotMode: Boolean(st.isTenDotMode), inputs: Object.fromEntries(Object.entries(st.inputs).filter(([, v]) => v !== '')), dots: Object.fromEntries(Object.entries(st.dots).filter(([, v]) => v)), health: {}, ...(st.savedRolls ? { savedRolls: st.savedRolls } : {}), ...(st.powerCards ? { powerCards: st.powerCards } : {}), pinnedRolls: st.pinnedRolls });
const done = {}, tiers = {}, notes = {};
for (const p of PEOPLE) { done[p.id] = again(p.id) ? slim(make(p)) : NOW[p.id]; tiers[p.id] = p.tier; notes[p.id] = [p.name.replace(/“.*?” /, ''), p.tag, p.concept || p.life]; }
for (const p of LEGENDS) { const st = structuredClone(p.state); dress({ ...p, legend: true }, st, (t) => problems.push(`${p.id}: ${t}`)); done[p.id] = slim(st); tiers[p.id] = 'Legendary'; notes[p.id] = p.note; }
console.log(problems.join('\n') || 'every character adds up', `\n${Object.keys(done).length} characters`);
const order = ['mortal', 'vampire', 'werewolf', 'mage', 'changeling', 'wraith'], rank = ['Starter', 'Developed', 'Legendary'];
const ids = Object.keys(done).sort((a, b) => order.indexOf(done[a].splat) - order.indexOf(done[b].splat) || rank.indexOf(tiers[a]) - rank.indexOf(tiers[b]));
if (!problems.length || process.argv.includes('--force')) {
  fs.writeFileSync(new URL('../../assets/js/sampleCharacters.js', import.meta.url), `// Made by tools/samples/make.mjs from people.mjs and legends.mjs. Change those, not this file.\nexport const SAMPLE_CHARACTERS = {\n${ids.map(k => `${k}: ${JSON.stringify(done[k])}`).join(',\n')}\n};\n\n// Starter: fresh from creation. Developed: with XP spent. Legendary: far beyond.\nexport const SAMPLE_TIERS = ${JSON.stringify(Object.fromEntries(ids.map(k => [k, tiers[k]])))};\n// Name, kind and concept, for the start page and the list.\nexport const SAMPLE_NOTES = ${JSON.stringify(Object.fromEntries(ids.map(k => [k, notes[k]])))};\n`);
}

if (!problems.length) { // the list in the page
  const at = new URL('../../index.html', import.meta.url), page = fs.readFileSync(at, 'utf8'), LINE = { mortal: 'Human', vampire: 'Vampire (V20)', werewolf: 'Werewolf (W20)', mage: 'Mage (M20)', changeling: 'Changeling (C20)', wraith: 'Wraith (Wr20)' };
  const i = page.indexOf('<optgroup', page.indexOf('id="sampleCharSelect"')), j = page.indexOf('</select>', i);
  const list = order.map(sp => `<optgroup label="${LINE[sp]}">\n${ids.filter(k => done[k].splat === sp).map(k => `            <option value="${k}">[${tiers[k]}] ${notes[k][0]} (${notes[k][1]})</option>`).join('\n')}\n          </optgroup>`).join('\n          ');
  fs.writeFileSync(at, `${page.slice(0, i)}${list}\n        ${page.slice(j)}`);
}
