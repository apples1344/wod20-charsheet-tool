/**
 * names.js: what a character calls things. "Pyrotechnics" for Hellfire, "Genius" for the Avatar. No DOM.
 * Only labels: rules, prices, saves and links all keep the book's name, and the book's name always stands beside the other.
 * They are kept in one line of the sheet, "Hellfire: Pyrotechnics; Avatar: Genius". The ready-made ones are the names the books give.
 */
const plain = (s) => String(s || '').toLowerCase().replace(/[^a-z]/g, '');
const text = (st, key) => String(st?.inputs?.[`${st?.splat}_${key}`] || '').trim();
const base = (name) => String(name || '').replace(/\s*\([^()]*(\([^()]*\))?[^()]*\)\s*$/, '').trim() || String(name || '').trim();

const UNION = /iteration|new world|progenitor|syndicate|void eng|technocra|enlightened altruistic/i;
/** M20 p.45, 252, 253, 302: the word on the other side of the slash. */
const MAGE = { Arete: 'Enlightenment', Avatar: 'Genius', Arcane: 'Cloaking', Chantry: 'Construct', Dream: 'Hypercram', Familiar: 'Companion', Sanctum: 'Laboratory', Cosmology: 'Subdimensions' };
/** M20 p.524-527: Data for the New World Order and the Virtual Adepts, the others for one Convention each. */
const SPHERE = [[/new world|virtual adept/i, 'Correspondence', 'Data'], [/void eng/i, 'Spirit', 'Dimensional Science'], [/syndicate/i, 'Prime', 'Primal Utility']];
/** M20 Sorcerer p.11, and its Backgrounds p.104. */
const PATH = { Hellfire: 'Pyrotechnics', Alchemy: 'Advanced Chemistry', Enchantment: 'Engineering' };

/** The names the books give for this character's group, or null: { Avatar: 'Genius', ... }. */
export function groupNames(st) {
  const who = text(st, 'char_affiliation');
  if (st?.splat === 'mage') {
    const spheres = Object.fromEntries(SPHERE.filter(([re]) => re.test(who)).map(([, a, b]) => [a, b]));
    return UNION.test(who) ? { ...MAGE, ...spheres } : (Object.keys(spheres).length ? spheres : null);
  }
  if (st?.splat === 'mortal' && UNION.test(who)) { const { Arete, Avatar, Cosmology, ...backs } = MAGE; return { ...PATH, ...backs }; }
  return null;
}

/** [[book's name, own name]] as the sheet holds them. */
export const readNames = (st) => text(st, 'names').split(/[;\n]+/).map(s => s.split(':').map(x => x.trim())).filter(p => p.length === 2 && p[0] && p[1]);
const writeNames = (st, pairs) => { st.inputs[`${st.splat}_names`] = pairs.map(p => p.join(': ')).join('; '); };
/** Sets or clears one name. Changes `st`. */
export function setName(st, book, own) {
  const rest = readNames(st).filter(([b]) => plain(b) !== plain(base(book))), word = String(own || '').replace(/[;:()]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40);
  writeNames(st, [...rest, ...(word && plain(word) !== plain(base(book)) ? [[base(book), word]] : [])]);
}
export const usesGroupNames = (st) => { const g = groupNames(st); return Boolean(g) && Object.keys(g).every(b => readNames(st).some(([x]) => plain(x) === plain(b))); };
/** All of the group's names at once, or none of them. Names the player made up stay. */
export function setGroupNames(st, on, names = groupNames(st)) {
  if (!names) return;
  const mine = readNames(st).filter(([b, o]) => !Object.entries(names).some(([x, y]) => plain(x) === plain(b) && (on || plain(y) === plain(o))));
  writeNames(st, on ? [...mine, ...Object.entries(names)] : mine);
}

/** What this character calls it, or ''. "Hellfire (Science)" counts as Hellfire. */
export const ownName = (st, name) => readNames(st).find(([b]) => plain(b) === plain(base(name)))?.[1] || '';
/** "Pyrotechnics (Hellfire)", or the name as it is. */
export const callIt = (st, name) => { const own = ownName(st, name); return own ? `${own} (${base(name)})` : name; };

const KNOWN = { ...MAGE, ...PATH, Correspondence: 'Data', Spirit: 'Dimensional Science', Prime: 'Primal Utility' };
/** The book's name for one of these, so that a Path typed as "Pyrotechnics" is still Hellfire. '' when there is none. */
export const bookPath = (name) => Object.keys(PATH).find(b => plain(PATH[b]) === plain(name)) || '';
/** Other words a search should find something by. */
export const alsoCalled = (st, name) => [KNOWN[base(name)], ownName(st, name)].filter(Boolean).join(' ');
