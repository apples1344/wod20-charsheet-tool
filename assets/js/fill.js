/**
 * fill.js: "Fill the rest for me". Places what one step still has to give, around the dots that are already there.
 * It never lowers or renames anything, and leaves names, clans, Gifts, Merits and Flaws to the player. No DOM.
 * The types are this project's own (quickstart.js).
 */
import { agreements } from './paths.js';
import { ordersFor, withOrder } from './order.js';
import { sensible } from './sense.js';
import { QUICK_ROLES, keysOf, roleOf, mixed } from './quickstart.js';
import { computeCreation } from './creation.js';
import { groupOf } from './starting.js';
import { freebieOffers } from './buy.js';
import { follow } from './identity.js';
import { noLooks, kithDots, affinityOf, isBatini, sphereCap, backgroundNote, MAGIC_ABILITIES, startingRenown, ruleLimit, courseGaps } from './course.js';
import { CLAN_DISCIPLINES, clanOf, choices, rowsOn, rowFor, setRow } from './lists.js';
import { BACKGROUNDS, leanings, meansOf, powerNeeds, suitPowers, suitBackgrounds, suitDisciplines, likedSpheres, likedArts, likedRealms } from './suggest.js';
import { place, settled, asPlaced } from './place.js';
import { picksOf, abilityFor } from './skills.js';
import { addonOf, familyCap, familyOf, kinTribe, typeOf } from './addons.js';
import { ATTRIBUTES, jobOf, mindRole } from './suggest.js';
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
function slotsFor(spents, amounts, wanted, small = -1, ranks = undefined) { // `small`: a group with too few traits to take the most
  const orders = ordersFor(ranks); // orders[k][group] = which amount it gets; what the player chose stays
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

/** What somebody set before pressing the button is a decision: it stays at that number while there is any other place for the dots. */
function setBefore(state) {
  const free = (k) => (/_attr_/.test(k) ? 1 + (kithDots(state)[k.split('_attr_')[1]] || 0) : (/_adv_2_(conscience|self-control|courage)/.test(k) ? 1 : 0));
  const kept = new Set(Object.keys(state.dots).filter(k => val(state, k) > free(k))), s = settled(state);
  if (s && asPlaced(state, s)) (s.sphere ? [s.sphere] : s.items.map(([n]) => rowFor(state, s.part, n).id)).forEach(id => kept.delete(id)); // the site put those there
  return kept;
}
function around(st, kept, items, left, ...how) {
  const over = spread(st, items.filter(i => !kept.has(i.id)), left, ...how);
  return over > 0 ? spread(st, items, over, ...how) : 0;
}

/** The Abilities somebody asked for, most important first: [[plain name, dots]]. The concept's own, then the picks; one that is there already leaves its dots to the next. */
function wishes(st, picks, traits) {
  const names = traits.filter(t => /_abi_/.test(t.id)).map(t => t.name), dots = [3, 3, 2, 2, 1], out = [], job = (jobOf(st)?.abis || []).find(a => names.some(n => norm(n) === norm(a)));
  if (job) out.push([norm(job), 3]);
  for (const p of picks) { const a = norm(abilityFor(p, names)?.name || ''); if (a && !out.some(x => x[0] === a)) out.push([a, dots[out.length - (job ? 1 : 0)] || 1]); }
  return out;
}

function attributes(st, role, rng, traits, kept, picks) {
  const lean = leanings(st, role.key, traits).attrs, job = ATTRIBUTES[jobOf(st)?.attrs?.[0]]; // clan, group, job and the like
  const c = computeCreation(st), names = Object.keys(CATS), mine = (g) => CATS[names[g]].reduce((s, a) => s + (kept.has(`${st.splat}_attr_${a}`) ? val(st, `${st.splat}_attr_${a}`) - 1 : 0), 0);
  const wanted = role.attr.map(k => names.findIndex(n => n.toLowerCase() === k)).sort((a, b) => mine(b) - mine(a)); // where the player put dots comes first
  const slots = slotsFor(c.attributes.groups.map(g => g.spent), c.attributes.priorities, wanted, noLooks(st) ? 1 : -1, c.attributes.chosen);
  st.inputs[`${st.splat}_agreed`] = withOrder(st, 'attributes', slots.map(s => c.attributes.priorities.indexOf(s)));
  names.forEach((n, g) => {
    const order = role.attrOrder[n.toLowerCase()];
    CATS[n].forEach(a => { const id = `${st.splat}_attr_${a}`; const free = 1 + (kithDots(st)[a] || 0); if (val(st, id) < free && !(a === 'app' && noLooks(st))) st.dots[id] = free; }); // the dots everybody or this kith gets for nothing
    const items = order.map((a, i) => ({ id: `${st.splat}_attr_${a}`, weight: [6, 3, 2][i] + Math.min(4, lean[a] || 0), max: 4 })).filter(i => !(noLooks(st) && /_app$/.test(i.id)));
    let left = slots[g] - c.attributes.groups[g].spent;
    const top = `${st.splat}_attr_${order[0]}`; // the type's own strength really is one
    if (slots[g] >= 6 && left >= 5 && !mine(g) && !(order[0] === 'app' && noLooks(st))) { const add = Math.max(0, 4 - val(st, top)); st.dots[top] = val(st, top) + add; left -= add; }
    if (n === 'Physical') for (const a of ['dex', 'sta']) if (left > 0 && val(st, `${st.splat}_attr_${a}`) < 2) { st.dots[`${st.splat}_attr_${a}`] = 2; left -= 1; } // nobody starts slow and frail by chance
    if (CATS[n].includes(job) && !(job === 'app' && noLooks(st)) && !kept.has(`${st.splat}_attr_${job}`)) while (left > 0 && val(st, `${st.splat}_attr_${job}`) < 3) { st.dots[`${st.splat}_attr_${job}`] = val(st, `${st.splat}_attr_${job}`) + 1; left -= 1; } // the work needs it
    const asked = picks.map(p => ATTRIBUTES[p.attrs[0]]).filter(a => a && CATS[n].includes(a) && !(a === 'app' && noLooks(st)) && !kept.has(`${st.splat}_attr_${a}`)); // what they are good at leans on it
    for (const a of asked) while (left > 0 && val(st, `${st.splat}_attr_${a}`) < (a === asked[0] ? 3 : 2)) { st.dots[`${st.splat}_attr_${a}`] = val(st, `${st.splat}_attr_${a}`) + 1; left -= 1; }
    const over = around(st, kept, items, left, 0, rng, 0.15);
    if (over > 0) spread(st, items.map(i => ({ ...i, max: 5 })), over, 0, rng);
  });
}

function abilities(st, role, traits, rng, kept, picks) {
  const lean = leanings(st, role.key, traits).abis, job = (jobOf(st)?.abis || []).map(norm);
  const c = computeCreation(st), names = ['Talents', 'Skills', 'Knowledges'];
  const first = traits.find(t => /_abi_/.test(t.id) && norm(t.name) === job.find(id => traits.some(x => /_abi_/.test(x.id) && norm(x.name) === id))), col = first ? names.indexOf(groupOf(st, first.id)?.label) : -1;
  const asked = wishes(st, picks, traits), need = names.map((n, g) => asked.reduce((s, [id, dots]) => s + (names.indexOf(groupOf(st, traits.find(t => /_abi_/.test(t.id) && norm(t.name) === id).id)?.label) === g ? dots : 0), 0));
  const columns = [...new Set([...(col < 0 ? [] : [col]), ...role.abil])]; // where the work's own Ability is comes first
  if (picks.some(p => !p.type)) columns.sort((a, b) => need[b] - need[a]); // unless what they are good at needs more room
  const slots = slotsFor(c.abilities.groups.map(g => g.spent), c.abilities.priorities, columns.sort((a, b) => (c.abilities.groups[b].spent > 2 ? c.abilities.groups[b].spent : 0) - (c.abilities.groups[a].spent > 2 ? c.abilities.groups[a].spent : 0)), -1, c.abilities.chosen);
  st.inputs[`${st.splat}_agreed`] = withOrder(st, 'abilities', slots.map(s => c.abilities.priorities.indexOf(s)));
  if (st.inputs?.mortal_char_type === 'Sorcerer') { // Paths can't go above the Ability they are based on: one has to be able to carry them
    const all = traits.filter(t => MAGIC_ABILITIES.includes(t.name)), had = Math.max(0, ...all.map(t => val(st, t.id))), able = had < 2 ? all.filter(t => !kept.has(t.id)) : all, best = Math.max(0, ...able.map(t => val(st, t.id)));
    const one = pick(able.map(t => { const at = role.picks.indexOf(norm(t.name)); return [t, val(st, t.id) === best ? (at < 0 ? 0 : (at < 3 ? 4 : (at < 6 ? 1 : 0.3))) + (t.name === 'Occult' ? 5 : 0) + (job.includes(norm(t.name)) ? 3 : 0) + (best ? 0.1 : 0) : 0]; }), rng);
    const g = one && names.indexOf(groupOf(st, one.id)?.label), need = one ? 3 - val(st, one.id) : 0;
    if (one && need > 0 && !(kept.has(one.id) && best > 1) && slots[g] - c.abilities.groups[g].spent >= need) { st.dots[one.id] = 3; c.abilities.groups[g].spent += need; }
  }
  // what every character needs to get through a story: notice trouble, get out of the way, fight or hide, and talk
  const room = names.map((n, g) => slots[g] - c.abilities.groups[g].spent), at = (id) => traits.find(t => /_abi_/.test(t.id) && norm(t.name) === id);
  const raise = (id, to) => { const t = at(id), g = t ? names.indexOf(groupOf(st, t.id)?.label) : -1; if (g < 0) return false; const add = Math.max(0, to - val(st, t.id)); if (add > room[g] || (add && kept.has(t.id))) return false; st.dots[t.id] = val(st, t.id) + add; room[g] -= add; return true; };
  const has = (ids, to) => ids.some(id => at(id) && val(st, at(id).id) >= to), rank = (id) => { const i = role.picks.indexOf(id); return i < 0 ? 98 - Math.min(9, lean[id] || 0) : i; }, liked = (ids) => ids.map(id => [id, rank(id) + (id === 'stealth' ? -0.3 : 0) + rng() * 0.6]).sort((a, b) => a[1] - b[1]).map(x => x[0]); // somebody who is no fighter hides rather than brawls
  job.filter(at).slice(0, 2).forEach((id, i) => raise(id, 2 - i)); // the work comes first
  for (const [id, dots] of asked) for (let n = dots; n > 0 && !raise(id, n); n -= 1); // before anything else gets a dot
  if (!picks.some(p => !p.type)) for (const k of keysOf(role.key)) { const l = roleOf(k).picks.filter(p => role.picks.includes(p)).slice(0, 4).filter(at); if (l.length && !has(l, 2)) l.some(id => raise(id, 2)) || l.some(id => raise(id, 1)); } // everything they are good at shows somewhere
  if (!has(NOTICE, 1)) raise('alertness', 1);
  if (val(st, `${st.splat}_attr_dex`) < 3 && !has(['athletics'], 1)) raise('athletics', 1);
  if (!has(FIGHT_OR_HIDE, 2)) liked(FIGHT_OR_HIDE).some(id => raise(id, 2));
  if (!has(TALK, 2)) liked(TALK).some(id => raise(id, 2));
  const run = Math.min(3, Math.max(1, 4 - val(st, `${st.splat}_attr_dex`)));
  for (let n = run; n >= Math.max(1, run - 1) && !raise('athletics', n); n -= 1);
  if (st.splat === 'changeling') raise('kenning', 1);
  for (const { any } of powerNeeds(st)) if (!has(any, 1)) liked(any).some(id => raise(id, 1)); // a power without the Ability it is rolled with fails too often
  const spent = names.map((n, g) => slots[g] - room[g]);
  names.forEach((n, g) => {
    const items = traits.filter(t => /_abi_/.test(t.id) && groupOf(st, t.id)?.label === n).map(t => {
      const at = role.picks.indexOf(norm(t.name)), fits = at >= 0 || job.includes(norm(t.name)) || (lean[norm(t.name)] || 0) >= 2;
      return { id: t.id, name: norm(t.name), fits, max: familyCap(st, t.id) || 3, weight: (at < 0 ? 0.5 : Math.max(2, 8 - at)) + Math.min(6, lean[norm(t.name)] || 0) };
    });
    const over = spread(st, items.filter(i => !kept.has(i.id)).map(i => ({ ...i, max: i.fits ? Math.min(i.max, asked.find(([id]) => id === i.name)?.[1] || i.max) : 1 })), slots[g] - spent[g], 0.6, rng); // no expert in what has nothing to do with them
    if (over > 0) around(st, kept, items.map(i => ({ ...i, max: Math.min(i.max, i.fits ? 3 : 2) })), over, 0, rng) > 0 && around(st, kept, items, slots[g] - computeCreation(st).abilities.groups[g].spent, 0, rng);
  });
}

function rows(st, part, wanted, left, grow, max, rng) { // names, written into the sheet's rows; returns what found no place
  const most = typeof max === 'function' ? max : () => max;
  while (left > 0) {
    const list = wanted.map(([name, w]) => { const row = rowFor(st, part, name), now = row?.dots || 0; return [name, now < most(name) && !ruleLimit(st, row?.id || `${st.splat}_${part}_new_dots`, now + 1, name) ? w * (1 + grow * now) : 0]; });
    const name = pick(list, rng);
    if (!name) break;
    setRow(st, part, rowFor(st, part, name)?.name || name, (rowFor(st, part, name)?.dots || 0) + 1);
    left -= 1;
  }
  return left;
}

/** A Ragabash puts three dots where they like (W20 p.112). */
function spreadRenown(st, rng) {
  if (!/ragabash/i.test(st.inputs.werewolf_char_auspice || '')) return;
  const ids = ['werewolf_glory_dots', 'werewolf_honor_dots', 'werewolf_wisdom_dots'], total = () => ids.reduce((s, i) => s + val(st, i), 0);
  while (total() < 3) { const id = pick(ids.map(i => [i, 1]), rng); st.dots[id] = val(st, id) + 1; }
}

function powers(st, role, traits, rng, groups, kept) {
  const sp = st.splat, notes = new Set();
  const part = sp === 'mortal' || sp === 'vampire' || sp === 'mage' ? 'adv_1' : 'adv_0';
  if (groups.includes('Backgrounds')) clearOdd(st, part);
  const touched = addonOf(st);
  if (touched && groups.some(g => ['Disciplines', 'Powers', 'Arts', 'Realms', 'Bestowments'].includes(g))) fillTouched(st, rng, (s) => suitPowers(s, 'adv_0', { role: role.key }).map(x => x.name), role.key);
  if (groups.includes('Disciplines')) clearOdd(st, 'adv_0');
  if (groups.includes('Arts') && !touched) clearOdd(st, 'adv_1');
  if (groups.includes('Numina')) fillNumina(st, role.key, rng, kept);
  if (groups.includes('Gifts')) fillGifts(st, rng);
  if (groups.includes('Focus')) fillFocus(st);
  if (groups.includes('Birthright')) fillBirthright(st, rng);
  if (sp === 'wraith') fillGhost(st, role.key, rng, groups, kept);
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
      around(st, kept, inGroup.map(t => ({ id: t.id, max: () => familyCap(st, t.id) || (familyOf(st) === 'Enrathi' ? 5 : 4), weight: [3, 2.5, 2][role.virtues.findIndex(v => norm(t.name).startsWith(v))] || 2 })), leftOf(label), 0, rng);
    } else if (label === 'Backgrounds') {
      const offered = choices(st, part).flatMap(g => g.items.map(i => i.name)).filter(n => !/not for|discouraged|only|double|serve/.test(backgroundNote(st, n)));
      if (sp === 'werewolf' && /silver fang/i.test(st.inputs.werewolf_char_tribe || '')) { // this tribe starts with three
        const has = rowFor(st, part, 'Pure Breed')?.dots || 0, add = Math.min(left, Math.max(0, 3 - has));
        if (add) { setRow(st, part, 'Pure Breed', has + add); left -= add; }
      }
      if (kinTribe(st) === 'Silver Fangs' && !rowFor(st, part, 'Pure Breed')) { setRow(st, part, 'Pure Breed', 1); left -= 1; }
      if (typeOf(st) === 'Consor' && !rowFor(st, part, 'Mentor')) { setRow(st, part, 'Mentor', 1); left -= 1; }
      const ideas = suitBackgrounds(st, { role: role.key }).map(x => norm(x.name)), liked = [...ideas, ...(sp === 'werewolf' ? PACK : []), ...mixed(BACKGROUNDS, role.key)].filter((n, i, l) => l.indexOf(n) === i);
      const mine = own(part), have = new Set(mine.map(([n]) => norm(n)));
      const more = offered.filter(n => !have.has(norm(n)) && !(sp === 'mage' && n === 'Avatar') && (liked.includes(norm(n)) || ANY_BACKGROUND.includes(norm(n)))).map(n => [n, liked.includes(norm(n)) ? 6 - Math.min(4, liked.indexOf(norm(n))) : 0.7]);
      const single = mine.map(([n, w]) => [n, kept.has(rowFor(st, part, n)?.id) ? 0.001 : w]).filter(([n]) => !(sp === 'mage' && /sanctum|laborator|enhancement|totem/i.test(n)) && !/^generation/i.test(n));
      if (sp === 'mage' && left > 0 && (rowFor(st, part, 'Avatar')?.dots || 0) < 2) { // without it a mage starts with no Quintessence
        const has = rowFor(st, part, 'Avatar')?.dots || 0, add = Math.min(left, 2 - has);
        setRow(st, part, rowFor(st, part, 'Avatar')?.name || 'Avatar', has + add); left -= add;
      }
      const list = [...single, ...more];
      if (list.length < 3) list.push(...offered.filter(n => !have.has(norm(n)) && !list.some(([m]) => m === n)).map(n => [n, 0.4])); // few are allowed, so any of them will do
      if (list.length) {
        const most = (n) => Math.max(kept.has(rowFor(st, part, n)?.id) ? 0 : 1, kept.has(rowFor(st, part, n)?.id) ? rowFor(st, part, n).dots : (/^resources/i.test(n) ? meansOf(st) : 3)); // money that fits the job, and no lopsided character
        left = rows(st, part, list, left, 0.5, most, rng);
        if (left > 0) left = rows(st, part, list, left, 0, (n) => (/^resources/i.test(n) ? Math.max(2, meansOf(st)) : 3), rng);
        if (left > 0) rows(st, part, list, left, 0, 5, rng); // few are allowed here, or many dots are left
      }
      else notes.add('Write a Background first, and the dots can go there.');
    } else if (label === 'Disciplines') {
      const mine = own('adv_0').map(([n]) => n), ideas = suitDisciplines(st, role.key), clan = CLAN_DISCIPLINES[clanOf(st)] || [...mine, ...ideas.filter(n => !mine.some(m => norm(m) === norm(n)))].slice(0, 3); // no clan: three that suit the type
      left = rows(st, 'adv_0', clan.map(n => [n, 1 + clan.length - clan.indexOf(n)]), left, 0, 1, rng); // one in each first
      if (left > 0) rows(st, 'adv_0', clan.map(n => [n, kept.has(rowFor(st, 'adv_0', n)?.id) ? 0.001 : (ideas.includes(n) ? 3 : 1)]), left, 0, 3, rng);
    } else if (label === 'Arts') {
      const mine = own('adv_1'), ideas = likedArts(st, role.key).slice(0, 3);
      const extra = mine.length >= 2 ? [] : [...new Set([...ideas.sort(() => rng() - 0.75), ...[...ARTS].sort(() => rng() - 0.5)])].filter(n => !mine.some(([m]) => norm(m) === norm(n))).slice(0, 2 - mine.length).map(n => [n, 8]);
      left = rows(st, 'adv_1', [...mine, ...extra], left, 0, 1, rng); // one in each first
      const arts = [...mine.map(([n]) => [n, kept.has(rowFor(st, 'adv_1', n)?.id) ? 0.001 : 8]), ...extra];
      left = rows(st, 'adv_1', arts, left, 0, 3, rng);
      if (left > 0) rows(st, 'adv_1', [...mine, ...extra], left, 0, 5, rng);
    } else if (label === 'Realms') {
      const ideas = likedRealms(st, role.key).map(norm), item = (max) => inGroup.map(t => ({ id: t.id, max, weight: ideas.includes(norm(t.name)) ? 4 : 0.4 }));
      for (const n of ideas) { const t = inGroup.find(x => norm(x.name) === n); if (t && left > 0 && !val(st, t.id)) { st.dots[t.id] = 1; left -= 1; } } // the kith's own, somebody to reach, and what the type works on
      around(st, kept, item(3), left, 0.8, rng);
    } else if (label === 'Spheres') {
      if (val(st, 'mage_arete_dots') < 2 && left > 1 && computeCreation(st).freebies.left >= 4) { st.dots.mage_arete_dots = 2; notes.add('Arete 2 was bought first, for 4 Freebies, so your Spheres can reach 2.'); }
      const cap = sphereCap(st), aff = affinityOf(st), able = inGroup.filter(t => !(isBatini(st) && /entropy/i.test(t.name))), idOf = (n) => `mage_adv_0_${n}`;
      if (Array.isArray(aff) && !aff.some(n => val(st, idOf(n)))) { const l = likedSpheres(st, role.key); st.dots[idOf(pick(aff.map(n => [n, l.includes(n) ? 4 : 1]), rng))] = 1; left -= 1; } // the first dot is the Affinity
      const few = new Set(able.filter(t => val(st, t.id)).map(t => t.id)), ideas = likedSpheres(st, role.key), all = () => able.reduce((s, t) => s + val(st, t.id), 0) + left;
      const wide = cap < 2 ? 6 : 4; // with Arete 2: 2, 2, 1 and 1
      while (few.size < able.length && (few.size < Math.min(wide, all()) || few.size * cap < all())) few.add(pick(able.filter(t => !few.has(t.id)).map(t => [t.id, ideas.includes(norm(t.name)) ? 12 - 2 * ideas.indexOf(norm(t.name)) : 0.5]), rng));
      for (const id of few) if (left > 0 && !val(st, id)) { st.dots[id] = 1; left -= 1; }
      const rest = around(st, kept, able.map(t => { const i = ideas.indexOf(norm(t.name)); return { id: t.id, max: cap, weight: few.has(t.id) ? (i >= 0 ? Math.max(3, 14 - 5 * i) : 0) + (aff?.includes?.(norm(t.name)) ? 8 : 0) + 0.5 : 0 }; }), left, 0, rng);
      if (rest > 0) spread(st, able.map(t => ({ id: t.id, max: cap, weight: 1 })), rest, 0, rng);
    } else if (label === 'Arete') {
      st.dots.mage_arete_dots = Math.max(1, val(st, 'mage_arete_dots'));
    }
  }
  return [...notes];
}

function freebies(st, role, traits, rng, picks) {
  let out = st;
  const asked = picks.some(p => !p.type) ? wishes(st, picks, traits) : [], mine = picks[0] ? norm(abilityFor(picks[0], traits.filter(t => /_abi_/.test(t.id)).map(t => t.name))?.name || '') : ''; // the first thing they are good at can reach 4
  const raised = new Set(), missing = powerNeeds(st), job = (jobOf(st)?.abis || []).map(norm), best = [...suitDisciplines(st, role.key), ...likedSpheres(st, role.key), ...likedArts(st, role.key)].map(norm); // one Freebie dot on any single power
  const [first, second] = [role.attrOrder[role.attr[0]][0], role.attrOrder[role.attr[0]][1]];
  for (let guard = 0; guard < 40; guard += 1) {
    const named = traits.map(t => ({ ...t, val: val(out, t.id) }));
    const { offers } = freebieOffers(out, named);
    const high = computeCreation(out).highSphere;
    // believable people first: 4 is outstanding and 5 is a legend, so a starter gets two 4s at most and no 5
    const high4 = named.filter(t => /_(attr|(custom_)?abi)_/.test(t.id) && t.val >= 4).length;
    const weight = (o) => {
      if (o.group === 'Willpower' && o.from < 4) return 1e6; // too little of it ends a first story early
      if (o.group === 'Abilities') { const w = asked.find(([id]) => id === norm(o.name)); if (w && o.from < (w[0] === mine ? 4 : w[1])) return 1e4; }
      if (o.group === 'Abilities' && o.from >= 2 && !job.includes(norm(o.name)) && (role.picks.indexOf(norm(o.name)) + 99) % 99 > (o.from >= 3 ? 4 : 98)) return 0; // nobody becomes an expert by chance
      if (['Attributes', 'Abilities'].includes(o.group) && (o.from >= 4 || (o.from === 3 && high4 >= 2))) return 0;
      if (o.group === 'Arete') return high ? 1e9 : (o.from < 2 ? 4 : 0.3);
      if (o.group === 'Attributes') return (/_app$/.test(o.id) && noLooks(out)) || o.from >= 4 ? 0 : // 5 is as good as people get: that is the player's call
         (o.id.endsWith(`_${first}`) ? 5 : (o.id.endsWith(`_${second}`) ? 2 : 0.2));
      if (o.group === 'Abilities') { const i = role.picks.indexOf(norm(o.name)); return !o.from && missing.some(m => m.any.includes(norm(o.name)) && !m.any.some(a => named.some(t => /_abi_/.test(t.id) && norm(t.name) === a && t.val))) ? 8 : i < 0 ? (o.from ? 0.3 : 0.05) : (o.from ? Math.max(0.5, 3 - i * 0.4) * (o.from >= 3 ? 0.4 : 1) : 0.3); }
      if (['Disciplines', 'Spheres', 'Arts', 'Arcanoi', 'Numina'].includes(o.group)) { // stronger, but never lopsided; past 3 is the player's own call
        if (raised.has(o.id) || o.from >= 3 || (o.group === 'Spheres' && o.from >= val(out, 'mage_arete_dots'))) return 0;
        return o.from ? (raised.size ? 1 : 4) * (best.includes(norm(o.name)) ? 1.5 : (['Arcanoi', 'Numina'].includes(o.group) ? 1.5 : 0.4)) : (o.group === 'Spheres' ? 0.2 : 0);
      }
      if (o.group === 'Realms') return o.from >= 3 ? 0 : (o.from ? 1 : 0.4);
      if (o.group === 'Willpower') return o.from < Math.max(5, val(out, 'werewolf_rage_dots')) ? 9 : (o.from < 7 ? 1.5 : 0.1);
      if (o.group === 'Backgrounds') return /^generation|^totem/i.test(o.name) || o.from >= (/^resources/i.test(o.name) ? meansOf(out) : 3) ? 0 : (o.from ? 1 : 0.3);
      if (o.group === 'Rage') return 0.1; // much Rage makes a hard first character
      if (o.group === 'True Faith') return out.inputs?.mortal_char_type === 'True Faith' && !o.from ? 1e9 : 0; // what the type is about
      return 0.6;
    };
    const last = (x) => (['Backgrounds', 'Willpower'].includes(x.group) && !/^generation|^totem/i.test(x.name) && x.from < 5 ? 1 / 9 ** x.from : 0); // a last point that fits nowhere else is better spent than left open
    const o = pick(offers.map(x => [x, weight(x)]), rng) || pick(offers.map(x => [x, last(x)]), rng);
    if (!o) break;
    if (['Disciplines', 'Spheres', 'Arts', 'Arcanoi', 'Numina'].includes(o.group)) raised.add(o.id);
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
export function needMentor(st, yes = agreements(st), kept = new Set()) {
  if (st.splat !== 'mortal' || st.inputs.mortal_char_type !== 'Consor' || yes.has('mentor')) return;
  const rows = rowsOn(st, 'adv_1').filter(r => r.dots), name = (r) => r.id.replace(/_dots$/, '_name');
  if (!rows.length || rows.some(r => /^mentor/i.test(r.name))) return;
  const top = [...rows].sort((a, b) => Number(kept.has(a.id)) - Number(kept.has(b.id)) || b.dots - a.dots)[0];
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
  const st = copy(state), kept = setBefore(state), picks = picksOf(roleKey);
  const role = mindRole(state, roleKey) || guessRole(state, traits, rng); // the concept first, then what was picked, then the dots
  let notes = [];
  if (step === 'concept') fillPerson(st, role.key, rng);
  else if (step === 'who') { fillWho(st, role.key, rng); Object.assign(st.dots, follow(state, st)); place(state, st); }
  else if (step === 'blood') fillWeakness(st, rng);
  else if (step === 'attributes') attributes(st, role, rng, traits, kept, picks);
  else if (step === 'abilities') abilities(st, role, traits, rng, kept, picks);
  else if (step === 'freebies') { freebies(st, role, traits, rng, picks); if (st.inputs.mortal_char_type === 'Sorcerer') planRituals(st); } // a Path dot brings a ritual
  else { if (step === 'virtues') fixVirtues(st); notes = powers(st, role, traits, rng, groups, kept); }
  if (['abilities', 'freebies'].includes(step)) dropOdd(st); // lines without a real name hold a step open for ever
  if (step === 'backgrounds') { needMentor(st, undefined, kept); if (computeCreation(st).traits.some(t => t.label === 'Backgrounds' && t.left > 0)) powers(st, role, traits, rng, ['Backgrounds'], kept); }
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
