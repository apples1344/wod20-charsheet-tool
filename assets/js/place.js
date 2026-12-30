/**
 * place.js: dots that a choice settles by itself, put on the sheet as soon as the choice is made. No DOM.
 * A clan has three Disciplines, some groups must have a Background, and a kinain has a Realm: nobody should choose those twice.
 * Only an untouched placing is taken back when the choice changes. What a player placed or moved is theirs.
 */
import { CLAN_DISCIPLINES, clanOf, rowsOn, rowFor, setRow } from './lists.js';
import { affinityOf, tribeRules } from './course.js';
import { KIN_TRIBES, KITH_REALM, heritageOf, kinTribe, typeOf } from './addons.js';
import { computeCreation } from './creation.js';
import { fillBloodPaths } from './people.js';

const val = (st, id) => Number(st.dots?.[id]) || 0;
const spheres = (st) => Object.keys(st.dots || {}).filter(k => k.startsWith('mage_adv_0_') && val(st, k));
const high = (s) => s.replace(/^./, c => c.toUpperCase());

/** What this character's choices settle: { label, why, items: [[name, dots]], part } or { sphere }, or null. */
export function settled(st) {
  const type = typeOf(st);
  if (st?.splat === 'vampire') { // three dots in three clan Disciplines; the player may stack them (V20 p.85)
    const own = CLAN_DISCIPLINES[clanOf(st)];
    return own ? { label: 'Disciplines', part: 'adv_0', items: own.map(n => [n, 1]), note: 'one dot in each Discipline of your clan. To make one stronger, press \u2212 on another first.' } : null;
  }
  if (st?.splat === 'werewolf') { const n = tribeRules(st)?.needs; return n ? { label: 'Backgrounds', part: 'adv_0', items: [n], note: `${n[0]} ${n[1]}, which your tribe needs (W20 p.113).` } : null; }
  if (st?.splat === 'mage') { const a = affinityOf(st); return Array.isArray(a) && a.length === 1 && `mage_adv_0_${a[0]}` in st.dots ? { label: 'Spheres', sphere: `mage_adv_0_${a[0]}`, note: `your first dot, in ${high(a[0])}. It is the one Affinity Sphere of your group (M20 p.251).` } : null; }
  if (type === 'Consor') return { label: 'Backgrounds', part: 'adv_1', items: [['Mentor', 1]], note: 'Mentor 1, the mage you work with. A consor needs it (Gods & Monsters p.187).' };
  if (type === 'Kinfolk') { const n = KIN_TRIBES[kinTribe(st)]?.needs; return n ? { label: 'Backgrounds', part: 'adv_1', items: [n], note: `${n[0]} ${n[1]}, which your family needs (W20 p.381).` } : null; }
  if (type === 'Kinain') { const h = heritageOf(st); return h ? { label: 'Realms', part: 'adv_0', items: [[KITH_REALM[h][0], 1]], note: `${KITH_REALM[h][0]} 1, your heritage\u2019s own Realm (C20 p.460).` } : null; }
  return null;
}
const same = (a, b) => JSON.stringify([a?.part, a?.items, a?.sphere]) === JSON.stringify([b?.part, b?.items, b?.sphere]);

/** Whether those dots are on the sheet the way they were placed. */
export function asPlaced(st, s = settled(st)) {
  if (!s) return false;
  if (s.sphere) return val(st, s.sphere) === 1 && spheres(st).length === 1;
  if (!s.items.every(([n, d]) => rowFor(st, s.part, n)?.dots === d)) return false;
  return s.label !== 'Disciplines' || rowsOn(st, s.part).length === s.items.length;
}

/** `prev` became `next` through a choice: takes the old placing back and puts the new one down. Changes `next`; true when it did. */
export function place(prev, next) {
  if (!prev || prev.splat !== next.splat) return false;
  const was = settled(prev), now = settled(next);
  if (same(was, now)) return false;
  let did = false;
  if (was && asPlaced(next, was)) {
    if (was.sphere) next.dots[was.sphere] = 0; else was.items.forEach(([n]) => { const r = rowFor(next, was.part, n); next.dots[r.id] = 0; next.inputs[r.id.replace(/_dots$/, '_name')] = ''; });
    did = true;
  }
  const c = now && computeCreation(next), left = c?.traits.find(t => t.label === now.label)?.left || 0;
  if (now && c && !c.xp?.beyond) {
    if (now.sphere) { if (!spheres(next).length && left > 0) { next.dots[now.sphere] = 1; did = true; } }
    else if (now.label === 'Disciplines') { if (!rowsOn(next, now.part).length && left >= now.items.length) { now.items.forEach(([n, d]) => setRow(next, now.part, n, d)); did = true; } }
    else for (const [n, d] of now.items) { const has = rowFor(next, now.part, n)?.dots || 0; if (has < d && left >= d - has) { setRow(next, now.part, n, d); did = true; } }
  }
  if (did && next.splat === 'vampire') fillBloodPaths(next, { start: false }); // a path without its Discipline goes too
  return did;
}
