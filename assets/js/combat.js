/**
 * combat.js: the arithmetic behind the Attack button and the buttons on each pool. No DOM.
 * Page numbers only; the wording is ours.
 */

const GUNS = /gun|pistol|rifle|revolver|smg|uzi|glock|colt|carbine|crossbow|taser|firearm|magnum|sniper|shot\b/i;
const HANDS = /claw|bite|fang|talon|fist|punch|kick|unarmed|brawl|grapple|knuckle|horn/i;
const THROWN = /throw|grenade|javelin|shuriken|\bbow\b|longbow|sling/i;

/** The Ability a weapon is used with. An Ability named in the weapon's own text always wins. */
export function guessAbility({ name = '', range = '' }, abilities) {
  const has = (n) => abilities.find(a => a.name.toLowerCase() === n);
  const named = abilities.find(a => new RegExp(`\\b${a.name.replace(/[^a-z ]/gi, '.')}\\b`, 'i').test(name));
  if (named) return named;
  if (HANDS.test(name)) return has('brawl');
  if (GUNS.test(name)) return has('firearms');
  if (THROWN.test(name)) return has('athletics');
  if (/^\s*\d/.test(range)) return has('firearms');
  return has('melee') || has('brawl');
}

const SPHERE = /\b(?:correspondence|data|entropy|forces|life|matter|mind|prime|primal utility|spirit|dimensional science|time)\s+([1-5])\b/gi;

/**
 * Not every line in the Combat table is swung or shot.
 * { kind: 'magick', sphere } is cast with Arete; 'power' has its own roll in the book, so nothing is guessed; the rest is a 'weapon'.
 */
export function attackKind({ name = '', range = '' }, splat, abilities) {
  if (splat === 'mage') {
    const levels = [...name.matchAll(SPHERE)].map(m => Number(m[1]));
    if (levels.length) return { kind: 'magick', sphere: Math.max(...levels) };
  }
  const plain = HANDS.test(name) || GUNS.test(name) || THROWN.test(name) || abilities.some(a => new RegExp(`\\b${a.name.replace(/[^a-z ]/gi, '.')}\\b`, 'i').test(name));
  if (!plain && (/\([A-Z][a-z]+ [1-5]\)/.test(name) || /sight|hearing|^\s*self/i.test(range))) return { kind: 'power' };
  return { kind: 'weapon' };
}

/** Reads "Str+1L", "Strength + 2 Agg", "5 (Stun)", "8". Null when there is nothing to roll. */
export function parseDamage(text) {
  const t = String(text || '').trim();
  const m = t.match(/^(str(?:ength)?)?\s*([+\-−–]?)\s*(\d{1,2})?/i);
  if (!m || (!m[1] && !m[3])) return null;
  const rest = t.slice(m[0].length);
  const type = /agg|\ba\b|^\s*\/?\s*a\b/i.test(rest) ? 'aggravated' : (/leth|^\s*\/?\s*l\b/i.test(rest) ? 'lethal' : (/bash|stun|^\s*\/?\s*b\b/i.test(rest) ? 'bashing' : ''));
  return { strength: Boolean(m[1]), dice: (Number(m[3]) || 0) * (/[-−–]/.test(m[2]) ? -1 : 1), type };
}

/** Each attack success after the first adds a die (V20 p.272-273, W20 p.290, M20 p.412). Never under one die. */
export function damagePool(dmg, { strength = 0, potence = 0, successes = 1 }) {
  return Math.max(1, dmg.dice + (dmg.strength ? strength + potence : 0) + Math.max(0, successes - 1));
}

/* ---------- Rage (W20 p.145, 261) ---------- */

export const MOONS = {
  new: { label: 'New moon', difficulty: 8, rage: 1, auspice: 'Ragabash' },
  crescent: { label: 'Crescent moon', difficulty: 7, rage: 2, auspice: 'Theurge' },
  half: { label: 'Half moon', difficulty: 6, rage: 3, auspice: 'Philodox' },
  gibbous: { label: 'Gibbous moon', difficulty: 5, rage: 3, auspice: 'Galliard' },
  full: { label: 'Full moon', difficulty: 4, rage: 4, auspice: 'Ahroun' }
};
const sameAuspice = (moon, auspice) => new RegExp(MOONS[moon].auspice, 'i').test(auspice || '');

/** One easier under your own moon or in Crinos; the two do not add up. */
export const rageDifficulty = (moon, auspice, form) => MOONS[moon].difficulty - (sameAuspice(moon, auspice) || form === 'crinos' ? 1 : 0);
/** Rage after first seeing the moon: all of it under your own moon. */
export const rageAtMoonrise = (moon, auspice, now, permanent) => (sameAuspice(moon, auspice) ? Math.max(now, permanent) : Math.min(Math.max(now, permanent), now + MOONS[moon].rage));

/* ---------- Paradox (M20 p.502, 506) ---------- */

/** Paradox a finished casting roll brings. */
export function castingParadox({ kind, sphere }, result) {
  const s = Math.max(1, Math.trunc(sphere) || 1);
  if (result.isBotch) return kind === 'coincidental' ? s : (kind === 'vulgar' ? 1 + s : 2 + 2 * s);
  return kind === 'coincidental' ? 0 : 1;
}

export function backlash(result, paradox) {
  if (result.isBotch) return { discharge: paradox, text: 'All of it slips away harmlessly.' };
  const n = Math.max(0, Math.min(paradox, result.netSuccesses));
  if (!n) return { discharge: 0, text: 'Nothing happens, and no Paradox leaves.' };
  return { discharge: n, text: `${n} Paradox bursts out. ${n <= 10 ? `Take ${n} ${n === 1 ? 'die' : 'dice'} of bashing damage` : 'The harm is severe'}; the table on M20 p.506 has the rest.` };
}

/* ---------- Nightmare dice (C20 p.274-275) ---------- */

/** Marks the first dice as Nightmare dice and counts the points they add. */
export function nightmare(result, rating) {
  const n = Math.min(rating, result.dice.length);
  const tens = result.dice.slice(0, n).filter(d => d.val === 10).length;
  return { dice: n, gain: Math.min(Math.max(0, 10 - rating), tens + (result.isBotch ? 1 : 0)), tens };
}
