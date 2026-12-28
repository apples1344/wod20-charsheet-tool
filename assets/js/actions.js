/**
 * actions.js: the Attack button on weapons, the buttons on each pool, and what a finished roll
 * leads to next. Every offer is a button the player presses; nothing changes by itself.
 */
import {
  guessAbility, parseDamage, damagePool, MOONS, rageDifficulty, rageAtMoonrise, castingParadox, backlash, nightmare
} from './combat.js';
import { nextHealing } from './tools.js';
import { openCards } from './power-cards.js';

const MOON_KEY = 'wod_sheet_moon_v1';
let api = null;
let moon = 'half';
try { const m = localStorage.getItem(MOON_KEY); if (MOONS[m]) moon = m; } catch (e) { /* default */ }

const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const chip = (text, onclick, title = '') => el('button', { type: 'button', className: 'btn btn-sm', textContent: text, title, onclick });
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const TYPE = { bashing: 'bashing', lethal: 'lethal', aggravated: 'aggravated', '': '' };

/* ---------- pools, by short name ---------- */

const POOLS = {
  mortal: { wp: ['Willpower', 'mortal_wp_sq'] },
  vampire: { blood: ['Blood', 'vampire_blood_sq', true], wp: ['Willpower', 'vampire_wp_sq'] },
  werewolf: { rage: ['Rage', 'werewolf_rage_sq'], gnosis: ['Gnosis', 'werewolf_gnosis_sq'], wp: ['Willpower', 'werewolf_wp_sq'] },
  mage: { quint: ['Quintessence', 'mage_quint_sq', true], para: ['Paradox', 'mage_para_sq', true], wp: ['Willpower', 'mage_wp_sq'] },
  changeling: { glamour: ['Glamour', 'changeling_glamour_sq'], nightmare: ['Nightmare', 'changeling_nightmare_sq'], wp: ['Willpower', 'changeling_wp_sq'] },
  wraith: { corpus: ['Corpus', 'wraith_corpus_sq'], pathos: ['Pathos', 'wraith_pathos_sq'], wp: ['Willpower', 'wraith_wp_sq'] }
};
const NOT_SPENT = ['para', 'nightmare', 'corpus'];

/** The pools a power can cost, for the card form. */
export const spendable = () => Object.fromEntries(Object.entries(POOLS[api.splat()]).filter(([k]) => !NOT_SPENT.includes(k)).map(([k, [label]]) => [k, { label }]));
const amount = (k) => { const p = POOLS[api.splat()][k]; return p ? api.getPool(p[1], p[2]) : 0; };
const setAmount = (k, n) => { const p = POOLS[api.splat()][k]; api.setPool(p[1], n, p[2], p[0]); };

export function spend(k, n = 1) {
  const have = amount(k);
  const label = POOLS[api.splat()][k][0];
  if (have < n) { api.toast(`Not enough ${label}: you have ${have}`); return false; }
  setAmount(k, have - n);
  api.toast(`Spent ${n} ${label}. ${have - n} left.`);
  return true;
}

/** Every pool of this game with its temporary points, for the strip at the top of Play. */
export const poolList = () => Object.entries(POOLS[api.splat()]).map(([key, [label, , paired]]) => ({ key, label, now: amount(key), max: paired ? 20 : 10 }));
export const setPoolByName = setAmount;

/* ---------- what a finished roll leads to ---------- */

function offer(text, label, run) {
  const host = document.getElementById('rollNext');
  host.hidden = !text;
  host.replaceChildren(...(text ? [el('p', { textContent: text })] : []));
  if (label) host.append(el('button', { type: 'button', className: 'btn btn-accent', textContent: label, onclick: () => { host.hidden = true; run(); } }));
}

/** Called after every roll. `after` comes from whatever set the roll up. */
export function afterRoll(result, { after, usesNightmare }) {
  offer('');
  if (usesNightmare) {
    const rating = amount('nightmare');
    const n = nightmare(result, rating);
    if (n.dice) result.dice.slice(0, n.dice).forEach(d => { d.nightmare = true; });
    if (n.gain) {
      const why = [n.tens ? `${plural(n.tens, 'Nightmare die', 'Nightmare dice')} rolled 10` : '', result.isBotch ? 'the roll botched' : ''].filter(Boolean).join(' and ');
      offer(`${why[0].toUpperCase()}${why.slice(1)}.`, `Add ${n.gain} Nightmare`, () => {
        const now = Math.min(10, rating + n.gain);
        setAmount('nightmare', now);
        api.toast(now === 10 ? 'Nightmare is full: clear it and mark an Imbalance on Willpower (C20 p.275).' : `Nightmare is now ${now}.`);
      });
      return;
    }
  }
  const next = after?.(result);
  if (next) offer(next.text, next.label, next.run);
}

/* ---------- Attack ---------- */

function readWeapon(row) {
  const [name, diff, damage, range] = [...row.querySelectorAll('input[type="text"]')].map(i => i.value.trim());
  const ability = guessAbility({ name, range }, api.traits().filter(t => /_(custom_)?abi_/.test(t.id)));
  return { name, diff, damage, ability };
}

/** The named weapons on the sheet, as rolls for the Fight tab. */
export const weaponRolls = (root) => [...(root?.querySelectorAll('[id$="_combat_tbody"] > tr') || [])].map(row => {
  const w = readWeapon(row);
  return w.name ? { name: w.name, ability: w.ability, dice: api.attribute('dex') + (w.ability?.val || 0), damage: w.damage, run: () => attack(row) } : null;
}).filter(Boolean);

function attack(row) {
  const { name, diff, damage: dmgText, ability } = readWeapon(row);
  const sp = api.splat();
  const dmg = parseDamage(dmgText);
  const kind = dmg ? TYPE[dmg.type] : '';
  // the difficulty is the one written on the weapon; with none written, the roller asks
  api.setUp({
    name: `Attack: ${name}`,
    traits: [{ id: `${sp}_attr_dex`, name: 'Dexterity' }, ...(ability ? [{ id: ability.id, name: ability.name }] : [])],
    mod: 0, difficulty: parseInt(diff, 10) || null, specialty: false, wounds: true
  }, {
    title: `Attack with ${name}`,
    after: (r) => {
      if (r.netSuccesses < 1) return { text: r.isBotch ? 'A botch: something goes wrong.' : 'A miss.' };
      if (!dmg) return { text: 'A hit. Write a damage number on the weapon to roll it here.' };
      const strength = api.attribute('str');
      const potence = sp === 'vampire' ? api.traits().find(t => /^potence/i.test(t.name))?.val || 0 : 0;
      const pool = damagePool(dmg, { strength, potence, successes: r.netSuccesses });
      return {
        text: `A hit with ${plural(r.netSuccesses, 'success', 'successes')}.`,
        label: `Roll damage: ${plural(pool, 'die', 'dice')}`,
        run: () => api.rollPool(pool, 6, `Damage: ${name}`, {
          noBotch: true,
          why: 'Damage is always difficulty 6.',
          after: (d) => ({ text: d.netSuccesses > 0 ? `${plural(d.netSuccesses, 'level')} of ${kind ? `${kind} ` : ''}damage. Now the target soaks.` : 'No damage gets through.' })
        })
      };
    }
  });
}

/** Puts an Attack button on every weapon that has a name. */
export function drawAttackButtons(root) {
  root?.querySelectorAll('[id$="_combat_tbody"] > tr').forEach(row => {
    const cell = row.querySelector('.td-action');
    const named = Boolean(row.querySelector('input')?.value.trim());
    let b = cell?.querySelector('.attack-btn');
    if (!named) { b?.remove(); return; }
    if (b || !cell) return;
    b = chip('Attack', () => attack(row), 'Roll to hit, then damage');
    b.classList.add('attack-btn');
    cell.prepend(b);
  });
}

/* ---------- buttons on the pools ---------- */

const trackOf = (st) => Array.from({ length: 7 }, (_, i) => st.health[`${st.splat}_hlth_${i}`] || 'empty');

function healWithBlood() {
  const st = api.capture();
  const h = nextHealing('vampire', trackOf(st));
  if (!h) { api.toast('Nothing to heal'); return; }
  if (h.type === 'aggravated') { api.toast('Aggravated wounds take a full day of rest and 5 Blood. Use Damage and healing.'); return; }
  if (spend('blood')) { api.setHealth(Object.fromEntries(h.boxes.map((v, i) => [`vampire_hlth_${i}`, v]))); api.toast(`Healed ${h.level} for 1 Blood.`); }
}

function frenzyRoll() {
  const t = api.traits().find(x => /^vampire_adv_2_self-control/.test(x.id));
  if (!t) return;
  const blood = amount('blood');
  api.setUpPool(Math.min(t.val, blood), null, 'Resist frenzy', {
    parts: [[t.name, t.val]],
    why: blood < t.val ? 'You never roll more dice than you have Blood.' : '',
    after: (r) => ({ text: r.netSuccesses > 0 ? `You hold on for now. Five successes in all end it; you have ${r.netSuccesses}.` : 'The Beast takes over (V20 p.298).' })
  });
}

function rageRoll() {
  const st = api.capture();
  const rage = api.traits().find(x => x.id === 'werewolf_rage_dots')?.val || 0;
  const diff = rageDifficulty(moon, st.inputs.werewolf_char_auspice, st.werewolfForm);
  api.setUpPool(Math.max(rage, amount('rage')), diff, 'Rage', {
    hint: `Difficulty ${diff} for tonight's moon. Change it if your Storyteller says so.`,
    why: `${MOONS[moon].label}${diff < MOONS[moon].difficulty ? ', one easier under your own moon or in Crinos' : ''}.`,
    after: (r) => (r.netSuccesses >= 4
      ? { text: r.netSuccesses >= 6 ? 'Six or more: a berserk frenzy (W20 p.261).' : 'Four or more: you frenzy.', ...(r.netSuccesses < 6 ? { label: 'Spend 1 Willpower to stay in control', run: () => spend('wp') } : {}) }
      : { text: 'You keep your head.' })
  });
}

function backlashRoll() {
  const p = amount('para');
  if (!p) { api.toast('You have no Paradox'); return; }
  api.setUpPool(p, 6, 'Paradox backlash', {
    hint: 'A backlash is difficulty 6.',
    parts: [['Paradox', p]],
    after: (r) => {
      const b = backlash(r, p);
      return b.discharge ? { text: b.text, label: `Remove ${b.discharge} Paradox`, run: () => setAmount('para', p - b.discharge) } : { text: b.text };
    }
  });
}

/** What the casting helper offers once the dice are down. */
export const afterCasting = (kind, sphere) => (r) => {
  const n = castingParadox({ kind, sphere }, r);
  return n ? { text: r.isBotch ? 'A botched casting.' : 'Vulgar magick draws Paradox.', label: `Take ${n} Paradox`, run: () => setAmount('para', Math.min(20, amount('para') + n)) } : null;
};

function chipsFor(sp) {
  if (sp === 'vampire') {
    return [['vampire_blood_sq1', [
      chip('Wake: 1 Blood', () => spend('blood'), 'Each night costs 1 Blood'),
      Object.assign(chip('Heal: 1 Blood', healWithBlood, 'Heals your lowest bashing or lethal wound'), { id: 'bloodHealBtn' }),
      chip('Resist frenzy', frenzyRoll)]]];
  }
  if (sp === 'werewolf') {
    const pick = el('select', { className: 'moon-pick' }, ...Object.entries(MOONS).map(([k, m]) => el('option', { value: k, textContent: m.label, selected: k === moon })));
    pick.setAttribute('aria-label', 'Moon phase');
    pick.addEventListener('change', () => { moon = pick.value; try { localStorage.setItem(MOON_KEY, moon); } catch (e) { /* this visit only */ } });
    return [['werewolf_rage_sq', [pick,
      chip('Moonrise', () => {
        const st = api.capture();
        const now = amount('rage');
        const to = rageAtMoonrise(moon, st.inputs.werewolf_char_auspice, now, api.traits().find(x => x.id === 'werewolf_rage_dots')?.val || 0);
        setAmount('rage', to);
        api.toast(to > now ? `${MOONS[moon].label}: Rage ${now} to ${to}.` : 'Your Rage is already full.');
      }, 'Rage you regain on first seeing the moon tonight'),
      chip('Rage roll', rageRoll),
      chip('Extra action: 1 Rage', () => {
        const perm = api.traits().find(x => x.id === 'werewolf_rage_dots')?.val || 0;
        if (spend('rage')) api.toast(`Extra action taken. At most ${Math.floor(perm / 2)} Rage a turn for you.`);
      })]]];
  }
  if (sp === 'mage') {
    return [['mage_arete_dots', [chip('Cast', () => api.openCasting(), 'Set up a casting roll'), chip('My rotes', () => openCards('rotes', 'Rotes'))]],
      ['mage_para_sq1', [chip('Backlash roll', backlashRoll)]]];
  }
  return [];
}

export function initActions(options) {
  api = options;
  ['vampire', 'werewolf', 'mage'].forEach(sp => chipsFor(sp).forEach(([id, kids]) => {
    const box = document.querySelector(`#splat-${sp} [data-id="${id}"]`)?.closest('.pool-box');
    if (box) box.append(el('div', { className: 'pool-acts no-print' }, ...kids));
  }));
}
