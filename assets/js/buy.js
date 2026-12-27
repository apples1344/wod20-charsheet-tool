/**
 * buy.js: what a character can raise next and what it costs. No DOM.
 * Prices come from XP_ESTIMATE in rules.js, so the Guide, the estimate and the shop always agree.
 */
import { CREATION_LIMITS, POOL_BASES, XP_ESTIMATE } from './rules.js';
import { rulesKey } from './human.js';

const MAX_BY_GENERATION = { 7: 6, 6: 7, 5: 8, 4: 9, 3: 10 };

function price(rate, from) {
  if (!rate || rate.xp === null) return null;
  if (from <= 0) return rate.new ?? null;
  return (rate.byNew ? from + 1 : from) * rate.mult;
}

/**
 * traits: [{ id, name, val }] as they stand on the sheet.
 * Returns [{ id, name, from, to, prices: [{ label, xp }] }], cheapest price first.
 */
export function purchases(state, traits) {
  const sp = state.splat;
  const key = rulesKey(state);
  const model = XP_ESTIMATE[key];
  const limits = CREATION_LIMITS[key];
  if (!model || !limits) return [];
  const inputs = state.inputs || {};
  let cap = state.isTenDotMode ? 10 : 5;
  if (sp === 'vampire') {
    const gen = parseInt(String(inputs.vampire_char_gen || '').match(/\d+/)?.[0], 10) || 13;
    cap = Math.min(cap, gen <= 3 ? 10 : (MAX_BY_GENERATION[gen] || 5));
  }
  const arete = Number(state.dots?.mage_arete_dots) || 0;
  const caitiff = /caitiff/i.test(inputs.vampire_char_clan || '');
  const out = [];
  traits.forEach(({ id, name, val }) => {
    let rate = null;
    let max = cap;
    let prices = null;
    let weight = 1;
    const pool = (POOL_BASES[key] || []).find(p => p.id === id);
    if (pool) { rate = model.pools[pool.label]; max = 10; }
    else if (id.startsWith(`${sp}_attr_`)) rate = model.attr;
    else if (id.startsWith(`${sp}_abi_`) || id.startsWith(`${sp}_custom_abi_`)) rate = model.abil;
    else {
      const group = limits.traits.find(t => (t.ids || []).includes(id) || ((t.prefixes || []).some(p => id.startsWith(p)) && (!t.rowName || t.rowName(name))));
      if (!group) return;
      rate = model.traits[group.label];
      if (!rate || rate.perItem) return; // a Gift is bought whole, not raised
      if (group.double?.test(name)) weight = 2;
      if (group.label === 'Virtues') max = 5;
      if (group.label === 'Arete') max = 10;
      if (group.label === 'Spheres') max = Math.min(cap, arete);
      const at = (mult) => (val > 0 ? val * mult : rate.new);
      if (group.label === 'Disciplines') prices = caitiff ? [{ label: '', xp: at(6) }] : (val > 0 ? [{ label: 'Clan', xp: at(5) }, { label: 'Other', xp: at(7) }] : null);
      if (group.label === 'Spheres' && val > 0) prices = [{ label: 'Affinity', xp: at(7) }, { label: 'Other', xp: at(8) }];
      if (group.label === 'Arcanoi' && val <= 0) prices = [{ label: 'Guild', xp: 5 }, { label: 'Other', xp: 7 }];
    }
    if (val >= max) return;
    if (!prices) {
      const xp = price(rate, val);
      if (xp === null || !(xp > 0)) return;
      prices = [{ label: '', xp: xp * weight }];
    }
    out.push({ id, name, from: val, to: val + 1, prices });
  });
  return out;
}
