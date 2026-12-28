/**
 * lists.js: names of powers and Backgrounds with the page to read. No DOM.
 * Names and page numbers only: what each one does stays in the book. A player can always type their own.
 */
import { PATHS, PHENOMENA, humanType, rulesKey } from './human.js';
import { GIFTS, GIFT_SOURCES, ARCANOI, WRAITH_BACKGROUNDS, fellowshipOf } from './starters.js';

const DISCIPLINES = [['Animalism', 128], ['Assamite Sorcery', 440], ['Auspex', 134], ['Celerity', 142], ['Chimerstry', 144], ['Dementation', 147], ['Dominate', 151], ['Fortitude', 158], ['Necromancy', 159], ['Obfuscate', 184], ['Obtenebration', 188], ['Potence', 192], ['Presence', 193], ['Protean', 199], ['Quietus', 203], ['Serpentis', 209], ['Thaumaturgy', 212], ['Vicissitude', 241]];
/** V20 p.49-73, each clan's own write-up; the sorcerers among the Assamites p.434. */
export const CLAN_DISCIPLINES = {
  'Assamite Sorcerer': ['Assamite Sorcery', 'Obfuscate', 'Quietus'], Assamite: ['Celerity', 'Obfuscate', 'Quietus'], Brujah: ['Celerity', 'Potence', 'Presence'], 'Followers of Set': ['Obfuscate', 'Presence', 'Serpentis'],
  Gangrel: ['Animalism', 'Fortitude', 'Protean'], Giovanni: ['Dominate', 'Necromancy', 'Potence'], Lasombra: ['Dominate', 'Obtenebration', 'Potence'],
  Malkavian: ['Auspex', 'Dementation', 'Obfuscate'], Nosferatu: ['Animalism', 'Obfuscate', 'Potence'], Ravnos: ['Animalism', 'Chimerstry', 'Fortitude'],
  Toreador: ['Auspex', 'Celerity', 'Presence'], Tremere: ['Auspex', 'Dominate', 'Thaumaturgy'], Tzimisce: ['Animalism', 'Auspex', 'Vicissitude'], Ventrue: ['Dominate', 'Fortitude', 'Presence']
};
const V20 = [['Allies', 111], ['Alternate Identity', 111], ['Black Hand Membership', 111], ['Contacts', 112], ['Domain', 112], ['Fame', 114], ['Generation', 114], ['Herd', 114], ['Influence', 114], ['Mentor', 115], ['Resources', 115], ['Retainers', 116], ['Rituals', 117], ['Status', 118]];
const ARTS = [['Autumn', 197], ['Chicanery', 200], ['Chronos', 201], ['Contract', 203], ['Dragon’s Ire', 205], ['Legerdemain', 207], ['Metamorphosis', 209], ['Naming', 211], ['Oneiromancy', 213], ['Primal', 215], ['Pyretics', 217], ['Skycraft', 219], ['Soothsay', 221], ['Sovereign', 223], ['Spring', 225], ['Summer', 227], ['Wayfare', 228], ['Winter', 230]];
const from = (book, list) => list.map(([name, page]) => ({ name, page: `${book} p.${page}` }));

/** The hunters' own Numina, for ordinary people (HH2 p.72-82). Same names as in M20 Sorcerer, other rules: the book is in the name where they clash. */
const HH2 = 'Hunters Hunted II';
const HUNTER_NUMINA = [['Path of Curses', 72], ['Path of Divination', 73], ['Path of Healing', 75], ['Astral Projection', 78], ['Cyberkinesis', 79], ['Psychometry', 80], ['Pyrokinesis', 81], ['Telekinesis', 82]]
  .map(([name, page]) => ({ name: PHENOMENA.some(([n]) => n === name) ? `${name} (${HH2})` : name, page: `${HH2} p.${page}` }));
export const fromHunters = (name) => HUNTER_NUMINA.find(n => n.name.toLowerCase() === String(name || '').trim().toLowerCase()) || null;

const BACKGROUNDS = {
  mortal: [...from('V20', V20.filter(([n]) => ['Allies', 'Alternate Identity', 'Contacts', 'Fame', 'Influence', 'Mentor', 'Resources', 'Retainers'].includes(n))), ...from('Hunters Hunted II', [['Armory', 37], ['Base of Operations', 38], ['Guide', 39]])],
  vampire: from('V20', V20),
  werewolf: from('W20', [['Allies', 135], ['Ancestors', 136], ['Contacts', 136], ['Fate', 137], ['Fetish', 137], ['Kinfolk', 138], ['Mentor', 138], ['Pure Breed', 138], ['Resources', 138], ['Rites', 139], ['Spirit Heritage', 139], ['Totem', 140]]),
  mage: from('M20', [['Allies', 303], ['Alternate Identity', 304], ['Arcane', 305], ['Avatar', 305], ['Backup', 306], ['Blessing', 307], ['Certification', 308], ['Chantry', 308], ['Contacts', 309], ['Cult', 310], ['Demesne', 310], ['Destiny', 311], ['Dream', 312], ['Enhancement', 312], ['Fame', 313], ['Familiar', 314], ['Influence', 316], ['Legend', 317], ['Library', 318], ['Mentor', 318], ['Node', 319], ['Past Lives', 320], ['Patron', 320], ['Rank', 321], ['Requisitions', 321], ['Resources', 322], ['Retainers', 323], ['Sanctum', 323], ['Secret Weapons', 325], ['Spies', 325], ['Status', 325], ['Totem', 326], ['Wonder', 328]]),
  changeling: from('C20', [['Chimera', 169], ['Contacts', 169], ['Dreamers', 169], ['Holdings', 169], ['Mentor', 170], ['Remembrance', 170], ['Resources', 170], ['Retinue', 170], ['Title', 171], ['Treasures', 171]])
};

/** M20 Sorcerer p.104: these, not the ones ordinary people have. Pages are M20's. Four of them are for people who serve the Technocracy (p.100, 104). */
const SORCERER_BACKGROUNDS = [{ name: 'Artifact', page: 'M20 Sorcerer p.105' }, ...BACKGROUNDS.mage.filter(b => ['Allies', 'Alternate Identity', 'Arcane', 'Backup', 'Blessing', 'Certification', 'Chantry', 'Contacts', 'Cult', 'Destiny', 'Fame', 'Familiar', 'Influence', 'Library', 'Mentor', 'Node', 'Past Lives', 'Patron', 'Rank', 'Resources', 'Retainers', 'Sanctum', 'Spies', 'Status', 'Totem', 'Dream', 'Enhancement', 'Requisitions', 'Secret Weapons'].includes(b.name))];

/** Rows of the sheet a list can fill: { part of the row's id: [label, one of them] }. */
export const LISTS = {
  mortal: { adv_0: ['Numina', 'power'], adv_1: ['Backgrounds', 'Background'] },
  vampire: { adv_0: ['Disciplines', 'Discipline'], adv_1: ['Backgrounds', 'Background'] },
  werewolf: { adv_0: ['Backgrounds', 'Background'] },
  mage: { adv_1: ['Backgrounds', 'Background'] },
  changeling: { adv_0: ['Backgrounds', 'Background'], adv_1: ['Arts', 'Art'] },
  wraith: { adv_0: ['Backgrounds', 'Background'], adv_1: ['Arcanoi', 'Arcanos'] } // names only: that book was not opened
};
const bare = (o) => Object.keys(o).map(name => ({ name, page: '' }));

export const clanOf = (state) => { const c = String(state.inputs?.vampire_char_clan || ''); return /old clan|antitribu/i.test(c) ? '' : Object.keys(CLAN_DISCIPLINES).find(k => c.toLowerCase().includes(k.toLowerCase())) || ''; };

/** What the list offers: [{ heading, items: [{ name, page }] }]. */
export function choices(state, part) {
  const sp = state.splat, kind = LISTS[sp]?.[part]?.[0];
  if (kind === 'Arcanoi') return [{ heading: 'Arcanoi', items: bare(ARCANOI) }];
  if (sp === 'wraith') return [{ heading: 'Backgrounds', items: bare(WRAITH_BACKGROUNDS) }];
  if (kind === 'Backgrounds') return [{ heading: 'Backgrounds', items: rulesKey(state) === 'mortal_numina' ? SORCERER_BACKGROUNDS : BACKGROUNDS[sp] }];
  if (kind === 'Arts') return [{ heading: 'Arts', items: from('C20', ARTS) }];
  if (kind === 'Disciplines') {
    const all = from('V20', DISCIPLINES), clan = clanOf(state), own = CLAN_DISCIPLINES[clan] || [];
    return own.length ? [{ heading: `Clan ${clan}`.replace('Clan Followers', 'Followers'), items: all.filter(d => own.includes(d.name)) }, { heading: 'Others, if your Storyteller agrees', items: all.filter(d => !own.includes(d.name)) }] : [{ heading: 'Disciplines', items: all }];
  }
  if (kind === 'Numina') {
    const type = humanType(state)?.key;
    const who = type === 'Sorcerer' ? fellowshipOf(state.inputs?.mortal_char_affiliation) : null, paths = from('M20 Sorcerer', PATHS);
    if (who) return [{ heading: `Taught by ${who[0].replace(/^The /, 'the ')}`, items: paths.filter(p => who[3].includes(p.name)) }, { heading: 'Others', items: paths.filter(p => !who[3].includes(p.name)) }];
    return [...(!type || ['Ordinary', 'True Faith'].includes(type) ? [{ heading: 'For hunters', items: HUNTER_NUMINA }] : []), ...(type !== 'Psychic' ? [{ heading: 'Paths', items: from('M20 Sorcerer', PATHS) }] : []), ...(type !== 'Sorcerer' ? [{ heading: 'Psychic Phenomena', items: from('M20 Sorcerer', PHENOMENA) }] : [])];
  }
  return [];
}

/* ---------- Gifts ---------- */

const GIFT_PAGES = {
  Breed: { Homid: 152, Metis: 155, Lupus: 158 },
  Auspice: { Ragabash: 161, Theurge: 164, Philodox: 166, Galliard: 169, Ahroun: 170 },
  Tribe: { 'Black Fur': 173, 'Bone Gnawer': 174, 'Children of Gaia': 177, Fianna: 178, Fenris: 180, 'Glass Walker': 182, 'Red Talon': 185, 'Shadow Lord': 188, 'Silent Strider': 191, 'Silver Fang': 193, Stargazer: 195, Uktena: 196, Wendigo: 199 }
};
/** The three places a starting Garou picks a level 1 Gift from: [{ kind, who, page }]. */
export function giftSources(state) {
  return Object.entries(GIFT_PAGES).map(([kind, table]) => {
    const who = String(state.inputs?.[`werewolf_char_${kind.toLowerCase()}`] || '').trim();
    const key = Object.keys(table).find(k => who.toLowerCase().includes(k.toLowerCase()));
    return { kind, who, key: key || '', page: key ? `W20 p.${table[key]}` : '' };
  });
}
/** The level 1 Gifts of one of those places, and the page of each. */
export const giftNames = (source) => GIFT_SOURCES[source.key] || [];
export const giftPage = (name) => (GIFTS[name] ? `W20 p.${GIFTS[name][0]}` : '');

/* ---------- the rows a list writes to ---------- */

const rowKeys = (state, part) => Object.keys(state.inputs || {}).filter(k => k.startsWith(`${state.splat}_${part}_`) && /_\d+_name$/.test(k)).sort((a, b) => parseInt(a.match(/(\d+)_name$/)[1], 10) - parseInt(b.match(/(\d+)_name$/)[1], 10));
const dotsKey = (k) => k.replace(/_name$/, '_dots');
export const rowsOn = (state, part) => rowKeys(state, part).filter(k => state.inputs[k].trim()).map(k => ({ id: dotsKey(k), name: state.inputs[k].trim(), dots: Number(state.dots?.[dotsKey(k)]) || 0 }));

/** The row that already holds this name, "Allies (Bandmates)" included. */
export const rowFor = (state, part, name) => rowsOn(state, part).find(r => r.name.toLowerCase() === name.toLowerCase() || r.name.toLowerCase().startsWith(`${name.toLowerCase()} (`));

/** Sets a named row to `dots`. Makes the row when there is none, and clears a row it made when it goes back to 0. Changes `state`. */
export function setRow(state, part, name, dots) {
  const sp = state.splat, n = Math.min(5, Math.max(0, dots)), have = rowFor(state, part, name);
  if (have) {
    state.dots[have.id] = n;
    if (n === 0 && have.name === name) state.inputs[have.id.replace(/_dots$/, '_name')] = '';
    return;
  }
  if (!n) return;
  const keys = rowKeys(state, part);
  let k = keys.find(x => !state.inputs[x].trim() && !(Number(state.dots?.[dotsKey(x)]) || 0));
  if (!k) {
    const at = keys.length ? 1 + parseInt(keys[keys.length - 1].match(/(\d+)_name$/)[1], 10) : 0;
    k = `${sp}_${part}_${at}_name`;
    state.dynCounts = { ...state.dynCounts, [part]: Math.max(Number(state.dynCounts?.[part]) || 0, at + 1) };
  }
  state.inputs[k] = name;
  state.dots[dotsKey(k)] = n;
}
