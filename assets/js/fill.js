/**
 * fill.js: "Fill the rest for me". Places what one step still has to give, around the dots that are already there.
 * It never lowers or renames anything, and leaves names, clans, Gifts, Merits and Flaws to the player. No DOM.
 * The types are this project's own (quickstart.js).
 */
import { QUICK_ROLES } from './quickstart.js';
import { computeCreation } from './creation.js';
import { groupOf } from './starting.js';
import { freebieOffers } from './buy.js';
import { follow } from './identity.js';
import { CLAN_DISCIPLINES, clanOf, choices, rowsOn, rowFor, setRow } from './lists.js';

export const FILL_STEPS = ['attributes', 'abilities', 'powers', 'freebies'];
const CATS = { Physical: ['str', 'dex', 'sta'], Social: ['cha', 'man', 'app'], Mental: ['per', 'int', 'wit'] };
const norm = (s) => String(s).toLowerCase().replace(/[^a-z]/g, '');
const BACKGROUNDS = {
  bruiser: ['allies', 'backup', 'contacts', 'resources', 'armory'], face: ['contacts', 'fame', 'influence', 'resources', 'dreamers', 'retinue'],
  sneak: ['contacts', 'arcane', 'resources', 'spies', 'allies'], scholar: ['mentor', 'library', 'resources', 'remembrance', 'contacts'],
  investigator: ['contacts', 'library', 'resources', 'allies'], survivor: ['allies', 'mentor', 'contacts', 'resources'],
  soldier: ['resources', 'armory', 'backup', 'allies', 'contacts'], mystic: ['mentor', 'avatar', 'dream', 'guide', 'remembrance', 'contacts'],
  artist: ['fame', 'dreamers', 'resources', 'contacts'], leader: ['retainers', 'influence', 'allies', 'resources', 'retinue'],
  healer: ['contacts', 'resources', 'mentor', 'allies'], tech: ['resources', 'contacts', 'library', 'backup']
};
const ANY_BACKGROUND = ['allies', 'contacts', 'resources', 'mentor', 'dreamers'];
const TRIBE_SAFE = ['kinfolk', 'rites', 'spiritheritage']; // several tribes may not take the others
const ARTS = ['Chicanery', 'Legerdemain', 'Primal', 'Soothsay', 'Sovereign', 'Wayfare'];
const YOURS = { Gifts: 'Your Gifts are yours to choose.', Numina: 'Your Numina are yours to choose, from the list below them.', Arcanoi: 'Your Arcanoi are yours to choose.', Passions: 'Write your Passions and Fetters yourself: they are your story.', Fetters: 'Write your Passions and Fetters yourself: they are your story.', 'True Faith': '' };

const copy = (st) => ({ ...st, inputs: { ...st.inputs }, dots: { ...st.dots } });
const val = (st, id) => Number(st.dots?.[id]) || 0;
/** These clans start with no Appearance at all. */
const noLooks = (st) => st.splat === 'vampire' && /nosferatu|samedi|harbinger/i.test(st.inputs?.vampire_char_clan || '');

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
  const scored = QUICK_ROLES.map(r => [r, score(r)]), top = Math.max(...scored.map(x => x[1]));
  return pick(scored.filter(x => x[1] === top).map(x => [x[0], 1]), rng);
}

/** The split of a step's three amounts over its groups that keeps every dot already placed, nearest to what the type wants. */
function slotsFor(spents, amounts, wanted) {
  const orders = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]]; // orders[k][group] = which amount it gets
  const cost = (o) => o.reduce((s, a, g) => s + 100 * Math.max(0, spents[g] - amounts[a]) + Math.abs(a - wanted.indexOf(g)), 0);
  return [...orders].sort((a, b) => cost(a) - cost(b))[0].map(a => amounts[a]);
}

/** Puts up to `left` dots on `items` ([{ id, weight, max }]), favouring what is already high so a character has strong points. */
function spread(st, items, left, grow, rng) {
  while (left > 0) {
    const it = pick(items.map(i => [i, val(st, i.id) < i.max ? i.weight * (1 + grow * val(st, i.id)) : 0]), rng);
    if (!it) break;
    st.dots[it.id] = val(st, it.id) + 1;
    left -= 1;
  }
  return left;
}

function attributes(st, role, rng) {
  const c = computeCreation(st), names = Object.keys(CATS);
  const wanted = role.attr.map(k => names.findIndex(n => n.toLowerCase() === k));
  const slots = slotsFor(c.attributes.groups.map(g => g.spent), c.attributes.priorities, wanted);
  names.forEach((n, g) => {
    const order = role.attrOrder[n.toLowerCase()];
    CATS[n].forEach(a => { const id = `${st.splat}_attr_${a}`; if (!val(st, id) && !(a === 'app' && noLooks(st))) st.dots[id] = 1; });
    const items = order.map((a, i) => ({ id: `${st.splat}_attr_${a}`, weight: [6, 3, 2][i], max: 4 })).filter(i => !(noLooks(st) && /_app$/.test(i.id)));
    const over = spread(st, items, slots[g] - c.attributes.groups[g].spent, 0, rng);
    if (over > 0) spread(st, items.map(i => ({ ...i, max: 5 })), over, 0, rng);
  });
}

function abilities(st, role, traits, rng) {
  const c = computeCreation(st), names = ['Talents', 'Skills', 'Knowledges'];
  const slots = slotsFor(c.abilities.groups.map(g => g.spent), c.abilities.priorities, role.abil);
  names.forEach((n, g) => {
    const items = traits.filter(t => /_abi_/.test(t.id) && groupOf(st, t.id)?.label === n).map(t => {
      const at = role.picks.indexOf(norm(t.name));
      return { id: t.id, max: 3, weight: at < 0 ? 0.5 : Math.max(2, 8 - at) };
    });
    spread(st, items, slots[g] - c.abilities.groups[g].spent, 0.6, rng);
  });
}

function rows(st, part, wanted, left, grow, max, rng) { // names, written into the sheet's rows
  while (left > 0) {
    const list = wanted.map(([name, w]) => { const now = rowFor(st, part, name)?.dots || 0; return [name, now < max ? w * (1 + grow * now) : 0]; });
    const name = pick(list, rng);
    if (!name) break;
    setRow(st, part, rowFor(st, part, name)?.name || name, (rowFor(st, part, name)?.dots || 0) + 1);
    left -= 1;
  }
}

function powers(st, role, traits, rng) {
  const sp = st.splat, notes = new Set();
  const leftOf = (label) => computeCreation(st).traits.find(t => t.label === label)?.left || 0;
  const own = (part) => rowsOn(st, part).map(r => [r.name, 8]);
  for (const { label } of computeCreation(st).traits) {
    let left = leftOf(label);
    if (left <= 0) continue;
    const inGroup = traits.filter(t => groupOf(st, t.id, t.name)?.label === label);
    if (label === 'Virtues') {
      inGroup.forEach(t => { if (!val(st, t.id)) st.dots[t.id] = 1; });
      spread(st, inGroup.map(t => ({ id: t.id, max: 4, weight: [3, 2.5, 2][role.virtues.findIndex(v => norm(t.name).startsWith(v))] || 2 })), leftOf(label), 0, rng);
    } else if (label === 'Backgrounds') {
      const part = { mortal: 'adv_1', vampire: 'adv_1', mage: 'adv_1' }[sp] || 'adv_0';
      const offered = choices(st, part).flatMap(g => g.items.map(i => i.name));
      if (sp === 'werewolf' && /silver fang/i.test(st.inputs.werewolf_char_tribe || '')) { // this tribe starts with three
        const has = rowFor(st, part, 'Pure Breed')?.dots || 0, add = Math.min(left, Math.max(0, 3 - has));
        if (add) { setRow(st, part, 'Pure Breed', has + add); left -= add; }
      }
      const liked = sp === 'werewolf' ? TRIBE_SAFE : BACKGROUNDS[role.key];
      const mine = own(part), have = new Set(mine.map(([n]) => norm(n)));
      const more = offered.filter(n => !have.has(norm(n)) && (liked.includes(norm(n)) || (sp !== 'werewolf' && ANY_BACKGROUND.includes(norm(n))))).map(n => [n, liked.includes(norm(n)) ? 6 - Math.min(4, liked.indexOf(norm(n))) : 0.7]);
      const single = mine.filter(([n]) => !(sp === 'mage' && /sanctum|laborator|enhancement|totem/i.test(n)) && !/^generation/i.test(n));
      const list = [...single, ...more];
      if (list.length) rows(st, part, list, left, 1.2, 4, rng);
      else notes.add('Write a Background first, and the dots can go there.');
    } else if (label === 'Disciplines') {
      const clan = CLAN_DISCIPLINES[clanOf(st)], mine = own('adv_0');
      const list = clan ? clan.map(n => [n, rowFor(st, 'adv_0', n) ? 4 : 2]) : mine;
      if (list.length) rows(st, 'adv_0', list, left, 0.4, 3, rng);
      else notes.add('Your Disciplines come from your clan. Choose one in Who, or pick them from the list.');
    } else if (label === 'Arts') {
      const mine = own('adv_1');
      const extra = mine.length >= 2 ? [] : [...ARTS].filter(n => !mine.some(([m]) => norm(m) === norm(n))).sort(() => rng() - 0.5).slice(0, 2 - mine.length).map(n => [n, 3]);
      rows(st, 'adv_1', [...mine, ...extra], left, 0.4, 3, rng);
    } else if (label === 'Realms') {
      spread(st, inGroup.map(t => ({ id: t.id, max: 3, weight: /actor|fae|nature|prop/i.test(t.name) ? 3 : 0.5 })), left, 0.8, rng);
    } else if (label === 'Spheres') {
      const cap = Math.max(2, val(st, 'mage_arete_dots')); // Freebies raise Arete to match; the step says so
      const liked = inGroup.map(t => [t, 1]);
      const few = [];
      while (few.length < 4 && liked.some(([, w]) => w)) { const t = pick(liked, rng); few.push(t); liked.find(x => x[0] === t)[1] = 0; }
      const items = inGroup.map(t => ({ id: t.id, max: cap, weight: val(st, t.id) ? 5 : (few.includes(t) ? 2 : 0) }));
      const rest = spread(st, items, left, 1, rng);
      if (rest > 0) spread(st, inGroup.map(t => ({ id: t.id, max: cap, weight: 1 })), rest, 0, rng);
    } else if (label === 'Arete') {
      st.dots.mage_arete_dots = Math.max(1, val(st, 'mage_arete_dots'));
    } else if (YOURS[label]) notes.add(YOURS[label]);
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
    const weight = (o) => {
      if (o.group === 'Arete') return high ? 1000 : 2;
      if (o.group === 'Attributes') return /_app$/.test(o.id) && noLooks(out) ? 0 : (o.id.endsWith(`_${first}`) ? 5 : (o.id.endsWith(`_${second}`) ? 2 : 0.2));
      if (o.group === 'Abilities') { const i = role.picks.indexOf(norm(o.name)); return i < 0 ? (o.from ? 0.1 : 0) : (o.from ? Math.max(0.5, 3 - i * 0.4) * (o.from >= 3 ? 1.5 : 1) : 0.3); }
      if (['Disciplines', 'Spheres', 'Arts', 'Arcanoi'].includes(o.group)) return o.from ? 5 : 0.2;
      if (o.group === 'Numina') return o.from ? 4 : 0;
      if (o.group === 'Willpower') return o.from < 5 ? 5 : (o.from < 7 ? 2 : 0.2);
      if (o.group === 'Backgrounds') return /^generation|^totem|^avatar/i.test(o.name) ? 0 : (o.from ? 1 : 0.3);
      if (o.group === 'True Faith') return 0;
      return 0.6;
    };
    const o = pick(offers.map(x => [x, weight(x)]), rng);
    if (!o) break;
    const after = { ...out, dots: { ...out.dots, [o.id]: o.to } };
    out = { ...after, dots: { ...after.dots, ...follow(out, after), [o.id]: o.to } };
  }
  st.dots = out.dots;
}

/**
 * traits: [{ id, name, val }] as they stand on the sheet. Returns { state, role, notes, added }.
 * The state given is not changed.
 */
export function fillStep(state, step, { role: roleKey = '', traits, rng = Math.random }) {
  const st = copy(state);
  const role = QUICK_ROLES.find(r => r.key === roleKey) || guessRole(state, traits, rng);
  let notes = [];
  if (step === 'attributes') attributes(st, role, rng);
  else if (step === 'abilities') abilities(st, role, traits, rng);
  else if (step === 'powers') notes = powers(st, role, traits, rng);
  else if (step === 'freebies') freebies(st, role, traits, rng);
  const added = Object.keys(st.dots).reduce((s, id) => s + Math.max(0, val(st, id) - val(state, id)), 0);
  return { state: st, role, notes, added };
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
