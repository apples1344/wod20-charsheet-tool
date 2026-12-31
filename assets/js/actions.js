/**
 * actions.js: the Attack button on weapons, the buttons on each pool, and what a finished roll
 * leads to next. Every offer is a button the player presses; nothing changes by itself.
 */
import { addonOf, typeOf, hasVitae, isRealm, powerRows } from './addons.js';
import {
  resolveAttack, NO_ROLL, parseDamage, damagePool, MOONS, rageDifficulty, rageAtMoonrise, castingParadox, backlash, nightmare
} from './combat.js';
import { formSteps, sidewaysResult } from './tools.js';
import { WEREWOLF_FORMS } from './rules.js';
import { castingReach, rankNumber, rankCalm } from './situation.js';
import { openAttackChoice, ATTRS } from './attack-choice.js';
import { openCards, powerKey } from './power-cards.js';
import { callIt } from './names.js';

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
  mortal: { wp: ['Willpower', 'mortal_wp_sq'], blood: ['Blood', 'mortal_blood_sq'], glamour: ['Glamour', 'mortal_glamour_sq'], gnosis: ['Gnosis', 'mortal_gnosis_sq'], rage: ['Rage', 'mortal_rage_sq'] },
  vampire: { blood: ['Blood', 'vampire_blood_sq', true], wp: ['Willpower', 'vampire_wp_sq'] },
  werewolf: { rage: ['Rage', 'werewolf_rage_sq'], gnosis: ['Gnosis', 'werewolf_gnosis_sq'], wp: ['Willpower', 'werewolf_wp_sq'] },
  mage: { quint: ['Quintessence', 'mage_quint_sq', true], para: ['Paradox', 'mage_para_sq', true], wp: ['Willpower', 'mage_wp_sq'] },
  changeling: { glamour: ['Glamour', 'changeling_glamour_sq'], nightmare: ['Nightmare', 'changeling_nightmare_sq'], wp: ['Willpower', 'changeling_wp_sq'] },
  wraith: { corpus: ['Corpus', 'wraith_corpus_sq'], pathos: ['Pathos', 'wraith_pathos_sq'], wp: ['Willpower', 'wraith_wp_sq'] }
};
/** The pools this character has: a human only shows those of the game that touched them. */
const poolsNow = () => { const all = POOLS[api.splat()]; if (api.splat() !== 'mortal') return all; const d = api.capture().dots; return Object.fromEntries(Object.entries(all).filter(([k]) => k === 'wp' || d[`mortal_${k}_dots`] > 0 || d[`mortal_${k}_sq`] > 0)); };
const NOT_SPENT = ['para', 'nightmare', 'corpus'];

/** The pools a power can cost, for the card form. */
export const spendable = () => Object.fromEntries(Object.entries(poolsNow()).filter(([k]) => !NOT_SPENT.includes(k)).map(([k, [label]]) => [k, { label }]));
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
export const poolList = () => Object.entries(poolsNow()).map(([key, [label, , paired]]) => ({ key, label, now: amount(key), max: paired ? 20 : (api.splat() === 'mortal' && key !== 'wp' && typeOf(api.capture()) !== 'Enchanted' ? Math.max(amount(key), api.capture().dots[`mortal_${key}_dots`] || 10) : 10) }));
export const setPoolByName = setAmount;

/* ---------- what a finished roll leads to ---------- */

/** Each offer is { text, label, run } or, with several choices, { text, picks: [[label, run]] }. Using one leaves the others. */
function offer(...list) {
  const host = document.getElementById('rollNext');
  const shown = list.filter(o => o?.text);
  host.hidden = !shown.length;
  host.replaceChildren(...shown.map(o => {
    const part = el('div', { className: 'roll-offer' }, el('p', { textContent: o.text }));
    (o.picks || (o.label ? [[o.label, o.run]] : [])).forEach(([label, run]) => part.append(el('button', {
      type: 'button', className: 'btn btn-accent', textContent: label,
      onclick: () => { part.remove(); host.hidden = !host.childElementCount; run(); }
    })));
    return part;
  }));
}

/** Called after every roll. `after` comes from whatever set the roll up. */
export function afterRoll(result, { after, usesNightmare, retry }) {
  offer();
  let next = [after?.(result)].flat().filter(Boolean);
  if (!next.length && retry && result.netSuccesses < 1 && !result.isBotch) {
    next = [{ text: `Trying again is usually 1 harder${api.splat() === 'werewolf' ? ' (rule from V20)' : ''}.`, label: `Set up at ${retry.difficulty}`, run: retry.run }];
  }
  if (usesNightmare) {
    const rating = amount('nightmare');
    const n = nightmare(result, rating);
    if (n.dice) result.dice.slice(0, n.dice).forEach(d => { d.nightmare = true; });
    if (n.gain) {
      const why = [n.tens ? `${plural(n.tens, 'Nightmare die', 'Nightmare dice')} rolled 10` : '', result.isBotch ? 'the roll botched' : ''].filter(Boolean).join(' and ');
      offer(...next, { text: `${why[0].toUpperCase()}${why.slice(1)}.`, label: `Add ${n.gain} Nightmare`, run: () => {
        const now = Math.min(10, rating + n.gain);
        setAmount('nightmare', now);
        api.toast(now === 10 ? 'Nightmare is full: clear it and mark an Imbalance on Willpower (C20 p.275).' : `Nightmare is now ${now}.`);
      } });
      return;
    }
  }
  offer(...next);
}

/* ---------- Attack ---------- */

const choiceField = (row) => row.querySelector('.combat-roll');

function readWeapon(row) {
  const cells = [...row.querySelectorAll('input[type="text"]:not(.combat-roll)')].map(i => i.value.trim());
  const [name, diff, damage, range, rate, clip] = cells;
  const abilities = api.traits().filter(t => /_(custom_)?abi_/.test(t.id));
  return { name, diff, damage, ...resolveAttack({ name, range, rate, clip }, choiceField(row)?.value || '', api.splat(), abilities) };
}
const attrName = (k) => ATTRS[k];
/** Celerity or Potence, when the attack uses their Attribute. */
const more = (w) => (w.attr ? api.bonus([`${api.splat()}_attr_${w.attr}`]) : null);

/** The named attacks on the sheet, as rolls for the Fight tab. */
export const weaponRolls = (root) => [...(root?.querySelectorAll('[id$="_combat_tbody"] > tr') || [])].map(row => {
  const w = readWeapon(row);
  return w.name ? {
    ...w, traits: w.ability ? [attrName(w.attr), w.ability.name, more(w)?.name].filter(Boolean).join(' + ') : '', dice: api.attribute(w.attr) + (w.ability?.val || 0) + (more(w)?.val || 0),
    idle: w.kind === 'none' && !parseDamage(w.damage),
    run: () => (w.kind === 'unknown' ? choose(row, true) : attack(row)), change: () => choose(row)
  } : null;
}).filter(Boolean);

/** Asks the player what an attack rolls. After choosing from an attack that had no roll yet, that roll is set up. */
function choose(row, thenRoll = false) {
  const w = readWeapon(row);
  const guess = resolveAttack({ name: w.name, ...rowDetails(row) }, '', api.splat(), api.traits().filter(t => /_(custom_)?abi_/.test(t.id)));
  openAttackChoice({
    name: w.name, now: w, guess, mage: api.splat() === 'mage', traits: api.traits(), value: choiceField(row).value,
    save: (value) => {
      const f = choiceField(row);
      f.value = value;
      f.dispatchEvent(new Event('input', { bubbles: true }));
      api.redrawAttacks();
      if (thenRoll && value && value !== NO_ROLL) attack(row);
    }
  });
}
function rowDetails(row) {
  const [, , , range, rate, clip] = [...row.querySelectorAll('input[type="text"]:not(.combat-roll)')].map(i => i.value.trim());
  return { range, rate, clip };
}

function damageOf(name, text) {
  const dmg = parseDamage(text);
  const kind = dmg ? TYPE[dmg.type] : '';
  const potence = () => (['vampire', 'mortal'].includes(api.splat()) ? api.traits().find(t => /^potence/i.test(t.name))?.val || 0 : 0);
  return {
    dmg,
    damageDice: (successes) => damagePool(dmg, { strength: api.attribute('str'), potence: potence(), successes }),
    damageRoll: {
      noBotch: true,
      why: 'Damage is always difficulty 6.',
      after: (d) => ({ text: d.netSuccesses > 0 ? `${plural(d.netSuccesses, 'level')} of ${kind ? `${kind} ` : ''}damage. Now the target soaks.` : 'No damage gets through.' })
    }
  };
}

/** What follows an attack roll: a miss, or the damage roll. Also used by the ready-made moves in Play. */
export const hit = (name, dmgText) => (r) => {
  if (r.netSuccesses < 1) return { text: r.isBotch ? 'A botch: something goes wrong.' : 'A miss.' };
  const { dmg, damageDice, damageRoll } = damageOf(name, dmgText);
  if (!dmg) return { text: 'A hit. Write a damage number on the weapon to roll it here.' };
  const pool = damageDice(r.netSuccesses);
  return {
    text: `A hit with ${plural(r.netSuccesses, 'success', 'successes')}.`,
    label: `Set up damage: ${plural(pool, 'die', 'dice')}`,
    run: () => api.setUpPool(pool, 6, `Damage: ${name}`, damageRoll)
  };
};

function attack(row) {
  const { name, diff, damage: dmgText, attr, ability, kind: how, sphere, chosen } = readWeapon(row);
  if (how === 'unknown') { choose(row, true); return; }
  if (how === 'magick') { api.openCasting(sphere); return; }
  if (how === 'power') { api.setUpPool(0, null, name, { hint: 'Tap the traits your book names for this, then pick a difficulty.' }); return; }
  const { dmg, damageDice, damageRoll } = damageOf(name, dmgText);
  if (how === 'none') {
    if (dmg) api.setUpPool(damageDice(1), 6, `Damage: ${name}`, damageRoll);
    else api.toast(`${name} has no attack roll.`);
    return;
  }
  // the difficulty is the one written on the weapon; with none written, the roller asks
  api.setUp({
    name: `Attack: ${name}`,
    traits: [{ id: `${api.splat()}_attr_${attr}`, name: attrName(attr) }, { id: ability.id, name: ability.name }],
    mod: 0, difficulty: parseInt(diff, 10) || null, specialty: false, wounds: true
  }, {
    title: `Attack with ${name}`,
    hint: chosen ? '' : `${attrName(attr)} + ${ability.name} is only a suggestion from the name. If it is wrong, press Change what it rolls.`,
    after: hit(name, dmgText)
  });
}

/** Under each named attack: a button to use it, and what it rolls with a way to change that. */
export function drawAttackButtons(root) {
  let open = 0, guessed = 0;
  root?.querySelectorAll('[id$="_combat_tbody"] > tr').forEach(row => {
    const cell = row.querySelector('.td-action');
    const named = Boolean(row.querySelector('input')?.value.trim());
    let box = cell?.querySelector('.attack-acts');
    if (!named) { box?.remove(); if (choiceField(row)?.value) choiceField(row).value = ''; return; }
    if (!cell) return;
    if (!box) {
      box = el('div', { className: 'attack-acts' }, chip('Attack', () => attack(row)), el('button', { type: 'button', className: 'attack-with', onclick: () => choose(row) }));
      box.firstChild.classList.add('attack-btn');
      cell.prepend(box);
    }
    const w = readWeapon(row);
    const [go, change] = box.children;
    const [text, title] = {
      magick: ['Cast', 'Opens the casting helper'], power: ['Use', 'Opens the roller, so you can pick its traits'], weapon: ['Attack', 'Roll to hit, then damage'],
      none: ['Damage', 'Sets up the damage roll'], unknown: ['Choose roll', 'The sheet does not know what this rolls']
    }[w.kind];
    if (go.textContent !== text) go.textContent = text;
    go.title = title;
    go.hidden = w.kind === 'none' && !parseDamage(w.damage);
    go.classList.toggle('needs-choice', w.kind === 'unknown');
    const rolls = { magick: 'Arete', power: 'Pick each time', weapon: `${attrName(w.attr).slice(0, 3)} + ${w.ability?.name}`, none: 'No attack roll', unknown: '' }[w.kind];
    const label = rolls && !w.chosen ? `${rolls}?` : rolls;
    if (change.textContent !== label) change.textContent = label;
    change.hidden = w.kind === 'unknown';
    change.title = w.chosen ? 'You chose this. Press to change it.' : 'Suggested from the name. Press to check or change it.';
    change.setAttribute('aria-label', `${w.name}: ${rolls}. ${change.title}`);
    if (w.kind === 'unknown') open += 1; else if (!w.chosen) guessed += 1;
  });
  drawAttackNote(root, open, guessed);
}

const attackNote = (open, guessed) => [
  open ? `${plural(open, 'attack')} ${open === 1 ? 'needs' : 'need'} you to choose what to roll.` : '',
  guessed ? `${open ? 'The others are only suggestions' : 'These rolls are only suggestions'} from the names. You decide: change any that are wrong.` : ''
].filter(Boolean).join(' ');

function drawAttackNote(root, open, guessed) {
  const wrap = root?.querySelector('[id$="_combat_tbody"]')?.closest('.combat-table-wrap');
  if (!wrap) return;
  let p = wrap.parentElement.querySelector('.combat-note');
  if (!p) { p = el('p', { className: 'combat-note no-print' }); wrap.before(p); }
  const text = attackNote(open, guessed);
  if (p.textContent !== text) p.textContent = text;
  p.hidden = !text;
  p.classList.toggle('needs-choice', open > 0);
}

/** The same sentence for the Fight tab. */
export const weaponsNote = (list) => attackNote(list.filter(w => w.kind === 'unknown').length, list.filter(w => w.kind !== 'unknown' && !w.chosen).length);

/** One question with a few answers. */
function pickOne(title, note, options, now, run) {
  const d = document.getElementById('pickOne') || document.body.appendChild(el('dialog', { id: 'pickOne', className: 'modal-overlay no-print easy-dialog' }));
  d.setAttribute('aria-label', title);
  d.onclick = (e) => { if (e.target === d) d.close(); };
  d.replaceChildren(el('div', { className: 'modal-content card-box easy-box' }, el('h3', { textContent: title }), el('p', { className: 'helper-note', textContent: note }),
    el('div', { className: 'hit-kinds' }, ...options.map(([key, label]) => { const b = el('button', { type: 'button', className: 'btn', textContent: label, onclick: () => { d.close(); run(key); } }); b.setAttribute('aria-pressed', String(key === now)); return b; })),
    el('div', { className: 'card-foot' }, el('button', { type: 'button', className: 'btn', textContent: 'Cancel', onclick: () => d.close() }))));
  if (!d.open) d.showModal();
}

/* ---------- rolls and points of one game ---------- */

function frenzyRoll() {
  const t = api.traits().find(x => /^vampire_adv_2_self-control/.test(x.id));
  if (!t) return;
  const cap = Math.min(amount('blood'), humanity());
  api.setUpPool(Math.min(t.val, cap), null, 'Resist frenzy', {
    parts: [[t.name, t.val]],
    hint: 'About 3 for the smell of blood, 4 for taunts or danger, 6 when pushed or tasting blood, 7 for a loved one in danger, 8 for public humiliation (V20 p.298).',
    why: cap < t.val ? 'You never roll more dice than your Blood or your Humanity.' : '',
    after: (r) => ({ text: r.netSuccesses > 0 ? `You hold on for ${plural(r.netSuccesses, 'turn')}. Five successes in all end it: count them as a long task.` : 'The Beast takes over (V20 p.298).' })
  });
}
/** A ghoul's Beast is weaker: usually 3 easier than a vampire's (V20 p.501). */
function ghoulFrenzy() {
  const t = api.traits().find(x => x.id === 'mortal_adv_2_self-control');
  if (!t) return;
  api.setUpPool(Math.max(1, t.val), null, 'Resist frenzy', {
    parts: [[t.name, t.val]], hint: 'Usually 3 easier than for a vampire: about 3 when pushed, 4 for a loved one in danger, 5 for public humiliation (V20 p.298, 501).',
    after: (r) => ({ text: r.netSuccesses > 0 ? `You hold on for ${plural(r.netSuccesses, 'turn')}. Five successes in all end it.` : 'The Beast takes over.' })
  });
}
const humanity = () => api.traits().find(x => x.id === 'vampire_path_dots')?.val || 0;

function fearRoll() {
  const t = api.traits().find(x => /^vampire_adv_2_courage/.test(x.id));
  if (!t) return;
  api.setUpPool(Math.min(t.val, humanity()), null, 'Resist fear', {
    parts: [[t.name, t.val]],
    hint: 'About 3 for a lit cigarette, 5 for a torch, 6 for a bonfire, 7 when burned or in weak sunlight, 8 in direct sunlight, 9 in a burning building (V20 p.299).',
    why: humanity() < t.val ? 'You never roll more dice than your Humanity.' : '',
    after: (r) => ({ text: r.netSuccesses > 0 ? `You stand your ground for ${plural(r.netSuccesses, 'turn')}. Five successes in all end it: count them as a long task.` : 'You flee in blind panic (V20 p.299).' })
  });
}

function wakeRoll() {
  const per = api.traits().find(x => x.id === 'vampire_attr_per')?.val || 0;
  const auspex = api.traits().find(x => /^auspex/i.test(x.name))?.val || 0;
  api.setUpPool(per + auspex, 8, 'Notice something by day', {
    parts: [['Perception', per], ...(auspex ? [['Auspex', auspex]] : [])], hint: 'Difficulty 8 (V20 p.262). If you notice, roll Humanity to wake.',
    after: (r) => (r.netSuccesses < 1 ? { text: 'You sleep on.' } : { text: 'Something is wrong. Now wake up.', label: 'Set up Humanity', run: () => api.setUpPool(humanity(), 8, 'Wake by day', {
      parts: [['Humanity', humanity()]], hint: 'Difficulty 8.',
      after: (x) => ({ text: x.netSuccesses < 1 ? 'You slip back into sleep.' : `${x.netSuccesses >= 5 ? 'Awake for the scene' : `Awake for ${plural(x.netSuccesses, 'turn')}`}. By day you never roll more dice than your Humanity.` })
    }) })
  });
}

/** Changeling: Banality pushes in (C20 p.269). */
function banalityRoll() {
  const add = (n) => { const now = api.getPool('changeling_banality_sq'); api.setPool('changeling_banality_sq', Math.min(10, now + n), false, 'Banality'); api.toast(now + n > 10 ? 'More than 10 points: your Banality rating goes up by 1 (C20 p.174).' : `Banality is now ${now + n}.`); };
  api.setUp({ name: 'Banality trigger', traits: [{ id: 'changeling_glamour_dots', name: 'Glamour' }], mod: 0, difficulty: 8, specialty: false, wounds: false }, {
    title: 'Banality trigger', hint: 'Difficulty 8 (C20 p.269). For breaking an oath, touching cold iron, your Antithesis and the like.',
    after: (r) => {
      if (r.netSuccesses > 0) return { text: 'You shrug it off.' };
      const n = r.isBotch ? Math.max(1, r.dice.filter(d => d.val === 1).length) : 1;
      return { text: r.isBotch ? 'A botch: one for each 1.' : 'It gets in.', label: `Add ${n} Banality`, run: () => add(n) };
    }
  });
}

function rageRoll() {
  const st = api.capture();
  const rage = api.traits().find(x => x.id === 'werewolf_rage_dots')?.val || 0;
  const calm = rankCalm(rankNumber(st.inputs.werewolf_rank_val));
  const diff = Math.min(10, rageDifficulty(moon, st.inputs.werewolf_char_auspice, st.werewolfForm) + calm.harder);
  api.setUpPool(Math.max(rage, amount('rage')), diff, 'Rage', {
    hint: `Difficulty ${diff} for tonight's moon. Change it if your Storyteller says so.`,
    why: `${MOONS[moon].label}${diff < MOONS[moon].difficulty ? ', one easier under your own moon or in Crinos' : ''}${calm.harder ? `, ${calm.harder} harder to frenzy at your Rank` : ''}.`,
    after: (r) => (r.netSuccesses >= calm.needs
      ? { text: r.netSuccesses >= 6 ? 'Six or more: a berserk frenzy (W20 p.261).' : `${{ 4: 'Four', 5: 'Five' }[calm.needs]} or more: you frenzy.`, ...(r.netSuccesses < 6 ? { label: 'Spend 1 Willpower to stay in control', run: () => spend('wp') } : {}) }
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
export const afterCasting = (kind, sphere, quint = 0, extra = 0) => (r) => [
  extra && r.netSuccesses > 0 ? { text: r.netSuccesses > extra ? `${extra} of those only make up for the difficulty past 10.` : `Not enough: past difficulty 10 you needed more than ${extra}.` } : null,
  r.netSuccesses > extra ? { text: castingReach(r.netSuccesses - extra) } : null,
  quint > 0 ? { text: 'Paid for it yet?', label: `Spend ${quint} Quintessence`, run: () => spend('quint', quint) } : null,
  paradoxOffer(kind, sphere, r)
];
const paradoxOffer = (kind, sphere, r) => {
  const n = castingParadox({ kind, sphere }, r);
  return n ? { text: r.isBotch ? 'A botched casting.' : 'Vulgar magick draws Paradox.', label: `Take ${n} Paradox`, run: () => setAmount('para', Math.min(20, amount('para') + n)) } : null;
};

/** The cost of a power, offered beside the result so it is not forgotten. */
export const afterCost = (pool, n) => () => (n ? { text: 'Paid for it yet?', label: `Spend ${n} ${POOLS[api.splat()][pool][0]}`, run: () => spend(pool, n) } : null);

/* ---------- Werewolf: the moon, changing form, stepping sideways ---------- */

function moonrise() {
  pickOne('Which moon is up?', 'You regain Rage when you first see it tonight. The phase also sets how hard it is to resist frenzy.', Object.entries(MOONS).map(([k, m]) => [k, m.label]), moon, (key) => {
    moon = key;
    try { localStorage.setItem(MOON_KEY, moon); } catch (e) { /* this visit only */ }
    const now = amount('rage'), to = rageAtMoonrise(moon, api.capture().inputs.werewolf_char_auspice, now, api.traits().find(x => x.id === 'werewolf_rage_dots')?.val || 0);
    setAmount('rage', to);
    api.toast(to > now ? `${MOONS[moon].label}: Rage ${now} to ${to}.` : `${MOONS[moon].label}. Your Rage is already full.`);
    api.redrawAttacks();
  });
}


function shiftRoll() {
  const from = api.form();
  const name = (f) => WEREWOLF_FORMS[f].label;
  const steps = formSteps(from);
  api.setUp({
    name: 'Change form', traits: [{ id: 'werewolf_attr_sta', name: 'Stamina' }, { id: 'werewolf_abi_0_primal-urge', name: 'Primal-Urge' }],
    mod: 0, difficulty: WEREWOLF_FORMS[from].shift, specialty: false, wounds: true
  }, {
    title: 'Change form',
    hint: `From ${name(from)}. Successes needed: ${steps.map(s => `${name(s.form)} ${s.need}`).join(', ')}. No roll if you spend 1 Rage or go back to your breed form.`,
    after: (r) => {
      const can = steps.filter(s => s.need <= r.netSuccesses);
      return can.length ? { text: 'You can change to:', picks: can.map(s => [name(s.form), () => api.setForm(s.form)]) } : { text: r.isBotch ? 'A botch: the change goes wrong.' : `You stay in ${name(from)}.` };
    }
  });
}

function sidewaysRoll() {
  const g = api.traits().find(x => x.id === 'werewolf_gnosis_dots')?.val || 0;
  api.setUpPool(g, null, 'Step sideways', {
    parts: [['Gnosis', g]],
    hint: 'The difficulty is the Gauntlet here. Usually 9 in a lab, 8 downtown, 7 on a city street, 6 in the country, 5 in deep wilderness, 4 or less at a strong caern (W20 p.309).',
    after: (r) => ({ text: sidewaysResult(r) })
  });
}

/** Rolls only this game has, for the Do tab: { heading, list: [{ name, text, run }] }. */
export function ownRolls() {
  const sp = api.splat();
  const dots = (re) => api.traits().some(t => re.test(t.id) && t.val > 0);
  if (sp === 'werewolf') {
    const perm = api.traits().find(x => x.id === 'werewolf_rage_dots')?.val || 0;
    return { heading: 'Garou', list: [
      { name: 'Change form', text: 'Stamina + Primal-Urge', run: shiftRoll },
      { name: 'Resist frenzy', text: `Rage, under a ${MOONS[moon].label.toLowerCase()}`, run: rageRoll },
      { name: 'Moonrise', text: 'Pick the moon and regain Rage', run: moonrise },
      { name: 'Extra action', text: 'Costs 1 Rage', run: () => { if (spend('rage')) api.toast(`Extra action taken. At most ${Math.floor(perm / 2)} Rage a turn for you.`); } },
      { name: 'Step sideways', text: 'Gnosis against the Gauntlet', run: sidewaysRoll },
      { name: 'Meditate for Gnosis', text: 'Wits + Enigmas', run: () => api.setUp({ name: 'Meditate for Gnosis', traits: [{ id: 'werewolf_attr_wit', name: 'Wits' }, { id: 'werewolf_abi_2_enigmas', name: 'Enigmas' }], mod: 0, difficulty: 8, specialty: false, wounds: true }, {
        title: 'Meditate for Gnosis', hint: 'An hour in one place, once a day. Difficulty 8, 1 harder for each extra day in the same week (W20 p.146).',
        after: (r) => (r.netSuccesses > 0 ? { text: 'One Gnosis for the hour.', label: 'Regain 1 Gnosis', run: () => setAmount('gnosis', Math.min(10, amount('gnosis') + 1)) } : { text: 'Nothing comes today.' })
      }) }] };
  }
  if (sp === 'vampire') {
    const hunt = (name, attr, abi) => {
      const t = [`vampire_attr_${attr}`, abi].map(id => api.traits().find(x => x.id === id)).filter(Boolean);
      return { name, text: t.map(x => x.name).join(' + '), run: () => api.setUp({ name, traits: t.map(x => ({ id: x.id, name: x.name })), mod: 0, difficulty: null, specialty: false, wounds: true }, {
        title: name, hint: 'One roll per hour of hunting. The difficulty is the area: 4 in a slum, 5 in a poorer area, 6 downtown, 7 in a suburb, 8 where it is well patrolled (V20 p.259-260). Fame and Domain make it easier; Herd adds dice.',
        after: (x) => (x.isBotch ? { text: 'A botch: the hunt goes wrong.' } : (x.netSuccesses < 1 ? { text: 'An hour with nothing to show for it.' } : { text: 'You catch someone. Add the Blood you drink with + on Blood.' }))
      }) };
    };
    return { heading: 'Kindred', list: [{ name: 'Resist frenzy', text: 'Self-Control', run: frenzyRoll }, { name: 'Resist fear', text: 'Courage, against fire and sunlight', run: fearRoll }, { name: 'Wake up tonight', text: 'Costs 1 Blood', run: () => spend('blood') }, { name: 'Wake by day', text: 'Perception, then Humanity', run: wakeRoll }, hunt('Hunt the streets', 'wit', 'vampire_abi_0_streetwise'), hunt('Hunt by seduction', 'app', 'vampire_abi_0_subterfuge'), hunt('Hunt by chase', 'sta', 'vampire_abi_0_athletics')] };
  }
  if (sp === 'mage') return { heading: 'Magick', list: [{ name: 'Cast an effect', text: 'Arete. Opens the casting helper', run: () => api.openCasting() }, { name: 'My rotes', text: 'Your own notes and rolls', run: () => openCards('rotes', 'Rotes') }, ...(amount('para') ? [{ name: 'Paradox backlash', text: `${amount('para')} Paradox, difficulty 6`, run: backlashRoll }] : [])] };
  if (sp === 'changeling') return { heading: 'Arts', list: [
    ...(dots(/^changeling_adv_1_/) ? [{ name: 'Cast a cantrip', text: 'Art + Realm. Opens the cantrip helper', run: () => api.openHelper('cantripCasting') }] : []),
    { name: 'Banality trigger', text: 'Glamour, difficulty 8', run: banalityRoll },
    { name: 'Understand a Dreamer', text: 'Perception + Kenning', run: () => api.setUp({ name: 'Understand a Dreamer', traits: [{ id: 'changeling_attr_per', name: 'Perception' }, { id: 'changeling_abi_0_kenning', name: 'Kenning' }], mod: 0, difficulty: 8, specialty: false, wounds: true }, {
      title: 'Understand a Dreamer', hint: 'The first step of Reverie. Difficulty 8 (C20 p.261).',
      after: (r) => ({ text: r.netSuccesses < 1 ? 'You do not see what drives them yet.' : `Spend ${['a month', 'two weeks', 'a week', 'a day', 'a few hours'][Math.min(5, r.netSuccesses) - 1]} with them to learn what inspires them.` })
    }) }] };
  if (sp === 'mortal') {
    const st = api.capture(), vitae = hasVitae(st), arts = typeOf(st) === 'Kinain' && powerRows(st).some(r => !isRealm(r.name));
    return { heading: 'Your powers', list: [
      ...(vitae ? [{ name: 'Resist frenzy', text: 'Self-Control', run: ghoulFrenzy }, { name: 'Drink vampire blood', text: 'Fills your Blood', run: () => { const cap = st.dots.mortal_blood_dots || 2, now = amount('blood'); if (now >= cap) { api.toast(`You are full: your body holds ${cap}.`); return; } setAmount('blood', now + 1); api.toast(`Blood ${now} to ${now + 1}. Three drinks from the same vampire bind you.`); } }] : []),
      ...(st.dots.mortal_rage_dots > 0 ? [{ name: 'Resist frenzy', text: 'Rage, and fewer than 4 successes is good', run: () => api.setUpPool(amount('rage'), rageDifficulty(moon, '', 'homid'), 'Rage: hold back', { parts: [['Rage', amount('rage')]], hint: 'Rolled like a werewolf\u2019s: the difficulty follows the moon, from 8 at new moon to 4 at full moon (W20 p.261).', after: (r) => ({ text: r.netSuccesses >= 4 ? 'Four or more: you lose yourself.' : 'You keep your head.' }) }) }] : []),
      ...(arts ? [{ name: 'Cast a cantrip', text: 'Art + Realm. Opens the cantrip helper', run: () => api.openHelper('kinainCasting') }] : []),
      ...(!addonOf(st) && dots(/^mortal_adv_0_/) ? [{ name: 'Use a Path or psychic power', text: 'Opens Numina tools', run: () => api.openHelper('numinaHelper') }] : []),
      ...(dots(/^mortal_faith_dots/) ? [{ name: 'Call on True Faith', text: 'Repel, or resist a power', run: () => api.openHelper('faithHelper') }] : [])] };
  }
  return { heading: '', list: [] };
}

export function initActions(options) { api = options; }

/* ---------- the Powers tab in Play ---------- */

const POWERS = { mortal: [['Powers', 'mortal_adv_0_']], vampire: [['Disciplines', 'vampire_adv_0_']], werewolf: [['Gifts', 'werewolf_adv_1_', 'werewolf_adv_2_']], mage: [['Spheres', 'mage_adv_0_']], changeling: [['Arts', 'changeling_adv_1_']], wraith: [['Arcanoi', 'wraith_adv_1_']] };

/** The character's powers, each with the cards its player wrote. `cards` is that list. */
export function powerGroups(cards) {
  const sp = api.splat(), names = api.capture ? api.capture() : { splat: sp, inputs: {} };
  const pools = spendable();
  const type = sp === 'mortal' ? addonOf(names) : null;
  return POWERS[sp].map(([head, ...prefixes]) => {
    const heading = sp === 'mortal' ? (type?.power?.[0] || 'Numina') : head;
    const rated = api.traits().filter(t => t.val > 0 && prefixes.some(p => t.id.startsWith(p)));
    const list = rated.flatMap(t => {
      const size = sp === 'werewolf' ? `Level ${t.val}` : `${t.val} ${t.val === 1 ? 'dot' : 'dots'}`;
      if (sp === 'mage') return [{ name: callIt(names, t.name), lines: [size, 'Opens the casting helper'], run: () => api.openCasting(t.val) }];
      if (sp === 'changeling') return [{ name: t.name, lines: [size, 'Opens the cantrip helper'], run: () => { api.pickArt(t.id); api.openHelper('cantripCasting'); } }];
      if (type && heading === 'Arts') return [{ name: t.name, lines: [size, isRealm(t.name) ? 'Realm' : 'Opens the cantrip helper'], run: () => { if (!isRealm(t.name)) api.pickArt(t.id); api.openHelper('kinainCasting'); } }];
      const open = () => openCards(t.name);
      const mine = cards.filter(c => powerKey(c.power) === powerKey(t.name));
      if (!mine.length) return [{ name: callIt(names, t.name), lines: [size, 'Add what it rolls'], run: open }];
      return mine.map(c => ({ name: c.name, lines: [`${t.name} ${t.val}`, [c.traits.map(x => x.name).join(' + '), c.cost && pools[c.pool] ? `${c.cost} ${pools[c.pool].label}` : ''].filter(Boolean).join(', ') || 'Your notes'], run: open }));
    });
    if (sp === 'mortal') list.unshift(...ownRolls().list.map(o => ({ name: o.name, lines: [o.text], run: o.run }))); // the Path, psychic and Faith helpers
    if (sp === 'mage') list.push(...cards.filter(c => powerKey(c.power) === 'rotes').map(c => ({ name: c.name, lines: [['Rote', c.page].filter(Boolean).join(', '), [c.traits.map(x => x.name).join(' + '), c.cost && pools[c.pool] ? `${c.cost} ${pools[c.pool].label}` : ''].filter(Boolean).join(', ') || 'Your notes'], run: () => openCards('rotes', 'Rotes') })));
    if (sp === 'mage' && list.length) list.push({ name: 'My rotes', lines: ['Your own notes and rolls'], run: () => openCards('rotes', 'Rotes') });
    return { heading, list };
  }).filter(g => g.list.length);
}
