// Passive character-creation counter: works out how many starting dots are used, where a
// sheet is above the starting numbers, and an estimate of Freebie Points spent.
// Pure: takes a captured sheet state, returns numbers. Never blocks anything.
import { orderOf, ordersFor } from './order.js';
import { missingIdentity, bloodOf } from './identity.js';
import { CREATION_LIMITS, POOL_BASES, XP_ESTIMATE } from './rules.js';
import { rulesKey, unifyFaith, humanType } from './human.js';
import { startingPools } from './tools.js';
import { effectsIn, effectCost } from './paths.js';
import { kithDots, noLooks, limitsAt, rituals, sphereCap } from './course.js';

const ATTR_GROUPS = [['Physical', ['str', 'dex', 'sta']], ['Social', ['cha', 'man', 'app']], ['Mental', ['per', 'int', 'wit']]];
const ABIL_GROUPS = [['Talents', 0], ['Skills', 1], ['Knowledges', 2]];

/**
 * Matches categories to priorities the player may pick in any order: the category with the
 * most dots is treated as the top priority, and so on (this also gives the lowest overspend).
 */
export function assignPriorities(spents, priorities, ranks = []) {
  if (ranks.some(r => r !== null && r !== undefined)) { // the player chose: the rest is laid round that, with as little too much as can be
    const extra = (o) => o.reduce((s, r, g) => s + Math.max(0, spents[g] - priorities[r]) * 100 + r * spents[g], 0);
    return ordersFor(ranks).sort((a, b) => extra(a) - extra(b))[0].map(r => priorities[r]);
  }
  const order = spents.map((_, i) => i).sort((a, b) => spents[b] - spents[a] || a - b);
  const slots = new Array(spents.length);
  order.forEach((catIdx, rank) => { slots[catIdx] = priorities[rank]; });
  return slots;
}

/**
 * Technology is a Knowledge on every line except Mage, where it is a Skill. The Hunter and
 * Changeling sheets once listed it under Skills, so their saved ids still say `abi_1`.
 */
export const KNOWLEDGE_WITH_SKILL_ID = ['mortal_abi_1_technology', 'changeling_abi_1_technology'];

export function inAbilGroup(key, sp, c) {
  if (KNOWLEDGE_WITH_SKILL_ID.includes(key)) return String(c) === '2';
  return key.startsWith(`${sp}_abi_${c}_`) || key.startsWith(`${sp}_custom_abi_${c}_`);
}

function priorityBlock(names, spents, priorities, ranks) {
  const slots = assignPriorities(spents, priorities, ranks);
  // what the dots alone already settle: ten Talents can only be the biggest group
  const fit = ordersFor(ranks).filter(o => o.every((r, g) => spents[g] <= priorities[r])), sure = spents.map((_, g) => (!spents.some(Boolean) ? ranks[g] : !fit.length ? priorities.indexOf(slots[g]) : (fit.every(o => o[g] === fit[0][g]) ? fit[0][g] : null)));
  const groups = names.map((name, i) => ({
    name,
    spent: spents[i],
    slot: slots[i],
    over: Math.max(0, spents[i] - slots[i]),
    left: Math.max(0, slots[i] - spents[i])
  }));
  const budget = priorities.reduce((a, b) => a + b, 0);
  const spent = spents.reduce((a, b) => a + b, 0);
  const left = groups.reduce((a, g) => a + g.left, 0);
  return {
    priorities,
    chosen: ranks, // what the player said
    ranks: left ? sure : slots.map(s => priorities.indexOf(s)), // and what the dots say
    decided: !left || sure.every(r => r !== null),
    budget,
    spent,
    groups,
    over: groups.reduce((a, g) => a + g.over, 0),
    left,
    started: spent > 0
  };
}

// ---------- XP beyond creation ----------
// Each trait is a ladder of dots. Creation pays for the bottom rungs (up to each group's
// allowance), Freebie Points pay for some more, and whatever is left was bought with XP.
// The sheet can't see the order things were bought in, so this picks the cheapest story:
// starting dots and Freebies go where they save the most XP. The result is an estimate.

const rungXp = (rate, k) => {
  if (!rate || rate.xp === null) return null;
  if (k <= 1) return rate.new ?? 0;
  return (rate.byNew ? k : k - 1) * rate.mult; // byNew: priced on the rating you are buying
};

/** Gives `allowance` starting dots to the rungs that would cost the most XP otherwise. */
function placeStartingDots(items, allowance, rate) {
  let left = allowance;
  while (left > 0) {
    let best = null;
    let bestCost = -1;
    for (const it of items) {
      const top = Math.min(it.value, it.cap ?? Infinity);
      if (it.start >= top || (it.weight || 1) > left) continue;
      const cost = rungXp(rate, it.start + 1) ?? 0;
      if (cost > bestCost) { best = it; bestCost = cost; }
    }
    if (!best) break;
    best.start += 1;
    left -= best.weight || 1;
  }
}

/** Remaining rungs of a ladder group, bottom-up per trait. */
function ladderUnits(group, items, rate, freebieCost) {
  return items.filter(it => it.value > it.start).map(it => {
    const units = [];
    const w = it.weight || 1; // Backgrounds that cost double
    const priced = (xp) => (xp === null ? null : xp * w);
    for (let k = it.start + 1; k <= it.value; k++) units.push({ group, xp: priced(rungXp(rate, k)), fp: k > (it.freebieMax ?? Infinity) ? Infinity : freebieCost * w });
    return units;
  });
}

/** The dots an Attribute has before any are placed: one, plus what a kith adds, or none for a clan without looks. */
const freeDots = (state, k) => (k === 'app' && noLooks(state) ? 0 : 1 + (kithDots(state)[k] || 0));

/** Backgrounds marked with a dollar sign in M20 p.253 cost double. */
const rowWeight = (t, key, inputs) => (t.double && t.double.test(inputs[key.replace(/_dots$/, '_name')] || '') ? 2 : 1);

/** Starting pool values from Breed, Auspice, Tribe or Seeming; the option that fits the sheet best. */
function poolStarts(state, d, list) {
  const options = startingPools(state)?.options || [];
  const over = (o) => list.reduce((s, p) => s + Math.max(0, d(p.id) - (o.dots[p.id] ?? 0)) * p.cost, 0);
  const best = [...options].sort((a, b) => over(a) - over(b))[0];
  return (id) => best?.dots[id] ?? null;
}

function estimateXp(state, limits, attrSlots, abilSlots, pools, merits, flaws) {
  const sp = state.splat;
  const model = XP_ESTIMATE[rulesKey(state)];
  if (!model) return null;
  const dots = state.dots || {};
  const inputs = state.inputs || {};
  const d = (id) => Number(dots[id]) || 0;
  const chains = []; // each chain is one trait's remaining rungs, bought bottom-up

  ATTR_GROUPS.forEach(([name, keys], i) => {
    const items = keys.map(k => ({ value: d(`${sp}_attr_${k}`), start: freeDots(state, k) }));
    placeStartingDots(items, attrSlots[i], model.attr);
    chains.push(...ladderUnits(name, items, model.attr, limits.attrCost));
  });

  ABIL_GROUPS.forEach(([name, c], i) => {
    const items = Object.keys(dots)
      .filter(k => inAbilGroup(k, sp, c))
      .map(k => ({ value: d(k), start: 0, cap: 3 }));
    placeStartingDots(items, abilSlots[i], model.abil);
    chains.push(...ladderUnits(name, items, model.abil, limits.abilCost));
  });

  limits.traits.forEach(t => {
    const rate = model.traits[t.label] || { xp: null };
    const keys = t.prefixes
      ? Object.keys(dots).filter(k => t.prefixes.some(p => k.startsWith(p)) && (!t.rowName || t.rowName(inputs[k.replace(/_dots$/, '_name')] || '')))
      : [];
    keys.push(...(t.ids || []));
    if (rate.perItem) {
      // Gifts: each row is one Gift of that level. Starting and Freebie Gifts are level 1.
      const rows = keys.map(k => d(k)).filter(v => v > 0).sort((a, b) => a - b);
      let starting = t.limit;
      rows.forEach(level => {
        if (level <= rate.startLevel && starting > 0) { starting -= 1; return; }
        chains.push([{ group: t.label, xp: level * rate.perItem, fp: level <= rate.startLevel ? t.cost : Infinity }]);
      });
      return;
    }
    const baseEach = rate.baseEach || 0;
    const items = keys.map(k => ({ value: d(k), start: Math.min(baseEach, d(k)), freebieMax: t.freebieMax, weight: rowWeight(t, k, inputs) }));
    placeStartingDots(items, Math.max(0, t.limit - baseEach * items.length), rate);
    chains.push(...ladderUnits(t.label, items, rate, t.cost));
  });

  pools.forEach(p => {
    if (p.base === null) return;
    const rate = model.pools[p.label] || { xp: null };
    const items = [{ value: p.value, start: Math.min(p.base, p.value) }];
    chains.push(...ladderUnits(p.label, items, rate, p.cost));
  });

  const budget = Math.max(0, limits.freebies + flaws - merits);
  const totalFp = chains.flat().reduce((s, u) => s + u.fp, 0);
  const beyond = totalFp > budget;
  let fpLeft = budget;
  const paid = chains.map(() => 0); // rungs of each chain paid with Freebies, from the bottom

  if (!beyond) {
    chains.forEach((ch, i) => { paid[i] = ch.length; });
    fpLeft = budget - totalFp;
  } else {
    // Rungs with no XP price could only have come from Freebies: pay those first.
    chains.forEach((ch, i) => {
      while (paid[i] < ch.length && ch[paid[i]].xp === null && ch[paid[i]].fp <= fpLeft) { fpLeft -= ch[paid[i]].fp; paid[i] += 1; }
    });
    // Then spend what is left where each Freebie Point saves the most XP.
    for (;;) {
      let bestI = -1;
      let bestRatio = 0;
      chains.forEach((ch, i) => {
        const u = ch[paid[i]];
        if (!u || u.xp === null || u.fp > fpLeft) return;
        const ratio = u.xp / u.fp;
        if (ratio > bestRatio) { bestRatio = ratio; bestI = i; }
      });
      if (bestI < 0) break;
      fpLeft -= chains[bestI][paid[bestI]].fp;
      paid[bestI] += 1;
    }
  }

  const byGroup = {};
  const storyteller = {};
  let total = 0;
  chains.forEach((ch, i) => {
    ch.slice(paid[i]).forEach(u => {
      if (u.xp === null) { storyteller[u.group] = (storyteller[u.group] || 0) + 1; return; }
      byGroup[u.group] = (byGroup[u.group] || 0) + u.xp;
      total += u.xp;
    });
  });
  const approval = Object.entries(model.traits).filter(([label, r]) => r.approval && byGroup[label]).map(([label]) => label);

  return {
    beyond,
    total,
    freebieBudget: budget,
    freebiesUsed: budget - fpLeft,
    byGroup,
    storyteller: Object.entries(storyteller).map(([label, n]) => ({ label, dots: n })),
    approval,
    assumed: total > 0 ? model.assumed : []
  };
}

export function computeCreation(rawState) {
  const state = unifyFaith(rawState);
  const sp = state && state.splat;
  const key = rulesKey(state);
  const typed = humanType(state);
  const limits = limitsAt(state, CREATION_LIMITS[key]);
  if (!limits) return null;
  const dots = state.dots || {};
  const inputs = state.inputs || {};
  const d = (id) => Number(dots[id]) || 0;
  const sumWhere = (fn) => Object.keys(dots).filter(fn).reduce((s, k) => s + d(k), 0);

  const attrSpents = ATTR_GROUPS.map(([, keys]) => keys.reduce((s, k) => s + Math.max(0, d(`${sp}_attr_${k}`) - freeDots(state, k)), 0));
  const attributes = priorityBlock(ATTR_GROUPS.map(g => g[0]), attrSpents, limits.attributes, orderOf(state, 'attributes'));

  // No Ability goes above 3 with starting dots. Dots 4 and 5 are always Freebies (or XP), so
  // they must not use up the group's starting dots as well.
  const abilSpents = ABIL_GROUPS.map(([, c]) => Object.keys(dots).filter(k => inAbilGroup(k, sp, c)).reduce((s, k) => s + Math.min(3, d(k)), 0));
  const abilities = priorityBlock(ABIL_GROUPS.map(g => g[0]), abilSpents, limits.abilities, orderOf(state, 'abilities'));
  const abilIds = Object.keys(dots).filter(k => k.startsWith(`${sp}_abi_`) || k.startsWith(`${sp}_custom_abi_`));
  abilities.aboveThree = abilIds.filter(k => d(k) > 3).length;
  abilities.aboveThreeDots = abilIds.reduce((s, k) => s + Math.max(0, d(k) - 3), 0);
  abilities.freebieDots = abilities.aboveThreeDots + abilities.over;

  const traits = limits.traits.map(t => {
    let spent = 0;
    if (t.prefixes) {
      spent += Object.keys(dots)
        .filter(k => t.prefixes.some(p => k.startsWith(p)) && (!t.rowName || t.rowName(inputs[k.replace(/_dots$/, '_name')] || '')))
        .reduce((s, k) => s + d(k) * rowWeight(t, k, inputs), 0);
    }
    if (t.label === 'Virtues' && spent) spent += Object.keys(dots).filter(k => t.prefixes.some(p => k.startsWith(p)) && !d(k)).length; // the first dot in each is free: giving it up buys nothing
    spent += (t.ids || []).reduce((s, id) => s + d(id), 0);
    return { label: t.label, spent, limit: t.limit, cost: t.cost, freebieMax: t.freebieMax, over: Math.max(0, spent - t.limit), left: Math.max(0, t.limit - spent) };
  }).filter(t => !(typed && t.limit === 0 && t.spent === 0)); // a chosen Human type hides what it can't buy

  const start = poolStarts(state, d, POOL_BASES[key] || []);
  const pools = (POOL_BASES[key] || []).map(p => {
    const value = d(p.id);
    const base = p.base(d, start, state);
    return { label: p.label, value, base, cost: p.cost, over: base === null ? null : Math.max(0, value - base) };
  });

  // One ritual comes with each Path dot; more cost 3 each (M20 Sorcerer p.105).
  const extraRituals = typed?.key === 'Sorcerer' ? Math.max(0, rituals(state) - traits.find(t => t.label === 'Numina').spent) * 3 : 0;
  const effects = typed?.key === 'Sorcerer' ? effectsIn(inputs.mortal_effects).reduce((s, e) => s + effectCost(e), 0) : 0; // Hellfire's extras: dots + 1 each (p.34)

  const costOf = (kind) => Object.keys(inputs)
    .filter(k => new RegExp(`^${sp}_${kind}_\\d+_cost$`).test(k))
    .reduce((s, k) => s + (parseInt(inputs[k], 10) || 0), 0);
  const merits = costOf('merit');
  const flawsRaw = costOf('flaw');
  const flaws = Math.min(7, flawsRaw);

  const parts = [
    { label: 'Attributes', pts: attributes.over * limits.attrCost },
    { label: 'Abilities', pts: abilities.freebieDots * limits.abilCost },
    ...traits.map(t => ({ label: t.label, pts: Math.min(t.over, t.freebieMax ?? Infinity) * t.cost })),
    ...pools.filter(p => p.over !== null).map(p => ({ label: p.label, pts: p.over * p.cost })),
    { label: 'Extra rituals', pts: extraRituals },
    { label: 'Hellfire effects', pts: effects },
    { label: 'Merits', pts: merits },
    { label: 'Flaws (bonus, max 7)', pts: -flaws }
  ].filter(p => p.pts !== 0);
  const used = parts.reduce((s, p) => s + p.pts, 0);
  const freebies = {
    budget: limits.freebies,
    used,
    left: limits.freebies - used,
    parts,
    notCounted: pools.filter(p => p.over === null).map(p => p.label),
    flawsCapped: flawsRaw > 7
  };

  const xp = estimateXp(state, limits,
    assignPriorities(attrSpents, limits.attributes),
    assignPriorities(abilSpents, limits.abilities),
    pools, merits + extraRituals + effects, flaws);

  const name = (inputs[`${sp}_char_name`] || '').trim();
  const stage = (block) => (!block.started ? 'todo' : (block.left > 0 ? 'doing' : 'done'));
  const advStarted = traits.some(t => t.spent > 0);
  const advLeft = traits.some(t => t.left > 0);
  const steps = [
    { key: 'concept', label: 'Concept', state: name ? 'done' : 'todo', hint: 'Name, Nature, Demeanor and concept' },
    { key: 'attributes', label: 'Attributes', state: stage(attributes), hint: `Split ${limits.attributes.join(' / ')} in any order` },
    { key: 'abilities', label: 'Abilities', state: stage(abilities), hint: `Split ${limits.abilities.join(' / ')} in any order` },
    { key: 'advantages', label: 'Advantages', state: !advStarted ? 'todo' : (advLeft ? 'doing' : 'done'), hint: traits.map(t => `${t.label} ${t.limit}`).join(', ') },
    { key: 'freebies', label: 'Freebies', state: xp && xp.beyond ? 'done' : (used === 0 ? 'todo' : (used < limits.freebies ? 'doing' : (used === limits.freebies ? 'done' : 'over'))), hint: `${limits.freebies} points` }
  ];
  if (xp && xp.beyond) steps.push({ key: 'xp', label: 'XP', state: 'xp', hint: `About ${xp.total} XP beyond creation` });

  // A Sphere can't stand above Arete or Willpower (M20 p.329). Freebies can raise either, so this is said, not blocked.
  const top = sp === 'mage' ? sphereCap(state) : 0;
  const high = sp === 'mage' ? Object.keys(dots).find(k => k.startsWith('mage_adv_0_') && d(k) > top) : '';
  const highSphere = high ? high.replace('mage_adv_0_', '').replace(/^./, x => x.toUpperCase()) : '';

  return { highSphere, splat: sp, identity: missingIdentity(state), noBlood: sp === 'vampire' && !bloodOf(state), attributes, abilities, traits, pools, freebies, xp, steps };
}

/**
 * The next thing to do while making a character, or null when creation is finished.
 * `parts` says how many dots each group still needs, so a player never has to work it out:
 * [{ name, note, state: 'left' | 'done' | 'over' }]. `target` and `group` are where to go.
 */
export function nextStep(c, { later = false } = {}) {
  if (!c || (c.xp && c.xp.beyond)) return null;
  const list = (a) => (a.length > 1 ? `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}` : a[0].replace(/^T(?=ype of)/, 't'));
  const who = () => ({ target: 'identity', parts: [], lead: `Next: choose your ${list(c.identity)}.`, tail: 'Your starting pools follow from it.', text: `Next: choose your ${list(c.identity)}. Your starting pools follow from it.` });
  if (c.identity?.length && !later) return who();
  const say = (lead, parts, tail = '') => [`${lead}${parts.length ? ' ' : ''}${parts.map(p => `${p.name}: ${p.note}`).join(', ')}${parts.length ? '.' : ''}`, tail].filter(Boolean).join(' ');
  for (const [b, name, tip] of [[c.attributes, 'Attributes', 'First dots are free.'], [c.abilities, 'Abilities', 'Max 3 each for now. Go higher with Freebies.']]) {
    const [hi, mid, lo] = b.priorities;
    if (!b.started && !b.decided) { const lead = `Next: ${name}. One group gets ${hi} dots, one ${mid} and one ${lo}. Which is which is up to you.`; return { target: name, parts: [], lead, tail: tip, text: `${lead} ${tip}` }; }
    if (!b.decided) { // nobody has said which group gets what, so nobody is told how many more
      const parts = b.groups.map(g => ({ name: g.name, note: `${g.spent} placed`, state: 'left' })), tail = `They get ${hi}, ${mid} and ${lo}, in any order.`;
      return { target: name, group: b.groups[0].name, lead: `${name}:`, parts, tail, text: say(`${name}:`, parts, tail) };
    }
    if (b.left > 0) {
      const parts = b.groups.map(g => (g.over ? { name: g.name, note: `${g.over} too many`, state: 'over' } : (g.left ? { name: g.name, note: `${g.left} more`, state: 'left' } : { name: g.name, note: 'done', state: 'done' })));
      const tail = b.over ? 'Extra dots cost Freebie Points.' : (name === 'Abilities' ? tip : '');
      return { target: name, group: b.groups.find(g => g.left > 0).name, lead: `${name}:`, parts, tail, text: say(`${name}:`, parts, tail) };
    }
  }
  if (c.identity?.length) return who(); // put off, but powers and Freebies depend on it
  const open = c.traits.filter(x => x.left > 0);
  if (open.length) {
    const parts = open.map(t => ({ name: t.label, note: `${t.left} more`, state: 'left' }));
    const tail = open.some(t => t.label === 'Virtues') ? 'Virtues include the free first dot in each.'
      : (open.some(t => t.label === 'Fetters') ? 'Start a row with “Fetter” to count it as a Fetter.' : '');
    return { target: open[0].label, lead: 'Next:', parts, tail, text: say('Next:', parts, tail) };
  }
  if (c.noBlood) return { target: 'blood', parts: [], text: 'Next: roll one die for your starting Blood.' };
  const f = c.freebies;
  if (f.used < f.budget) return { target: 'freebies', parts: [], text: `Last step: spend ${f.left} Freebie ${f.left === 1 ? 'Point' : 'Points'} on anything you like.` };
  return null;
}

/** The same thing in one sentence, for the Guide. */
export function nextStepText(c) {
  if (!c) return '';
  if (c.xp && c.xp.beyond) return '';
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  const block = (b, what, groups) => {
    if (!b.started) return `Next: ${what}. Split ${b.priorities.join(' / ')} dots across ${groups}, in any order.`;
    if (b.left > 0) return `Next: ${what}. ${plural(b.left, 'dot', 'dots')} left to place.`;
    return '';
  };
  if (c.identity?.length) return `Next: choose your ${c.identity.join(', ')}.`;
  const attr = block(c.attributes, 'Attributes', 'Physical, Social and Mental');
  if (attr) return attr;
  const abil = block(c.abilities, 'Abilities', 'Talents, Skills and Knowledges');
  if (abil) return abil;
  const open = c.traits.filter(t => t.left > 0);
  if (open.length) {
    return `Next: Advantages. ${open.map(t => `${t.label} ${t.left}`).join(', ')} left.`;
  }
  const f = c.freebies;
  if (f.used < f.budget) {
    return `Next: spend ${f.used ? 'the last ' : ''}${plural(f.left, 'Freebie Point', 'Freebie Points')} on anything you like.`;
  }
  return '';
}
