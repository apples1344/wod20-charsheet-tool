/**
 * fill.js: "Fill the rest for me". Places what one step still has to give, around the dots that are already there.
 * It never lowers or renames anything, and leaves names, clans, Gifts, Merits and Flaws to the player. No DOM.
 * The types are this project's own (quickstart.js).
 */
import { agreements } from './paths.js';
import { sensible } from './sense.js';
import { QUICK_ROLES } from './quickstart.js';
import { computeCreation } from './creation.js';
import { groupOf } from './starting.js';
import { freebieOffers } from './buy.js';
import { follow } from './identity.js';
import { noLooks, kithDots, affinityOf, isBatini, sphereCap, backgroundNote, MAGIC_ABILITIES, startingRenown, ruleLimit, courseGaps } from './course.js';
import { CLAN_DISCIPLINES, clanOf, choices, rowsOn, rowFor, setRow } from './lists.js';
import { BACKGROUNDS, leanings, suitPowers, suitBackgrounds } from './suggest.js';
import { addonOf, familyCap, familyOf, kinTribe, typeOf } from './addons.js';
import { jobOf } from './suggest.js';
import { fillPerson, fillWho, fillWeakness, fillBirthright, fillFocus, fillGifts, fillNumina, fillTouched, fillGhost, fillBloodPaths, fixVirtues, clearOdd, planRituals } from './people.js';

const WRITTEN = ['Numina', 'Powers', 'Bestowments', 'Gifts', 'Focus', 'Birthright', 'Arcanoi', 'Passions'];
const FILLS = ['Backgrounds', 'Virtues', 'Disciplines', 'Arts', 'Realms', 'Spheres', 'Renown', ...WRITTEN];
/** Whether a step holds anything this can place. The rest is the player's to choose. */
export const canFill = (step, groups = []) => ['concept', 'who', 'attributes', 'abilities', 'freebies'].includes(step) || (groups || []).some(g => FILLS.includes(g));
const CATS = { Physical: ['str', 'dex', 'sta'], Social: ['cha', 'man', 'app'], Mental: ['per', 'int', 'wit'] };
const norm = (s) => String(s).toLowerCase().replace(/[^a-z]/g, '');
const ANY_BACKGROUND = ['allies', 'contacts', 'resources', 'mentor', 'dreamers', 'memoriam', 'haunt'];
const PACK = ['kinfolk', 'rites', 'spiritheritage'];
const ARTS = ['Chicanery', 'Legerdemain', 'Primal', 'Soothsay', 'Sovereign', 'Wayfare'];

const NOTICE = ['alertness', 'awareness'], FIGHT_OR_HIDE = ['brawl', 'melee', 'firearms', 'martialarts', 'stealth'], TALK = ['subterfuge', 'empathy', 'leadership', 'expression', 'intimidation', 'etiquette', 'persuasion', 'streetwise'];
const copy = (st) => ({ ...st, inputs: { ...st.inputs }, dots: { ...st.dots } });
const val = (st, id) => Number(st.dots?.[id]) || 0;

function pick(list, rng) { // [[item, weight]]
  const able = list.filter(([, w]) => w > 0), sum = able.reduce((s, [, w]) => s + w, 0);
  let at = rng() * sum;
  for (const [item, w] of able) { at -= w; if (at < 0) return item; }
  return able.length ? able[able.length - 1][0] : null;
}

/** The type that fits the dots already placed best; any of them on an empty sheet. */
export function guessRole(state, traits, rng = Math.random) {
  const sp = state.splat;
  const score = (r) => {
    let s = 0;
    r.attr.forEach((cat, rank) => r.attrOrder[cat].forEach((a, i) => { s += Math.max(0, val(state, `${sp}_attr_${a}`) - 1) * ((3 - rank) * 2 + (2 - i)); }));
    traits.forEach(t => { const i = /_abi_/.test(t.id) ? r.picks.indexOf(norm(t.name)) : -1; if (i >= 0) s += val(state, t.id) * Math.max(1, 6 - i); });
    return s;
  };
  const job = jobOf(state);
  const scored = QUICK_ROLES.map(r => [r, score(r) + (r.key === job?.role ? 4 : 0)]), top = Math.max(...scored.map(x => x[1]));
  return pick(scored.filter(x => x[1] === top).map(x => [x[0], 1]), rng);
}

/** The split of a step's three amounts over its groups that keeps every dot already placed, nearest to what the type wants. */
function slotsFor(spents, amounts, wanted, small = -1) { // `small`: a group with too few traits to take the most
  const orders = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]]; // orders[k][group] = which amount it gets
  const cost = (o) => o.reduce((s, a, g) => s + 100 * Math.max(0, spents[g] - amounts[a]) + Math.abs(a - wanted.indexOf(g)) + (g === small && a === 0 ? 9 : 0), 0);
  return [...orders].sort((a, b) => cost(a) - cost(b))[0].map(a => amounts[a]);
}

/** Puts up to `left` dots on `items` ([{ id, weight, max }]), favouring what is already high so a character has strong points. */
function spread(st, items, left, grow, rng, calm = 1) {
  while (left > 0) {
    const it = pick(items.map(i => [i, val(st, i.id) < (typeof i.max === 'function' ? i.max() : i.max) ? i.weight * (1 + grow * val(st, i.id)) * (val(st, i.id) >= 3 ? calm : 1) : 0]), rng);
    if (!it) break;
    st.dots[it.id] = val(st, it.id) + 1;
    left -= 1;
  }
  return left;
}

function attributes(st, role, rng, traits) {
  const lean = leanings(st, role.key, traits).attrs; // clan, group, job and the like
  const c = computeCreation(st), names = Object.keys(CATS);
  const wanted = role.attr.map(k => names.findIndex(n => n.toLowerCase() === k));
  const slots = slotsFor(c.attributes.groups.map(g => g.spent), c.attributes.priorities, wanted, noLooks(st) ? 1 : -1);
  names.forEach((n, g) => {
    const order = role.attrOrder[n.toLowerCase()];
    CATS[n].forEach(a => { const id = `${st.splat}_attr_${a}`; const free = 1 + (kithDots(st)[a] || 0); if (val(st, id) < free && !(a === 'app' && noLooks(st))) st.dots[id] = free; }); // the dots everybody or this kith gets for nothing
    const items = order.map((a, i) => ({ id: `${st.splat}_attr_${a}`, weight: [6, 3, 2][i] + Math.min(4, lean[a] || 0), max: 4 })).filter(i => !(noLooks(st) && /_app$/.test(i.id)));
    let left = slots[g] - c.attributes.groups[g].spent;
    const top = `${st.splat}_attr_${order[0]}`; // the type's own strength really is one
    if (slots[g] >= 6 && left >= 5 && !(order[0] === 'app' && noLooks(st))) { const add = Math.max(0, 4 - val(st, top)); st.dots[top] = val(st, top) + add; left -= add; }
    if (n === 'Physical') for (const a of ['dex', 'sta']) if (left > 0 && val(st, `${st.splat}_attr_${a}`) < 2) { st.dots[`${st.splat}_attr_${a}`] = 2; left -= 1; } // nobody starts slow and frail by chance
    const over = spread(st, items, left, 0, rng, 0.15);
    if (over > 0) spread(st, items.map(i => ({ ...i, max: 5 })), over, 0, rng);
  });
}

function abilities(st, role, traits, rng) {
  const lean = leanings(st, role.key, traits).abis;
  const c = computeCreation(st), names = ['Talents', 'Skills', 'Knowledges'];
  const slots = slotsFor(c.abilities.groups.map(g => g.spent), c.abilities.priorities, role.abil);
  if (st.inputs?.mortal_char_type === 'Sorcerer') { // Paths can't go above the Ability they are based on: one has to be able to carry them
    const able = traits.filter(t => MAGIC_ABILITIES.includes(t.name)), best = Math.max(0, ...able.map(t => val(st, t.id)));
    const one = pick(able.map(t => { const at = role.picks.indexOf(norm(t.name)); return [t, val(st, t.id) === best ? (at < 0 ? 0.1 : 1.5) + ({ Occult: 4, Academics: 1, Science: 1, Medicine: 1 }[t.name] || 0) : 0]; }), rng);
    const g = one && names.indexOf(groupOf(st, one.id)?.label), need = one ? 3 - val(st, one.id) : 0;
    if (one && need > 0 && slots[g] - c.abilities.groups[g].spent >= need) { st.dots[one.id] = 3; c.abilities.groups[g].spent += need; }
  }
  // what every character needs to get through a story: notice trouble, get out of the way, fight or hide, and talk
  const room = names.map((n, g) => slots[g] - c.abilities.groups[g].spent), at = (id) => traits.find(t => /_abi_/.test(t.id) && norm(t.name) === id);
  const raise = (id, to) => { const t = at(id), g = t ? names.indexOf(groupOf(st, t.id)?.label) : -1; if (g < 0) return false; const add = Math.max(0, to - val(st, t.id)); if (add > room[g]) return false; st.dots[t.id] = val(st, t.id) + add; room[g] -= add; return true; };
  const has = (ids, to) => ids.some(id => at(id) && val(st, at(id).id) >= to), liked = (ids) => [...ids].sort((a, b) => (role.picks.indexOf(a) + 99) % 99 - (role.picks.indexOf(b) + 99) % 99);
  if (!has(NOTICE, 1)) raise('alertness', 1);
  if (val(st, `${st.splat}_attr_dex`) < 3 && !has(['athletics'], 1)) raise('athletics', 1);
  if (!has(FIGHT_OR_HIDE, 2)) liked(FIGHT_OR_HIDE).some(id => raise(id, 2));
  if (!has(TALK, 2)) liked(TALK).some(id => raise(id, 2));
  const run = Math.min(3, Math.max(1, 4 - val(st, `${st.splat}_attr_dex`)));
  for (let n = run; n >= Math.max(1, run - 1) && !raise('athletics', n); n -= 1);
  if (st.splat === 'changeling') raise('kenning', 1);
  const spent = names.map((n, g) => slots[g] - room[g]);
  names.forEach((n, g) => {
    const items = traits.filter(t => /_abi_/.test(t.id) && groupOf(st, t.id)?.label === n).map(t => {
      const at = role.picks.indexOf(norm(t.name));
      return { id: t.id, max: familyCap(st, t.id) || 3, weight: (at < 0 ? 0.5 : Math.max(2, 8 - at)) + Math.min(6, lean[norm(t.name)] || 0) };
    });
    spread(st, items, slots[g] - spent[g], 0.6, rng);
  });
}

function rows(st, part, wanted, left, grow, max, rng) { // names, written into the sheet's rows
  while (left > 0) {
    const list = wanted.map(([name, w]) => { const row = rowFor(st, part, name), now = row?.dots || 0; return [name, now < max && !ruleLimit(st, row?.id || `${st.splat}_${part}_new_dots`, now + 1, name) ? w * (1 + grow * now) : 0]; });
    const name = pick(list, rng);
    if (!name) break;
    setRow(st, part, rowFor(st, part, name)?.name || name, (rowFor(st, part, name)?.dots || 0) + 1);
    left -= 1;
  }
}

/** A Ragabash puts three dots where they like (W20 p.112). */
function spreadRenown(st, rng) {
  if (!/ragabash/i.test(st.inputs.werewolf_char_auspice || '')) return;
  const ids = ['werewolf_glory_dots', 'werewolf_honor_dots', 'werewolf_wisdom_dots'], total = () => ids.reduce((s, i) => s + val(st, i), 0);
  while (total() < 3) { const id = pick(ids.map(i => [i, 1]), rng); st.dots[id] = val(st, id) + 1; }
}

function powers(st, role, traits, rng, groups) {
  const sp = st.splat, notes = new Set();
  const part = sp === 'mortal' || sp === 'vampire' || sp === 'mage' ? 'adv_1' : 'adv_0';
  if (groups.includes('Backgrounds')) clearOdd(st, part);
  const touched = addonOf(st);
  if (touched && groups.some(g => ['Disciplines', 'Powers', 'Arts', 'Realms', 'Bestowments'].includes(g))) fillTouched(st, rng, (s) => suitPowers(s, 'adv_0', { role: role.key }).map(x => x.name));
  if (groups.includes('Disciplines')) clearOdd(st, 'adv_0');
  if (groups.includes('Arts') && !touched) clearOdd(st, 'adv_1');
  if (groups.includes('Numina')) fillNumina(st, role.key, rng);
  if (groups.includes('Gifts')) fillGifts(st, rng);
  if (groups.includes('Focus')) fillFocus(st);
  if (groups.includes('Birthright')) fillBirthright(st, rng);
  if (sp === 'wraith') fillGhost(st, role.key, rng, groups);
  if (groups.includes('Renown') && Object.keys(startingRenown(st)).length === 0) spreadRenown(st, rng);
  const leftOf = (label) => computeCreation(st).traits.find(t => t.label === label)?.left || 0;
  const own = (part) => rowsOn(st, part).map(r => [r.name, 8]);
  for (const { label } of computeCreation(st).traits) {
    if (!groups.includes(label)) continue;
    let left = leftOf(label);
    if (left <= 0 || (touched && !['Backgrounds', 'Virtues'].includes(label))) continue;
    const inGroup = traits.filter(t => groupOf(st, t.id, t.name)?.label === label);
    if (label === 'Virtues') {
      inGroup.forEach(t => { if (!val(st, t.id)) st.dots[t.id] = 1; });
      spread(st, inGroup.map(t => ({ id: t.id, max: () => familyCap(st, t.id) || (familyOf(st) === 'Enrathi' ? 5 : 4), weight: [3, 2.5, 2][role.virtues.findIndex(v => norm(t.name).startsWith(v))] || 2 })), leftOf(label), 0, rng);
    } else if (label === 'Backgrounds') {
      const offered = choices(st, part).flatMap(g => g.items.map(i => i.name)).filter(n => !/not for|discouraged|only|double|serve/.test(backgroundNote(st, n)));
      if (sp === 'werewolf' && /silver fang/i.test(st.inputs.werewolf_char_tribe || '')) { // this tribe starts with three
        const has = rowFor(st, part, 'Pure Breed')?.dots || 0, add = Math.min(left, Math.max(0, 3 - has));
        if (add) { setRow(st, part, 'Pure Breed', has + add); left -= add; }
      }
      if (kinTribe(st) === 'Silver Fangs' && !rowFor(st, part, 'Pure Breed')) { setRow(st, part, 'Pure Breed', 1); left -= 1; }
      if (typeOf(st) === 'Consor' && !rowFor(st, part, 'Mentor')) { setRow(st, part, 'Mentor', 1); left -= 1; }
      const ideas = suitBackgrounds(st, { role: role.key }).map(x => norm(x.name)), liked = [...ideas, ...(sp === 'werewolf' ? PACK : []), ...BACKGROUNDS[role.key]].filter((n, i, l) => l.indexOf(n) === i);
      const mine = own(part), have = new Set(mine.map(([n]) => norm(n)));
      const more = offered.filter(n => !have.has(norm(n)) && (liked.includes(norm(n)) || ANY_BACKGROUND.includes(norm(n)))).map(n => [n, liked.includes(norm(n)) ? 6 - Math.min(4, liked.indexOf(norm(n))) : 0.7]);
      const single = mine.filter(([n]) => !(sp === 'mage' && /sanctum|laborator|enhancement|totem/i.test(n)) && !/^generation/i.test(n));
      const list = [...single, ...more];
      if (list.length < 3) list.push(...offered.filter(n => !have.has(norm(n)) && !list.some(([m]) => m === n)).map(n => [n, 0.4])); // few are allowed, so any of them will do
      if (list.length) rows(st, part, list, left, 1.2, Math.max(4, Math.min(5, Math.ceil(left / list.length))), rng);
      else notes.add('Write a Background first, and the dots can go there.');
    } else if (label === 'Disciplines') {
      const clan = CLAN_DISCIPLINES[clanOf(st)], mine = own('adv_0');
      const list = clan ? clan.map(n => [n, rowFor(st, 'adv_0', n) ? 4 : 2]) : (mine.length ? mine : [['Celerity', 2], ['Fortitude', 2], ['Auspex', 2]]); // no clan: three that serve anyone
      rows(st, 'adv_0', list, left, 0.4, 3, rng);
    } else if (label === 'Arts') {
      const mine = own('adv_1');
      const extra = mine.length >= 2 ? [] : [...ARTS].filter(n => !mine.some(([m]) => norm(m) === norm(n))).sort(() => rng() - 0.5).slice(0, 2 - mine.length).map(n => [n, 3]);
      rows(st, 'adv_1', [...mine, ...extra], left, 0.4, 3, rng);
    } else if (label === 'Realms') {
      spread(st, inGroup.map(t => ({ id: t.id, max: 3, weight: /actor|fae|nature|prop/i.test(t.name) ? 3 : 0.5 })), left, 0.8, rng);
    } else if (label === 'Spheres') {
      const cap = sphereCap(st), aff = affinityOf(st), able = inGroup.filter(t => !(isBatini(st) && /entropy/i.test(t.name))), idOf = (n) => `mage_adv_0_${n}`;
      if (Array.isArray(aff) && !aff.some(n => val(st, idOf(n)))) { st.dots[idOf(pick(aff.map(n => [n, 1]), rng))] = 1; left -= 1; } // the first dot is the Affinity
      const few = new Set(able.filter(t => val(st, t.id)).map(t => t.id));
      while (few.size < able.length && few.size * cap < Math.max(6, left)) few.add(pick(able.filter(t => !few.has(t.id)).map(t => [t.id, 1]), rng));
      const rest = spread(st, able.map(t => ({ id: t.id, max: cap, weight: few.has(t.id) ? 1 : 0 })), left, 1, rng);
      if (rest > 0) spread(st, able.map(t => ({ id: t.id, max: cap, weight: 1 })), rest, 0, rng);
    } else if (label === 'Arete') {
      st.dots.mage_arete_dots = Math.max(1, val(st, 'mage_arete_dots'));
    }
  }
  return [...notes];
}

function freebies(st, role, traits, rng) {
  let out = st;
  const [first, second] = [role.attrOrder[role.attr[0]][0], role.attrOrder[role.attr[0]][1]];
  for (let guard = 0; guard < 40; guard += 1) {
    const named = traits.map(t => ({ ...t, val: val(out, t.id) }));
    const { offers } = freebieOffers(out, named);
    const high = computeCreation(out).highSphere;
    // believable people first: 4 is outstanding and 5 is a legend, so a starter gets two 4s at most and no 5
    const high4 = named.filter(t => /_(attr|(custom_)?abi)_/.test(t.id) && t.val >= 4).length;
    const weight = (o) => {
      if (['Attributes', 'Abilities'].includes(o.group) && (o.from >= 4 || (o.from === 3 && high4 >= 2))) return 0;
      if (o.group === 'Arete') return high ? 1e9 : 2;
      if (o.group === 'Attributes') return (/_app$/.test(o.id) && noLooks(out)) || o.from >= 4 ? 0 : // 5 is as good as people get: that is the player's call
         (o.id.endsWith(`_${first}`) ? 5 : (o.id.endsWith(`_${second}`) ? 2 : 0.2));
      if (o.group === 'Abilities') { const i = role.picks.indexOf(norm(o.name)); return i < 0 ? (o.from ? 0.3 : 0.05) : (o.from ? Math.max(0.5, 3 - i * 0.4) * (o.from >= 3 ? 0.4 : 1) : 0.3); }
      if (['Disciplines', 'Spheres', 'Arts', 'Arcanoi'].includes(o.group)) return o.from ? 5 : 0.2;
      if (o.group === 'Numina') return o.from ? 4 : 0;
      if (o.group === 'Willpower') return o.from < Math.max(5, val(out, 'werewolf_rage_dots')) ? 9 : (o.from < 7 ? 1.5 : 0.1);
      if (o.group === 'Backgrounds') return /^generation|^totem|^avatar/i.test(o.name) ? 0 : (o.from ? 1 : 0.3);
      if (o.group === 'Rage') return 0.1; // much Rage makes a hard first character
      if (o.group === 'True Faith') return out.inputs?.mortal_char_type === 'True Faith' && !o.from ? 1e9 : 0; // what the type is about
      return 0.6;
    };
    const o = pick(offers.map(x => [x, weight(x)]), rng);
    if (!o) break;
    const after = { ...out, dots: { ...out.dots, [o.id]: o.to } };
    out = { ...after, dots: { ...after.dots, ...follow(out, after), [o.id]: o.to } };
  }
  st.dots = out.dots;
}

/** A Merit or Flaw with points and no name, or a name and no points, goes: nobody can say what it is. */
export function dropOdd(st) {
  for (const [key, list] of Object.entries(courseGaps(st, computeCreation(st)))) {
    if (key !== 'freebies' && key !== 'abilities') continue;
    if (key === 'freebies' && !list.some(t => /Merit or Flaw|no cost/.test(t))) continue;
    for (const k of Object.keys(st.inputs)) {
      const m = k.match(/^(.*_(merit|flaw)_\d+)_(name|cost)$/);
      if (key === 'freebies' && m && !(sensible(st.inputs[`${m[1]}_name`]) && parseInt(st.inputs[`${m[1]}_cost`], 10) >= 1)) { st.inputs[`${m[1]}_name`] = ''; st.inputs[`${m[1]}_cost`] = ''; }
    }
    if (key === 'abilities') Object.keys(st.dots).filter(k => k.startsWith(`${st.splat}_custom_abi_`) && val(st, k) > 0 && !sensible(st.inputs[k.replace(/_dots$/, '_name')])).forEach(k => { st.dots[k] = 0; st.inputs[k.replace(/_dots$/, '_name')] = ''; });
  }
}

/** A consor always has the mage they work with: one dot moves over from the highest Background (Gods & Monsters p.187). */
export function needMentor(st, yes = agreements(st)) {
  if (st.splat !== 'mortal' || st.inputs.mortal_char_type !== 'Consor' || yes.has('mentor')) return;
  const rows = rowsOn(st, 'adv_1').filter(r => r.dots), name = (r) => r.id.replace(/_dots$/, '_name');
  if (!rows.length || rows.some(r => /^mentor/i.test(r.name))) return;
  const top = [...rows].sort((a, b) => b.dots - a.dots)[0];
  if (top.dots === 1) { st.inputs[name(top)] = 'Mentor'; return; }
  let i = 0;
  while (val(st, `mortal_adv_1_${i}_dots`) || (st.inputs[`mortal_adv_1_${i}_name`] || '').trim()) i += 1;
  st.dots[top.id] = top.dots - 1;
  st.dots[`mortal_adv_1_${i}_dots`] = 1;
  st.inputs[`mortal_adv_1_${i}_name`] = 'Mentor';
}

/**
 * traits: [{ id, name, val }] as they stand on the sheet. Returns { state, role, notes, added }.
 * The state given is not changed.
 */
export function fillStep(state, step, { role: roleKey = '', traits, rng = Math.random, groups = FILLS }) {
  const st = copy(state);
  const role = QUICK_ROLES.find(r => r.key === roleKey) || guessRole(state, traits, rng);
  let notes = [];
  if (step === 'concept') fillPerson(st, role.key, rng);
  else if (step === 'who') { fillWho(st, role.key, rng); Object.assign(st.dots, follow(state, st)); }
  else if (step === 'blood') fillWeakness(st, rng);
  else if (step === 'attributes') attributes(st, role, rng, traits);
  else if (step === 'abilities') abilities(st, role, traits, rng);
  else if (step === 'freebies') { freebies(st, role, traits, rng); if (st.inputs.mortal_char_type === 'Sorcerer') planRituals(st); } // a Path dot brings a ritual
  else { if (step === 'virtues') fixVirtues(st); notes = powers(st, role, traits, rng, groups); }
  if (['abilities', 'freebies'].includes(step)) dropOdd(st); // lines without a real name hold a step open for ever
  if (step === 'backgrounds') needMentor(st);
  if (st.splat === 'vampire' && step === 'disciplines') fillWeakness(st, rng); // it is asked on the same page
  if (st.splat === 'vampire') fillBloodPaths(st, { start: step === 'disciplines' || step === 'freebies' });
  const added = Object.keys(st.dots).reduce((s, id) => s + Math.max(0, val(st, id) - val(state, id)), 0);
  const wrote = Object.keys(st.inputs).filter(k => (st.inputs[k] || '') !== (state.inputs[k] || '')).length;
  return { state: st, role, notes, added: added + wrote || Number(Object.keys(state.dots).some(id => val(state, id) > val(st, id))) };
}

/** Takes back what one fill added, except where the player has changed it since. */
export function takeBack(state, { before, after }) {
  const st = copy(state);
  for (const part of ['dots', 'inputs']) {
    for (const k of Object.keys(after[part])) {
      if ((after[part][k] ?? '') !== (before[part][k] ?? '') && st[part][k] === after[part][k]) st[part][k] = before[part][k] ?? (part === 'dots' ? 0 : '');
    }
  }
  return st;
}
