/**
 * avrae.js: one line of text with what the Discord dice need from a sheet: name, dots, pools, attacks and saved rolls.
 * Nothing private goes in: no history, notes, portrait, concept or player name.
 * Pure (no DOM). The other half is the Avrae module, whose `read` function takes this line apart.
 */
import { WEREWOLF_FORMS } from './rules.js';
import { parseDamage, resolveAttack } from './combat.js';
import { extraBruised, healthIds, soakPool } from './tools.js';
import { faithDots } from './human.js';
import { rankNumber } from './situation.js';
import { pathParts } from './course.js';

const GAMES = { mortal: 'h', vampire: 'v', werewolf: 'w', mage: 'm', changeling: 'c', wraith: 'r' };
export const MOST = 1950; // Discord stops at 2,000 characters
/** Letters, numbers and a few signs, so that nothing in a name breaks the line. Avrae reads ' and ’ as the start of a quotation, so an apostrophe goes in as a look-alike letter. */
const clean = (t, n = 40) => String(t || '').replace(/&/g, 'and').replace(/['’‘]/g, 'ʼ').replace(/[^\p{L}\p{N} .()/+-]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, n).trim();
const traitName = (t) => clean(t, 30).replace(/[()+]/g, ' ').replace(/\s+/g, ' ').trim();
/** A name inside a sum: no hyphen, or it would read as a minus. */
const term = (t) => traitName(t).replace(/-/g, ' ');
const title = (s) => s.replace(/_/g, ' ').replace(/(^|[ -])[a-z]/g, x => x.toUpperCase());
const AUSPICE = { ragabash: 'new', theurge: 'crescent', philodox: 'half', galliard: 'gibbous', ahroun: 'full' };
const DOTTED = { willpower: 'wp_dots', humanity: 'path_dots', Humanity: 'humanity_dots', Rage: 'rage_dots', Gnosis: 'gnosis_dots', Arete: 'arete_dots', Glamour: 'glamour_dots', Banality: 'banality_dots', Corpus: 'corpus_dots' };
/** pool: [boxes, dots that set its size (0 is no limit)] */
const POOLS = {
  mortal: { wp: ['wp_sq', 'wp_dots'], blood: ['blood_sq', 'blood_dots'], glamour: ['glamour_sq', 'glamour_dots'], gnosis: ['gnosis_sq', 'gnosis_dots'], rage: ['rage_sq', ''] },
  vampire: { blood: ['blood_sq', 0], wp: ['wp_sq', 'wp_dots'] },
  werewolf: { rage: ['rage_sq', ''], gnosis: ['gnosis_sq', 'gnosis_dots'], wp: ['wp_sq', 'wp_dots'] },
  mage: { quint: ['quint_sq', 20], paradox: ['para_sq', 20], wp: ['wp_sq', 'wp_dots'] },
  changeling: { glamour: ['glamour_sq', 'glamour_dots'], banality: ['banality_sq', 10], nightmare: ['nightmare_sq', ''], wp: ['wp_sq', 'wp_dots'] },
  wraith: { corpus: ['corpus_sq', 'corpus_dots'], pathos: ['pathos_sq', 10], wp: ['wp_sq', 'wp_dots'] }
};

export function avraeSheet(state, { most = MOST } = {}) {
  const sp = state.splat, game = GAMES[sp], d = state.dots || {}, inp = state.inputs || {};
  const val = (k) => Number(d[`${sp}_${k}`]) || 0;
  const traits = [], abilities = [];
  const add = (name, n, spec = '') => { if (name && n > 0) traits.push(`${name}=${n}${spec ? `*${clean(spec, 24).replace(/[+]/g, ' ')}` : ''}`); };
  for (const a of ['str', 'dex', 'sta', 'cha', 'man', 'app', 'per', 'int', 'wit']) traits.push(`${a}=${val(`attr_${a}`)}${inp[`${sp}_attr_${a}_spec`] ? `*${clean(inp[`${sp}_attr_${a}_spec`], 24)}` : ''}`);
  for (const [k, n] of Object.entries(d)) {
    const abi = k.match(new RegExp(`^${sp}_abi_\\d_(.+)$`)), own = k.match(new RegExp(`^${sp}_custom_abi_\\d_\\d+_dots$`));
    const name = abi ? title(abi[1]) : (own ? traitName(inp[k.replace(/_dots$/, '_name')]) : '');
    if (!name) continue;
    abilities.push({ id: k, name: abi ? name : inp[k.replace(/_dots$/, '_name')], val: Number(n) || 0 });
    add(name, Number(n), inp[abi ? `${k}_spec` : k.replace(/_dots$/, '_spec')]);
  }
  const known = new Set(traits.map(t => t.split('=')[0].toLowerCase()));
  for (const [k, n] of Object.entries(d)) {
    const row = k.match(new RegExp(`^${sp}_adv_(\\d)_(\\d+)_dots$`)), fixed = k.match(new RegExp(`^${sp}_adv_\\d_([a-z][^0-9]*)$`));
    let name = '';
    if (fixed) name = title(fixed[1].split('_/')[0]);
    else if (row) {
      const raw = inp[k.replace(/_dots$/, '_name')] || '';
      // Gifts have levels, not dice; Backgrounds, Passions and Fetters stay on the website
      const powers = { mortal: ['0'], vampire: ['0'], changeling: ['1'], wraith: ['1'] }[sp] || [];
      if (powers.includes(row[1])) name = traitName(sp === 'mortal' ? pathParts(raw).path || raw : raw);
    }
    if (!name || known.has(name.toLowerCase())) continue;
    known.add(name.toLowerCase());
    add(name, Number(n));
  }
  if (sp === 'mortal' && faithDots(state)) { add('True Faith', faithDots(state)); }
  for (const [name, k] of Object.entries(DOTTED)) add(title(name), val(k));
  const sheet = [...new Map(traits.map(t => [t.split(/=/)[0], t])).values()];

  const boxes = (k) => Object.entries(d).filter(([id]) => new RegExp(`^${sp}_${k}\\d*$`).test(id)).reduce((s, [, n]) => s + (Number(n) || 0), 0);
  const pools = Object.entries(POOLS[sp]).filter(([k, [sq, dots]]) => sp !== 'mortal' || k === 'wp' || boxes(sq) || (dots && val(dots)) || val(`${k}_dots`))
    .map(([k, [sq, dots]]) => `${k}=${boxes(sq)}/${typeof dots === 'number' ? dots : (dots ? val(dots) : 0)}`);

  const attacks = [];
  for (let i = 0; i < 40; i++) {
    const cell = (c) => String(inp[`${sp}_combat_${i}_${c}`] || '').trim(), name = clean(cell(0), 32);
    if (!name) continue;
    const how = resolveAttack({ name: cell(0), range: cell(3), rate: cell(4), clip: cell(5) }, cell('roll'), sp, abilities);
    const dmg = parseDamage(cell(2));
    const roll = how.kind === 'weapon' && how.ability ? `${how.attr}+${title(term(how.ability.name))}` : '';
    if (!roll && !dmg) continue;
    attacks.push([name, roll, /^\d+$/.test(cell(1)) ? cell(1) : '', dmg ? `${dmg.strength ? 'S' : ''}${dmg.dice}${{ bashing: 'B', lethal: 'L', aggravated: 'A' }[dmg.type] || '?'}` : ''].join('~'));
  }
  const short = (t) => (/_attr_/.test(t.id) ? t.id.slice(-3) : term(t.name));
  const rolls = (state.savedRolls || []).filter(r => r.traits?.length).map(r => [clean(r.name, 32), r.traits.map(short).join('+'), Math.trunc(r.mod) || 0, r.difficulty || ''].join('~'));

  const more = [];
  const bruised = extraBruised(state);
  if (bruised) more.push(`bruised=${bruised}`);
  if (sp !== 'wraith') {
    const marks = healthIds(state).map(id => state.health?.[id]), n = (t) => marks.filter(x => x === t).length;
    if (marks.some(x => x && x !== 'empty')) more.push(`hurt=${n('bashing')}/${n('lethal')}/${n('aggravated')}`);
  }
  if (sp === 'werewolf') {
    const armor = Math.max(0, parseInt(inp.werewolf_armor_rating, 10) || 0), breed = String(inp.werewolf_char_breed || '').toLowerCase().match(/homid|metis|lupus/)?.[0];
    const auspice = AUSPICE[String(inp.werewolf_char_auspice || '').toLowerCase().match(/[a-z]+/)?.[0]];
    if (armor) more.push(`armor=${armor}`);
    if (breed) more.push(`breed=${breed}`);
    if (auspice) more.push(`auspice=${auspice}`);
    more.push(`rank=${rankNumber(inp.werewolf_rank_val) || 1}`);
    if (state.werewolfForm in WEREWOLF_FORMS && state.werewolfForm !== 'homid') more.push(`form=${state.werewolfForm}`);
  } else if (sp !== 'wraith') {
    more.push(`soak=${['bashing', 'lethal', 'aggravated'].map(t => { const p = soakPool(state, t); return `${p.pool}${p.difficulty !== 6 ? `@${p.difficulty}` : ''}`; }).join('/')}`);
  }

  const name = clean(inp[`${sp}_char_name`], 40) || 'Nameless';
  const left = [];
  const line = () => `!wod load 1|${game}|${name}|${sheet.join(',')}|${pools.join(',')}|${attacks.join(';')}|${rolls.join(';')}|${more.join(',')}`;
  // a very full sheet: specialties go first, then the last rolls and attacks
  if (line().length > most) { for (let i = 0; i < sheet.length; i++) sheet[i] = sheet[i].replace(/\*.*/, ''); left.push('specialties'); }
  while (line().length > most && rolls.length) { rolls.pop(); if (!left.includes('some saved rolls')) left.push('some saved rolls'); }
  while (line().length > most && attacks.length) { attacks.pop(); if (!left.includes('some attacks')) left.push('some attacks'); }
  return { text: line(), left };
}

/* ---------- the command itself ---------- */

/** The Avrae shared variable that holds the dice code. Its text is in tools/avrae/wod20-module.txt. */
export const AVRAE_MODULE = '21bdc380-0af4-4688-8470-bb3d01303693';
/** What a server owner pastes once. No indented lines: Discord loses them. */
export const AVRAE_SETUP = `!servalias wod embed <drac2>
using(w="${AVRAE_MODULE}")
return w.main(&ARGS&, ctx.author.display_name, randint, get_uvar, set_uvar, load_json, dump_json)
</drac2>`;

const AVRAE_KEY = 'wod_sheet_avrae_v1'; // '1' when the player's server has the command
export const hasAvraeCommand = () => { try { return localStorage.getItem(AVRAE_KEY) === '1'; } catch (e) { return false; } };
export const setAvraeCommand = (on) => { try { localStorage.setItem(AVRAE_KEY, on ? '1' : '0'); } catch (e) { /* this visit only */ } };
