/**
 * extras.js: XP log, starting-pool helper, Mage casting, Human types, damage helper and screen-reader names.
 * Everything typed by the player is shown with textContent / value, never as HTML.
 */
import { aspectLabel, aspectsOf, pathFacts, spellCount, PRACTICE_ABILITIES } from './paths.js';
import { fromHunters } from './lists.js';
import {
  cantripRoll, healthIds, extraBruised, hasHugeSize, parseXpLog, xpTotals, XP_LOG_MAX, startingPools, CASTING_KINDS, castingRoll,
  DAMAGE_TYPES, SOAK_SPECIAL, soakPool, damageAfterSoak, markDamage, nextHealing, healsLikeHuman
} from './tools.js';
import {
  HUMAN_TYPES, humanType, noVirtues, PATHS, PHENOMENA, FAITH_LABELS, FAITH_START_MAX, faithDots, faithRoll, pathRoll, psychicRoll, psychicCap
} from './human.js';
import { ADDONS, addonOf, typeOf, hasVitae, isRealm, powerRows, REALM_NAMES } from './addons.js';
import { identityOf } from './identity.js';
import { howBox } from './explain-ui.js';
import { CASTING_CHANGES, fallDamage } from './situation.js';
import { afterCasting, afterCost } from './actions.js';
import { purchases } from './buy.js';
import { keepPoolsInStep } from './easy.js';
import { creating } from './flow.js';
import { computeCreation } from './creation.js';
import { pathParts, findAbility } from './course.js';
import { callIt, ownName } from './names.js';

let api; // { splat, capture, applyDots, setDice, changed, toast }

const el = (tag, props = {}, ...kids) => {
  const n = Object.assign(document.createElement(tag), props);
  n.append(...kids);
  return n;
};
const byId = (id) => document.getElementById(id);

/* ---------- XP log ---------- */

let xpDialog;
let lastBuy = null; // { sp, id, from, entry } so one purchase can be taken back

/** What is left in the XP log of the sheet on screen. */
const xpLeft = (sp) => xpTotals(parseXpLog(byId(`${sp}_xplog`)?.value)).left;

/** XP given while the character is being made, as the log has it: { earned, spent, left, any }. */
export function bonusXp() {
  const sp = api.splat(), t = xpTotals(parseXpLog(byId(`${sp}_xplog`)?.value));
  return { ...t, any: t.left > 0 && purchases(api.capture(), api.traits()).some(p => p.prices.some(x => x.xp <= t.left)) };
}
export function addBonusXp(n) {
  const sp = api.splat(), list = parseXpLog(byId(`${sp}_xplog`)?.value);
  if (!(n > 0 && n <= 999) || list.length >= XP_LOG_MAX) return false;
  list.push(['+', n, 'Extra XP at creation']);
  saveXp(sp, list);
  return true;
}

function buy(sp, p, price) {
  const store = byId(`${sp}_xplog`);
  const list = parseXpLog(store.value);
  if (list.length >= XP_LOG_MAX) { api.toast('The log is full. Remove an old entry first.'); return; }
  const entry = ['-', price.xp, `${p.name} ${p.from} to ${p.to}`.slice(0, 60)];
  list.push(entry);
  saveXp(sp, list);
  api.setDot(p.id, p.to);
  lastBuy = { sp, id: p.id, from: p.from, entry: JSON.stringify(entry) };
  api.toast(`${p.name} is now ${p.to}. ${price.xp} XP spent.`);
}

function undoBuy() {
  const { sp, id, from, entry } = lastBuy;
  const list = parseXpLog(byId(`${sp}_xplog`).value);
  const at = list.map(e => JSON.stringify(e)).lastIndexOf(entry);
  if (at >= 0) list.splice(at, 1);
  saveXp(sp, list);
  api.setDot(id, from);
  lastBuy = null;
}

function saveXp(sp, list) {
  byId(`${sp}_xplog`).value = JSON.stringify(list);
  const field = byId(`${sp}_exp_val`);
  const tot = xpTotals(list);
  if (field) field.value = list.length ? `${tot.left} left (${tot.earned} earned)` : '';
  api.changed();
}

/** Writes XP earned into a state that is not on the page yet. */
export function earnXp(st, n, why = 'Session') {
  const list = parseXpLog(st.inputs[`${st.splat}_xplog`]);
  if (list.length >= XP_LOG_MAX) return false;
  list.push(['+', n, why]);
  const tot = xpTotals(list);
  st.inputs[`${st.splat}_xplog`] = JSON.stringify(list);
  st.inputs[`${st.splat}_exp_val`] = `${tot.left} left (${tot.earned} earned)`;
  return true;
}

/** "Raise to 3 for 4 XP", for the menu on a trait. Null when it can't be afforded. */
export function raiseOffer(id) {
  const sp = api.splat();
  const left = xpLeft(sp);
  if (left <= 0) return null;
  const p = purchases(api.capture(), api.traits()).find(x => x.id === id);
  const price = p?.prices.find(x => x.xp <= left);
  if (!price || p.prices.length > 1) return p && price ? { text: `Raise to ${p.to}\u2026`, run: () => openXpLog(sp, p.name) } : null;
  return { text: `Raise to ${p.to} for ${price.xp} XP`, run: () => buy(sp, p, price) };
}

export function openXpLog(sp, find = '') {
  const store = byId(`${sp}_xplog`);
  if (!xpDialog) {
    xpDialog = el('dialog', { className: 'modal-overlay xp-dialog no-print' });
    xpDialog.setAttribute('aria-label', 'XP log');
    document.body.append(xpDialog);
  }
  const draw = () => {
    const list = parseXpLog(store.value);
    const t = xpTotals(list);
    const save = () => { saveXp(sp, list); draw(); };
    const amount = el('input', { type: 'number', min: 1, max: 999, value: 1, className: 'xp-amount' });
    amount.setAttribute('aria-label', 'XP amount');
    const what = el('input', { type: 'text', maxLength: 60, placeholder: 'What for? e.g. Session 3, Brawl 2 to 3', className: 'xp-what' });
    what.setAttribute('aria-label', 'What the XP was for');
    const add = (sign) => () => {
      const n = Math.trunc(Number(amount.value));
      if (!(n > 0 && n <= 999)) return api.toast('Enter an amount from 1 to 999');
      if (list.length >= XP_LOG_MAX) return api.toast('The log is full. Remove an old entry first.');
      list.push([sign, n, what.value.trim()]);
      save();
    };
    const rows = list.map((e, i) => {
      const del = el('button', { type: 'button', className: 'btn-icon-remove', textContent: '×', onclick: () => { list.splice(i, 1); save(); } });
      del.setAttribute('aria-label', `Remove entry ${i + 1}`);
      return el('li', {}, el('b', { textContent: `${e[0] === '+' ? '+' : '−'}${e[1]}` }), el('span', { textContent: e[2] || (e[0] === '+' ? 'Earned' : 'Spent') }), del);
    }).reverse();
    const shop = el('div', { className: 'xp-shop' });
    if (t.left > 0) {
      const all = purchases(api.capture(), api.traits()).filter(p => p.prices.some(x => x.xp <= t.left));
      const search = el('input', { type: 'text', value: find, placeholder: `Find among ${all.length} you can afford` });
      search.setAttribute('aria-label', 'Find a trait to raise');
      const rowsOf = () => all.filter(p => p.name.toLowerCase().includes(search.value.trim().toLowerCase())).map(p => el('li', {},
        el('span', { textContent: `${p.name} ${p.from} \u2192 ${p.to}` }),
        ...p.prices.map(x => el('button', { type: 'button', className: 'btn btn-sm', disabled: x.xp > t.left, textContent: `${x.label ? `${x.label}: ` : ''}${x.xp} XP`, onclick: () => { find = ''; buy(sp, p, x); draw(); } }))));
      const ul = el('ul', { className: 'xp-buy' }, ...rowsOf());
      search.addEventListener('input', () => ul.replaceChildren(...rowsOf()));
      shop.append(el('h4', { textContent: 'You can afford' }), search, ul);
      if (sp === 'mortal' && typeOf(api.capture()) === 'Kinfolk') shop.append(el('p', { className: 'helper-note', textContent: 'A level 1 Gift costs 15 for your breed or tribe and 20 for any other, 5 more when a werewolf teaches it (W20 p.383). Log it below.' }));
      if (sp === 'werewolf') shop.append(el('p', { className: 'helper-note', textContent: 'A new Gift costs its level \u00d7 3, or \u00d7 5 outside your breed, auspice and tribe. Log it below.' }));
    }
    if (lastBuy?.sp === sp) shop.append(el('button', { type: 'button', className: 'btn btn-sm', textContent: 'Undo the last purchase', onclick: () => { undoBuy(); draw(); } }));
    xpDialog.replaceChildren(el('div', { className: 'modal-content xp-box' },
      el('h3', { textContent: 'XP' }),
      el('p', { className: 'xp-total', textContent: `Earned ${t.earned} · Spent ${t.spent} · Left ${t.left}` }),
      ...(t.earned ? [] : [el('p', { className: 'helper-note', textContent: 'Add the XP your Storyteller gives you. What you can afford then shows up here.' })]),
      shop,
      el('h4', { textContent: 'Log' }),
      el('div', { className: 'xp-form' }, amount, what,
        el('button', { type: 'button', className: 'btn', textContent: '+ Earned', onclick: add('+') }),
        el('button', { type: 'button', className: 'btn', textContent: '− Spent', onclick: add('-') })),
      el('ul', { className: 'xp-list' }, ...rows),
      el('button', { type: 'button', className: 'btn btn-accent', textContent: 'Done', onclick: () => xpDialog.close() })));
  };
  draw();
  if (!xpDialog.open) xpDialog.showModal();
}

/* ---------- starting pools ---------- */

let poolsShownFor = '';

/** Open while a character is being made, folded otherwise, and gone once the numbers are on the sheet. */
function drawPoolHelper(sp) {
  const box = byId(`${sp}_pool_helper`);
  if (!box) return;
  const state = api.capture();
  const info = startingPools(state);
  const set = info && !info.missing.length && info.options.some(o => Object.keys(o.dots).filter(id => id.endsWith('_dots')).every(id => (Number(state.dots?.[id]) || 0) >= o.dots[id]));
  box.hidden = !info || set || Boolean(computeCreation(state)?.xp?.beyond);
  if (box.hidden) return box.replaceChildren();
  const making = creating();
  if (poolsShownFor !== `${sp}${making}`) { poolsShownFor = `${sp}${making}`; box.open = making; }
  const kids = [el('p', { className: 'helper-note', textContent: info.note })];
  if (info.missing.length) kids.push(el('p', { className: 'helper-note', textContent: `Fill in ${info.missing.join(', ')} to get your starting numbers.` }));
  info.options.forEach(o => {
    kids.push(el('button', {
      type: 'button', className: 'btn btn-sm', textContent: `Set ${o.label}`,
      onclick: () => { api.applyDots(o.dots); api.toast(/then (mark .*)$/.test(o.label) ? `Willpower set. Now ${o.label.match(/then (mark .*)$/)[1]}.` : 'Starting values set. Undo by clicking the dots.'); }
    }));
  });
  box.replaceChildren(el('summary', { textContent: 'Starting values' }), ...kids);
}

/* ---------- Mage casting ---------- */

function bindCasting() {
  const root = byId('mageCasting');
  if (!root) return;
  const kind = byId('castKind');
  Object.entries(CASTING_KINDS).forEach(([v, k]) => kind.append(el('option', { value: v, textContent: k.label })));
  const out = byId('castResult');
  const picks = byId('castChanges');
  CASTING_CHANGES.forEach(([label, by]) => {
    const b = button(label, () => { b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')); show(); });
    b.append(el('small', { textContent: ` ${Math.abs(by)} ${by > 0 ? 'harder' : 'easier'}` }));
    b.dataset.by = by;
    b.setAttribute('aria-pressed', 'false');
    picks.append(b);
  });
  // only for a mage who says Data for Correspondence: the book's optional rule (M20 p.467)
  const web = button('In the Digital Web, using Data', () => { web.setAttribute('aria-pressed', String(web.getAttribute('aria-pressed') !== 'true')); show(); });
  web.append(el('small', { textContent: ' 1 easier' }));
  web.dataset.by = -1;
  web.setAttribute('aria-pressed', 'false');
  picks.append(web);
  const changes = () => [...picks.querySelectorAll('[aria-pressed="true"]:not([hidden])')].reduce((t, b) => t + Number(b.dataset.by), 0);
  const quint = () => Math.min(3, Math.max(0, parseInt(byId('castQuint').value, 10) || 0));
  const read = () => castingRoll({
    sphere: byId('castSphere').value, kind: kind.value, modifier: (parseInt(byId('castMod').value, 10) || 0) + changes() - quint(),
    arete: api.capture().dots?.mage_arete_dots, willpower: api.capture().dots?.mage_wp_dots
  });
  const low = () => { const d = api.capture().dots || {}; return d.mage_wp_dots > 0 && d.mage_wp_dots < (d.mage_arete_dots || 1); };
  const about = (r) => ({
    parts: [[low() ? 'Willpower' : 'Arete', r.pool]],
    why: `It comes from your highest Sphere, the kind of effect and any modifier (M20 p.502–503).`
  });
  const how = howBox('casting', { pool: 1, difficulty: 6, noWounds: true, ...about({ pool: 1 }) });
  out.after(how);
  const show = () => {
    web.hidden = ownName(api.capture(), 'Correspondence') !== 'Data';
    const r = read();
    how.update({ ...r, noWounds: true, ...about(r) });
    out.textContent = `Roll ${r.pool}d10 (${low() ? 'your Willpower, because it is below your Arete: M20 p.329' : 'your Arete'}) at difficulty ${r.difficulty}. ${r.note}`;
  };
  root.addEventListener('input', show);
  root.addEventListener('change', show);
  root.addEventListener('toggle', show);
  byId('castRollBtn').addEventListener('click', () => {
    const r = read();
    api.setDice(r.pool, r.difficulty, 'Magick (Arete)', { wounds: false, long: true, ...about(r), after: afterCasting(kind.value, byId('castSphere').value, quint(), r.extra) });
  });
}

/* ---------- Changeling cantrips ---------- */

const cantrip = { art: '', realms: new Set(), missing: 0, wyrd: 'wyrd', bunk: 0, affinity: false, mod: 0 };

function drawCantrip() {
  const kinain = api.splat() === 'mortal', box = byId(kinain ? 'kinainBody' : 'cantripBody');
  if (!box) return;
  const traits = api.traits(), rows = kinain ? powerRows(api.capture()).map(r => ({ id: r.id, name: r.name, val: r.dots })) : [];
  const arts = kinain ? rows.filter(r => !isRealm(r.name)) : traits.filter(t => /^changeling_adv_1_/.test(t.id) && t.val > 0);
  const every = kinain ? REALM_NAMES.map(n => rows.find(r => r.name.toLowerCase() === n.toLowerCase()) || { id: '', name: n, val: 0 }) : traits.filter(t => /^changeling_adv_2_/.test(t.id)), realms = every.filter(t => t.val > 0);
  if (!arts.length) { box.replaceChildren(note('Give an Art and a Realm some dots first. Then this works out the dice, the difficulty and the Glamour.')); return; }
  const key = (t) => (kinain ? t.name.toLowerCase() : t.id.replace(/^changeling_adv_2_/, ''));
  const c = cantrip;
  if (!arts.some(a => a.id === c.art)) c.art = arts[0].id;
  [...c.realms].forEach(k => { if (!every.some(t => key(t) === k)) c.realms.delete(k); });
  const num = (min, max, prop) => { const i = el('input', { type: 'number', min, max, value: c[prop] }); i.addEventListener('input', () => { c[prop] = i.value; show(); }); return i; };
  const sel = (options, prop) => { const s = pick(options, c[prop]); s.addEventListener('change', () => { c[prop] = s.value; show(); }); return s; };
  const out = el('p', { className: 'cast-result' });
  out.setAttribute('aria-live', 'polite');
  const go = button('Set up roll', () => {
    const r = read(), art = arts.find(a => a.id === c.art), realm = realms.find(t => key(t) === r.realm);
    api.setUp({
      name: `Cantrip: ${art.name}`, traits: [art, ...(realm ? [realm] : [])].map(t => ({ id: t.id, name: t.name })),
      mod: 0, difficulty: r.difficulty, specialty: false, wounds: true
    }, { title: `Cantrip: ${art.name}`, hint: 'Worked out in the cantrip helper. Change it if your Storyteller says so.', after: afterCost('glamour', r.glamour) });
  }, 'btn btn-accent');
  const read = () => cantripRoll({
    art: arts.find(a => a.id === c.art)?.val, realms: Object.fromEntries(every.filter(t => c.realms.has(key(t))).map(t => [key(t), t.val])),
    missing: c.missing, wyrd: c.wyrd === 'wyrd', bunk: c.bunk, affinity: c.affinity, modifier: c.mod
  });
  const show = () => {
    const r = read(), art = arts.find(a => a.id === c.art), realm = realms.find(t => key(t) === r.realm);
    go.disabled = !r.ready;
    out.textContent = r.ready
      ? `Roll ${r.pool} ${r.pool === 1 ? 'die' : 'dice'} (${art.name} ${art.val}${realm ? ` + ${realm.name} ${realm.val}` : ''}) at difficulty ${r.difficulty}. ${r.glamour ? `Costs ${r.glamour} Glamour.` : 'Costs no Glamour.'}${r.ask ? ' You lack the main Realm, and the book doesn\u2019t say what it counts as in the pool. Ask your Storyteller (C20 p.232).' : ''}`
      : 'Tap the Realm that covers your target: Actor, Fae, Nature or Prop.';
  };
  const chips = el('div', { className: 'realm-picks', role: 'group' }, ...every.map(t => {
    const b = button(t.val ? `${t.name} ${t.val}` : `${t.name}: none`, () => { const k = key(t); if (c.realms.has(k)) c.realms.delete(k); else c.realms.add(k); b.setAttribute('aria-pressed', String(c.realms.has(k))); show(); });
    b.setAttribute('aria-pressed', String(c.realms.has(key(t))));
    return b;
  }));
  chips.setAttribute('aria-label', 'Realms used');
  const tick = el('input', { type: 'checkbox', checked: c.affinity });
  tick.addEventListener('change', () => { c.affinity = tick.checked; show(); });
  box.replaceChildren(
    el('div', { className: 'cast-grid' }, field('Art', sel(arts.map(a => [a.id, `${a.name} ${a.val}`]), 'art')), field('Type', sel([['wyrd', 'Wyrd: 1 Glamour'], ['chimerical', 'Chimerical: free']], 'wyrd'))),
    el('p', { className: 'realm-label', textContent: 'Realms used' }), chips,
    el('div', { className: 'cast-grid' }, field('Realms too low for the target', num(0, 6, 'missing')), field('Bunk', sel([[0, 'None'], ...[1, 2, 3, 4, 5].map(n => [n, `${n} easier`])], 'bunk')), field('Other modifier', num(-5, 5, 'mod'))),
    el('label', { className: 'damage-special' }, tick, ` Uses your ${kinain ? 'heritage' : 'kith'}\'s affinity Realm (1 easier)`),
    out, go,
    note('Art + your lowest Realm used, difficulty 8 (C20 p.194-196). Scene and Time add no dice and make it 1 harder each. A Realm you lack, or have too low, costs 1 Glamour (p.232). Your Storyteller rates the bunk.')
  );
  show();
}

/* ---------- Human types ---------- */

const note = (text, cls = 'helper-note') => el('p', { className: cls, textContent: text });
const button = (text, onclick, cls = 'btn btn-sm') => el('button', { type: 'button', className: cls, textContent: text, onclick });
const field = (text, control) => el('label', {}, text, control);
const pick = (options, value) => {
  const s = el('select', {});
  options.forEach(([v, t]) => s.append(el('option', { value: v, textContent: t })));
  if (options.some(([v]) => String(v) === String(value))) s.value = value;
  return s;
};
const dotsBox = (id) => document.querySelector(`#splat-mortal .dots-container[data-id="${id}"]`);

/** Parts of the sheet each type leaves out. A part that already has something in it always stays. */
function humanParts() {
  const col = (n) => n?.closest('.col'), touched = Object.keys(ADDONS), keys = ['', ...HUMAN_TYPES.map(t => t.key)], plain = HUMAN_TYPES.map(t => t.key).filter(k => noVirtues({ splat: 'mortal', inputs: { mortal_char_type: k } }));
  return {
    numina: { nodes: [col(byId('mortal_adv_0_tbody'))], hideFor: ['Ordinary', 'True Faith', 'Consor', 'Acolyte'], used: (st) => Object.entries(st.inputs).some(([k, v]) => /^mortal_adv_0_/.test(k) && v.trim()) || Object.entries(st.dots).some(([k, v]) => /^mortal_adv_0_/.test(k) && v > 0) },
    rituals: { nodes: [byId('numinaExtra')], hideFor: ['Ordinary', 'True Faith', 'Psychic', '', ...touched], used: (st) => ['mortal_cast_attr', 'mortal_affinity', 'mortal_rituals', 'mortal_practice', 'mortal_effects'].some(k => (st.inputs[k] || '').trim()) },
    virtues: { nodes: [col(dotsBox('mortal_adv_2_courage'))], hideFor: plain, used: (st) => Object.entries(st.dots).some(([k, v]) => /^mortal_adv_2_/.test(k) && v > 1) },
    humanity: { nodes: [dotsBox('mortal_humanity_dots')?.closest('.pool-box')], hideFor: plain, used: (st) => st.dots.mortal_humanity_dots > 0 },
    faith: { nodes: [dotsBox('mortal_faith_dots')?.closest('.pool-box')], hideFor: ['Ordinary', 'Sorcerer', 'Psychic', ...touched], used: (st) => st.dots.mortal_faith_dots > 0 },
    ...Object.fromEntries(['blood', 'glamour', 'gnosis', 'rage', 'banality'].map(k => [k, { nodes: [document.querySelector(`#splat-mortal [data-pool="${k}"]`)], hideFor: keys.filter(t => !ADDONS[t]?.pools.includes(k)), used: (st) => st.dots[`mortal_${k}_dots`] > 0 || st.dots[`mortal_${k}_sq`] > 0, idle: (st) => ['gnosis', 'rage'].includes(k) && !(st.dots[`mortal_${k}_dots`] > 0) }]))
  };
}

let typeOpen = false; // the list of human types, on the whole sheet
function drawHumanType(st) {
  const type = humanType(st);
  const key = type?.key || '';
  const picker = byId('humanTypePicker');
  if (!picker) return;
  if (!picker.childElementCount) {
    const groups = {};
    [...HUMAN_TYPES, { key: '', label: 'Show all', blurb: 'Every block, for mixed or older characters.' }].forEach(t => {
      const b = button(t.label, () => {
        byId('mortal_char_type').value = t.key;
        api.changed();
        refreshExtras();
        api.refreshGuide();
      });
      b.dataset.type = t.key;
      b.addEventListener('click', () => { typeOpen = false; refreshExtras(); byId('humanTypeChange').focus({ preventScroll: true }); });
      b.title = t.blurb;
      (groups[t.from || 'People'] ||= picker.appendChild(el('span', { className: 'human-type-group' }, el('small', { textContent: t.from ? `From ${t.from}` : 'People' })))).append(b);
    });
  }
  const open = typeOpen || !key, change = byId('humanTypeChange');
  picker.hidden = byId('humanTypeNote').hidden = !open;
  change.hidden = !key;
  change.textContent = open ? 'Close' : 'Change';
  change.setAttribute('aria-expanded', String(open));
  change.onclick = () => { typeOpen = !typeOpen; refreshExtras(); };
  picker.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.type === key)));
  const kept = [];
  for (const [name, p] of Object.entries(humanParts())) {
    const unwanted = p.hideFor.includes(key) || Boolean(p.idle?.(st));
    const used = unwanted && p.used(st);
    if (used && key && !p.idle?.(st)) kept.push(name === 'faith' ? 'True Faith' : name[0].toUpperCase() + name.slice(1));
    p.nodes.forEach(n => n?.classList.toggle('type-hidden', unwanted && !used));
  }
  const a = addonOf(st), show = (id, on) => byId(id).classList.toggle('type-hidden', !on), has = (k) => Boolean((st.inputs[`mortal_${k}`] || '').trim());
  show('kinRow', a?.kin || has('char_kin'));
  byId('kinRow').querySelector('.text-label').textContent = `${a?.kin?.label || 'Family'}:`;
  const names = identityOf(st).find(f => f.key === 'char_kin')?.options || [];
  if (byId('kinList').dataset.for !== key) { byId('kinList').dataset.for = key; byId('kinList').replaceChildren(...names.map(([value]) => el('option', { value }))); }
  show('yearsRow', hasVitae(st) || has('years'));
  byId('yearsRow').querySelector('.text-label').textContent = key === 'Revenant' ? 'Age:' : 'Years a ghoul:';
  show('legacyRow', ['Kinain', 'Enchanted'].includes(key) || has('char_legacies'));
  show('kinBox', hasVitae(st) || key === 'Kinain' || has('kin_box'));
  byId('kinBox').querySelector('.sub-col-title').textContent = { Revenant: 'Family weakness', Ghoul: 'What the blood does', Kinain: 'Birthright' }[key] || 'Other notes';
  const head = byId('mortal_adv_0_tbody').closest('.col').querySelector('.adv-sub-header'), power = a?.power;
  head.querySelector('.sub-col-title').textContent = !power ? 'Numina & Other Traits' : (power[0] === 'Arts' ? 'Arts & Realms' : power[0]);
  head.querySelector('.addDynRowBtn').textContent = `+ Add ${!power ? 'Numina' : (power[0] === 'Arts' ? 'Art or Realm' : power[1])}`;
  byId('numinaHelper').classList.toggle('type-hidden', Boolean(a) || ['Ordinary', 'True Faith'].includes(key) && !Object.entries(st.dots).some(([k, v]) => /^mortal_adv_0_/.test(k) && v > 0));
  show('kinainCasting', key === 'Kinain');
  document.querySelector('#splat-mortal [data-pool="glamour"] .dots-container').classList.toggle('type-hidden', key === 'Enchanted'); // points, but no dots (C20 p.462)
  byId('humanTypeNote').textContent = type
    ? `${type.blurb} Creation rules: ${type.source}.${kept.length ? ` Still shown because it has dots or text: ${kept.join(', ')}.` : ''}`
    : 'Pick a type to see only the blocks it uses. Nothing you filled in is ever removed.';
}

const numinaRows = () => [...document.querySelectorAll('#mortal_adv_0_tbody .trait-flex-row')].map(r => ({
  input: r.querySelector('.trait-name-input'), dots: Number(r.querySelector('.dots-container')?.dataset.val) || 0
}));

function drawNumina(st) {
  const box = byId('numinaHelper');
  if (!box) return;
  const key = humanType(st)?.key || '';
  const open = box.open;
  const sorcerer = key !== 'Psychic', psychic = key !== 'Sorcerer';
  const kids = [el('summary', { textContent: 'Numina tools' })];

  const add = el('select', {});
  add.setAttribute('aria-label', 'Add a Path or Phenomenon');
  add.append(el('option', { value: '', textContent: sorcerer && psychic ? 'Add a Path or Phenomenon…' : (sorcerer ? 'Add a Path…' : 'Add a Phenomenon…') }));
  const group = (label, list) => {
    const g = el('optgroup', { label });
    list.forEach(([n, p]) => g.append(el('option', { value: n, textContent: `${n} (p.${p})` })));
    add.append(g);
  };
  if (sorcerer) group('Paths, M20 Sorcerer', PATHS);
  if (psychic) group('Phenomena, M20 Sorcerer', PHENOMENA);
  add.addEventListener('change', () => {
    const name = add.value;
    const rows = numinaRows();
    if (!name) return;
    if (rows.some(r => pathParts(r.input.value).path === name)) { api.toast(`${name} is already on the sheet`); add.value = ''; return; }
    const free = rows.find(r => !r.input.value.trim() && !r.dots);
    if (!free) { api.toast('No empty row. Use + Add Numina first.'); add.value = ''; return; }
    free.input.value = name;
    free.input.dispatchEvent(new Event('input', { bubbles: true }));
    api.changed();
    refreshExtras();
  });
  kids.push(add);

  const known = numinaRows().filter(r => r.input.value.trim() && r.dots);
  if (known.length) {
    const find = (list, n) => list.find(([x]) => n.toLowerCase().includes(x.toLowerCase()) || pathParts(n).path === x);
    const prev = box.dataset;
    const which = pick(known.map((r, i) => [i, `${callIt(st, r.input.value.trim())} ${r.dots}`]), prev.which);
    const cur = known[which.value];
    const hunters = fromHunters(cur.input.value);
    const { path: name, ability: basis } = pathParts(cur.input.value);
    const isPhen = Boolean(find(PHENOMENA, name)) && !PATHS.some(([x]) => x.toLowerCase() === name.toLowerCase());
    const mind = isPhen && /mind shields/i.test(name);
    const mode = isPhen || hunters ? 'psychic' : 'path';
    const level = pick(Array.from({ length: Math.min(5, cur.dots) }, (_, i) => [i + 1, `Level ${i + 1}`]), prev.level || cur.dots);
    const facts = pathFacts(name), aspects = mode === 'path' && facts.spells ? aspectsOf(name) : [];
    const spell = aspects.length > 0 && (!facts.rituals || prev.cast !== 'ritual'); // a spell counts its Aspects, a ritual has a level
    const out = el('p', { className: 'cast-result' });
    out.setAttribute('aria-live', 'polite');
    const kindOf = aspects.length && facts.rituals ? pick([['spell', 'Spell'], ['ritual', 'Ritual']], spell ? 'spell' : 'ritual') : null;
    kindOf?.addEventListener('change', () => { box.dataset.cast = kindOf.value; drawNumina(api.capture()); });
    const grid = el('div', { className: 'cast-grid' }, field('Power', which), ...(kindOf ? [field('What you cast', kindOf)] : []), ...(mind || hunters || spell ? [] : [field('Level used', level)]));
    let ability;
    if (mode === 'path') {
      const list = [...document.querySelectorAll('#splat-mortal .dots-container[data-id]')]
        .filter(d => /^mortal_(custom_)?abi_/.test(d.dataset.id) && Number(d.dataset.val) > 0)
        .map(d => [d.dataset.id, `${(d.closest('.trait-row, .trait-flex-row')?.querySelector('.trait-label')?.textContent || d.closest('.trait-row, .trait-flex-row')?.querySelector('.trait-name-input')?.value || 'Ability').trim()} ${d.dataset.val}`]);
      const based = basis && findAbility(st, basis), own = based && list.find(([id]) => id === based.id); // chosen while making the character
      ability = pick(own ? [own] : (list.length ? list : [['', 'No Abilities yet']]), own ? own[0] : prev.ability || 'mortal_abi_2_occult');
      grid.append(field('Based on Ability', ability));
    }
    // the spell counter: names and numbers only. What each level of an Aspect does is in the book.
    const memo = spellMemo[name] ||= {}, asked = spell ? aspects.map(a => {
      const s = pick([[0, 'none'], ...Array.from({ length: Math.min(5, cur.dots) }, (_, i) => [i + 1, i + 1])], memo[a] || 0);
      s.addEventListener('change', () => { memo[a] = Number(s.value); show(); });
      return field(aspectLabel(a), s);
    }) : [];
    const extraIn = (label, k, min, max) => { const n = el('input', { type: 'number', min, max, value: memo[k] || 0 }); n.addEventListener('input', () => { memo[k] = parseInt(n.value, 10) || 0; show(); }); return field(label, n); };
    const spellGrid = spell ? el('div', { className: 'cast-grid' }, ...asked, extraIn('Extra successes', 'extra', 0, 20), extraIn('Turns saved', 'saved', 0, 4), extraIn('Harder or easier', 'mod', -5, 5)) : null;
    const count = () => spellCount({ levels: aspects.map(a => memo[a]), extra: memo.extra, saved: memo.saved, modifier: memo.mod });
    const warn = note('', 'helper-warn');
    const roll = () => {
      if (mode === 'psychic') return psychicRoll({ willpower: st.dots.mortal_wp_dots, level: level.value });
      const a = (byId('mortal_cast_attr')?.value || '').trim().slice(0, 3).toLowerCase();
      const r = pathRoll({ attribute: st.dots[`mortal_attr_${a}`] || 0, ability: st.dots[ability.value] || 0, level: spell ? count().level || 1 : level.value });
      return spell ? { ...r, difficulty: count().difficulty || r.difficulty } : r;
    };
    const about = () => {
      const lvl = spell ? count().level || 1 : Number(level.value);
      const first = 'First spend 1 Willpower to use the power. That point adds no success.';
      if (mode === 'psychic') return { first, parts: [['Willpower', st.dots.mortal_wp_dots || 0]], why: `That is the level used (${lvl}) + 3.` };
      const a = (byId('mortal_cast_attr')?.value || '').trim();
      return {
        first,
        parts: [[a || 'Casting Attribute', st.dots[`mortal_attr_${a.slice(0, 3).toLowerCase()}`] || 0], [(ability.selectedOptions[0]?.textContent || 'Ability').replace(/ \d+$/, ''), st.dots[ability.value] || 0]],
        why: spell ? `That is the highest Aspect (${lvl}) + 4${memo.mod || memo.saved ? ', with your changes' : ''}.` : `That is the level used (${lvl}) + 4.`
      };
    };
    const go = button('Set up roll', () => { const r = roll(), n = spell ? count() : null; api.setDice(r.pool, r.difficulty, name, { ...about(), ...(n ? { long: true } : {}), after: (res) => [...(n ? [{ text: res.netSuccesses >= n.needed ? `${n.needed} needed: the spell works.` : (res.isBotch ? 'A botch. The Path\u2019s own page says what goes wrong.' : `${n.needed} needed: the spell fails. It can\u2019t become a weaker one.`) }] : []), afterCost('wp', 1)(res)].filter(Boolean) }); }, 'btn btn-accent btn-sm');
    const how = mind || hunters ? null : howBox('numina', { ...roll(), ...about(), wound: api.wound(), applyWound: true });
    const show = () => {
      how?.update({ ...roll(), ...about(), wound: api.wound(), applyWound: true });
      const w = [];
      if (mode === 'path') {
        if (!st.dots[`mortal_attr_${(byId('mortal_cast_attr')?.value || '').trim().slice(0, 3).toLowerCase()}`]) w.push('Fill in the Casting Attribute above.');
        if (cur.dots > (st.dots[ability.value] || 0)) w.push(`A Path can't be rated above its Ability (${cur.dots} against ${st.dots[ability.value] || 0}).`);
      } else if (cur.dots > psychicCap(st.dots.mortal_wp_dots)) {
        w.push(`With Willpower ${st.dots.mortal_wp_dots}, a Phenomenon stops at ${psychicCap(st.dots.mortal_wp_dots)}.`);
      }
      warn.textContent = w.join(' ');
      if (mind) { out.textContent = 'Mind Shields uses its own dice (M20 Sorcerer p.65).'; return; }
      if (hunters) { out.textContent = `This one is from ${hunters.page}, where each power names its own roll. Read it there, then tap those two traits on the sheet.`; warn.textContent = ''; return; }
      const n = spell ? count() : null;
      go.disabled = Boolean(n && !n.level);
      if (n && !n.level) { out.textContent = 'Set a level for at least one Aspect. The book says what each level does.'; return; }
      const r = roll();
      out.textContent = `Spend 1 Willpower, then roll ${r.pool}d10 at difficulty ${r.difficulty}.${n ? ` You need ${n.needed} ${n.needed === 1 ? 'success' : 'successes'}. It takes ${n.turns} ${n.turns === 1 ? 'turn' : 'turns'}.` : ''}`;
    };
    which.addEventListener('change', () => { box.dataset.which = which.value; delete box.dataset.level; drawNumina(api.capture()); });
    level.addEventListener('change', () => { box.dataset.level = level.value; show(); });
    ability?.addEventListener('change', () => { box.dataset.ability = ability.value; show(); });
    show();
    kids.push(grid, ...(spellGrid ? [spellGrid] : []), out, warn);
    if (!mind && !hunters) kids.push(go, how);
    if (!hunters) kids.push(note(mode === 'path'
      ? `Casting Attribute + Ability, difficulty level + 4 (M20 Sorcerer p.12). ${spell ? 'One success for the spell and one for every level of every Aspect. ' : ''}${facts.note ? `${facts.note} (p.${facts.page})` : 'Spells take one turn per level, rituals ten minutes per level.'}`
      : 'Willpower rating, difficulty level + 3 (M20 Sorcerer p.54). Some Phenomena name their own roll; check the page.'));
  } else {
    kids.push(note('Add a power and give it dots to set up its roll. The list gives names and pages only; what each one does is in the book.'));
  }
  box.replaceChildren(...kids);
  box.open = open;
  // Hellfire's bought extras, only for somebody with that Path
  byId('hellfireRow')?.classList.toggle('type-hidden', !(st.inputs.mortal_effects || '').trim() && !numinaRows().some(r => pathParts(r.input.value).path.toLowerCase() === 'hellfire' && r.dots));
}
const spellMemo = {}; // { Path: { Aspect: level } }: what was set last, for this visit

function drawFaith(st) {
  const box = byId('faithHelper');
  if (!box) return;
  const f = faithDots(st);
  if (!f) {
    box.replaceChildren(note(`At most ${FAITH_START_MAX} dot at creation (7 Freebies). The Storyteller grants the rest (Hunters Hunted II p.83).`));
    return;
  }
  const wp = el('input', { type: 'number', min: 2, max: 10, value: box.dataset.wp || 6 });
  wp.addEventListener('change', () => { box.dataset.wp = wp.value; });
  const about = (kind) => ({
    first: 'First spend 1 Willpower. That point adds no success.',
    parts: [['True Faith', f]],
    why: kind === 'repel' ? 'That is the creature\'s Willpower.' : 'Resisting always uses 7.'
  });
  const how = howBox('faith', { ...faithRoll('repel', f, wp.value), ...about('repel'), wound: api.wound(), applyWound: true });
  wp.addEventListener('change', () => how.update({ ...faithRoll('repel', f, wp.value), ...about('repel'), wound: api.wound(), applyWound: true }));
  const go = (kind, label) => () => {
    const r = faithRoll(kind, f, wp.value);
    api.setDice(r.pool, r.difficulty, label, { ...about(kind), after: afterCost('wp', 1) });
  };
  box.replaceChildren(
    el('p', { className: 'faith-labels', textContent: FAITH_LABELS.slice(1, f + 1).map((t, i) => `${i + 1} ${t}`).join(' · ') }),
    el('div', { className: 'cast-grid' }, field('Creature\'s Willpower', wp)),
    button('Repel (1 Willpower)', go('repel', 'True Faith: repel')),
    button('Resist a power (1 Willpower)', go('resist', 'True Faith: resist')),
    how,
    note('Each dot also adds 1 Willpower. Resisting takes successes off the power used on you. Details: Hunters Hunted II p.84–85.')
  );
}

/* ---------- damage, soak and healing ---------- */

const damageUi = {}; // per game line: what the player last typed

const isTroll = (st) => st.splat === 'changeling' && /\btroll\b/i.test(st.inputs?.changeling_char_kith || '');

/** Shows as many extra Bruised boxes as the character has. */
function drawExtraLevels(st) {
  const n = extraBruised(st);
  document.querySelectorAll(`#splat-${st.splat} .ht-extra`).forEach((tr, i) => { tr.hidden = i >= n; });
  api.healthDrawn();
}

/** Where the player says how many there are. Trolls get theirs from oaths, so they are asked in those words. */
function extraLevelsField(st) {
  const box = byId(`${st.splat}_hlth_extra`);
  const troll = isTroll(st);
  const s = pick(troll ? [[0, 'None'], [1, 'First oath: 1 more'], [2, 'Second oath: 2 more']] : [[0, 'None'], [1, '1 more'], [2, '2 more']], parseInt(box.value, 10) || 0);
  s.className = 'extra-levels';
  s.addEventListener('change', () => {
    box.value = s.value === '0' ? '' : s.value;
    box.dispatchEvent(new Event('input', { bubbles: true }));
    api.changed();
    refreshExtras();
  });
  const text = troll ? 'Titan\'s Power also adds Strength: put those dots on yourself (C20 p.113). Nine levels at most.'
    : (hasHugeSize(st) ? 'Huge Size already adds one by itself.' : '');
  return [el('div', { className: 'cast-grid' }, field(troll ? 'Oaths sworn (extra Bruised)' : 'Extra Bruised levels', s)), ...(text ? [el('p', { className: 'damage-note', textContent: text })] : [])];
}

/** Falling and fire: the same in V20 p.296-297, W20 p.258, M20 p.439 and C20 p.292-293. */
function hazards(sp, ui, refresh) {
  const far = el('input', { type: 'number', min: 0, max: 999, value: ui.fell || '' });
  far.setAttribute('aria-label', 'Metres fallen');
  far.addEventListener('input', () => { ui.fell = far.value; });
  const go = button('Roll the fall', () => {
    const f = fallDamage(far.value);
    if (!f.dice) { api.toast('Under 3 metres does no damage'); return; }
    api.setUpPool(f.dice, 6, `Fall: ${far.value} metres`, { noBotch: true, hint: `One die for every 3 metres, 10 at most. ${f.type === 'lethal' ? 'Lethal from 30 metres.' : 'Bashing.'}`,
      after: (r) => (r.netSuccesses > 0 ? { text: `${r.netSuccesses} ${f.type}. You can still soak.`, label: 'Put it in Damage taken', run: () => { Object.assign(ui, { amount: r.netSuccesses, type: f.type, special: false }); refresh(); } } : { text: 'You land without harm.' }) });
  });
  const box = el('details', { className: 'hazards', open: Boolean(ui.hazards) }, el('summary', { textContent: 'Falling or fire' }),
    el('div', { className: 'cast-grid' }, field('Metres fallen', far)), go,
    note('Fire: 1 aggravated level a turn from a torch, 2 from a bonfire, 3 from an inferno. It needs no roll, and it lasts until you get out.'));
  box.addEventListener('toggle', () => { ui.hazards = box.open; });
  return box;
}

/** Marking and rolling soak, for the helper on the sheet and the window in Play. */
function damageMoves(sp, ui, refresh) {
  const st = api.capture();
  const ids = healthIds(st, sp === 'changeling' && ui.special);
  const setTrack = (boxes) => api.applyHealth(Object.fromEntries(ids.map((id, i) => [id, boxes[i]])));
  const mark = (soaked) => {
    const n = damageAfterSoak(sp, ui.type, ui.amount, soaked);
    const r = markDamage(sp, ids.map(id => api.capture().health[id] || 'empty'), ui.type, n);
    setTrack(r.boxes);
    ui.soaked = 0;
    api.toast(`${n ? `${n} ${DAMAGE_TYPES[ui.type].toLowerCase()} marked` : 'Nothing gets through'}${r.status && n ? `. ${r.status}` : ''}`);
    refresh();
  };
  const soak = soakPool(st, ui.type, ui.special);
  const about = { parts: (soak.pool ? soak.parts : []).map(t => [t.replace(/ \d+$/, ''), Number(t.match(/\d+$/)[0])]), why: 'Each success removes one level of damage.' };
  const rollSoak = () => api.setUpPool(soak.pool, soak.difficulty, 'Soak', { ...about, noBotch: true, after: (res) => {
    const got = Math.max(0, res.netSuccesses);
    const left = damageAfterSoak(sp, ui.type, ui.amount, got);
    return left ? { text: `You soak ${got}.`, label: `Mark ${left} ${DAMAGE_TYPES[ui.type].toLowerCase()}`, run: () => { mark(got); api.closeDice(); } } : { text: 'You soak all of it.' };
  } });
  const track = ids.map(id => st.health[id] || 'empty');
  const heal = nextHealing(sp, track, { chimerical: sp === 'changeling' && ui.special, human: healsLikeHuman(st) });
  return { st, ids, track, soak, about, mark, rollSoak, heal, healOne: () => { setTrack(heal.boxes); refresh(); } };
}

export const canTakeDamage = () => Boolean(soakPool(api.capture(), 'bashing'));
const KINDS = { bashing: 'Fists, clubs, falls', lethal: 'Blades, bullets', aggravated: 'Fire and the worst wounds' };
let hitDialog = null;

/** "I got hit" and "Heal" in Play: how much, what kind, soak, mark. */
export function openDamage(healing = false) {
  const sp = api.splat(), ui = { amount: 1, soaked: 0, type: 'bashing', special: false };
  if (!hitDialog) {
    hitDialog = el('dialog', { className: 'modal-overlay no-print easy-dialog easy-hit' });
    hitDialog.addEventListener('click', (e) => { if (e.target === hitDialog) hitDialog.close(); });
    document.body.append(hitDialog);
  }
  const close = () => hitDialog.close();
  const draw = (focus) => {
    const m = damageMoves(sp, ui, () => { refreshExtras(); if (healing) draw('heal'); });
    hitDialog.setAttribute('aria-label', healing ? 'Heal' : 'I got hit');
    const special = SOAK_SPECIAL[sp];
    const tick = special && el('input', { type: 'checkbox', checked: ui.special, onchange: () => { ui.special = tick.checked; if (sp === 'werewolf' && tick.checked) ui.type = 'aggravated'; draw('special'); } });
    if (tick) tick.dataset.at = 'special';
    const kids = [el('h3', { textContent: healing ? 'Heal' : 'I got hit' })];
    if (healing) {
      if (sp === 'changeling') kids.push(el('label', { className: 'damage-special' }, tick, ' Chimerical health'));
      kids.push(el('p', { textContent: m.heal ? `Next to heal: ${m.heal.level} (${m.heal.type}). Takes ${m.heal.time} (${m.heal.page}).` : 'Nothing left to heal.' }));
      const b = button('Heal this level', m.healOne, 'btn btn-accent');
      b.dataset.at = 'heal';
      // vampires pay Blood for it: offered, never taken
      const ghoul = sp === 'mortal' && hasVitae(m.st) && m.heal?.type !== 'aggravated'; // V20 p.501
      const blood = ghoul && m.heal ? 1 : m.heal && sp === 'vampire' ? Number(/(\d+) blood/i.exec(m.heal.time)?.[1]) || 0 : 0;
      const pay = blood ? button(`Spend ${blood} Blood and heal`, () => { if (api.spend('blood', blood)) m.healOne(); }, 'btn btn-accent') : null;
      if (pay) { pay.dataset.at = 'heal'; delete b.dataset.at; b.className = 'btn'; b.textContent = 'Heal without spending'; }
      kids.push(el('div', { className: 'card-foot' }, ...(pay ? [pay] : []), ...(m.heal ? [b] : []), button('Close', close, 'btn')));
    } else {
      const amount = el('b', { textContent: ui.amount });
      amount.setAttribute('aria-live', 'polite');
      const step = (by, sign, label) => { const b = button(sign, () => { ui.amount = Math.min(30, Math.max(1, ui.amount + by)); draw(label); }, 'mini-step'); b.setAttribute('aria-label', label); b.dataset.at = label; return b; };
      kids.push(el('div', { className: 'hit-amount' }, el('span', { textContent: 'Levels of damage' }), step(-1, '\u2212', 'One less'), amount, step(1, '+', 'One more')));
      kids.push(el('div', { className: 'hit-kinds', role: 'group' }, ...Object.entries(DAMAGE_TYPES).map(([k, label]) => {
        const b = button('', () => { ui.type = k; draw(k); }, 'btn');
        b.append(el('strong', { textContent: label }), el('small', { textContent: KINDS[k] }));
        b.dataset.at = k;
        b.setAttribute('aria-pressed', String(ui.type === k));
        return b;
      })));
      if (special) kids.push(el('label', { className: 'damage-special' }, tick, ` ${special}`));
      kids.push(el('p', { className: 'helper-note hit-note', textContent: [m.soak.note, m.soak.pool ? '' : 'You cannot soak this.'].filter(Boolean).join(' ') })); // always there, so nothing moves
      const all = button(`Mark all ${ui.amount}`, () => { close(); m.mark(0); }, m.soak.pool ? 'btn' : 'btn btn-accent');
      kids.push(el('div', { className: 'card-foot' }, ...(m.soak.pool ? [button(`Soak with ${m.soak.pool} ${m.soak.pool === 1 ? 'die' : 'dice'}`, () => { close(); m.rollSoak(); }, 'btn btn-accent')] : []), all, button('Cancel', close, 'btn')));
    }
    hitDialog.replaceChildren(el('div', { className: 'modal-content card-box easy-box' }, ...kids));
    (hitDialog.querySelector(`[data-at="${focus}"]`) || hitDialog.querySelector('.btn-accent, .btn'))?.focus({ preventScroll: true });
  };
  draw();
  if (!hitDialog.open) hitDialog.showModal();
}

/** Chooses this Art in the cantrip helper. */
export function pickArt(id) { cantrip.art = id; drawCantrip(api.capture()); }

function drawDamage(st) {
  const sp = st.splat;
  const card = document.querySelector(`#splat-${sp} .health-card`);
  if (!card || !soakPool(st, 'bashing')) return;
  let box = card.querySelector('.damage-helper');
  if (!box) { box = el('details', { className: 'damage-helper no-print' }); card.append(box); }
  const ui = (damageUi[sp] ||= { amount: 1, soaked: 0, type: 'bashing', special: false });
  const refresh = () => drawDamage(api.capture());

  const amount = el('input', { type: 'number', min: 0, max: 30, value: ui.amount });
  const soaked = el('input', { type: 'number', min: 0, max: 30, value: ui.soaked });
  const type = pick(Object.entries(DAMAGE_TYPES), ui.type);
  const { soak, about, mark, rollSoak, heal, healOne } = damageMoves(sp, ui, refresh);

  amount.addEventListener('input', () => { ui.amount = amount.value; });
  soaked.addEventListener('input', () => { ui.soaked = soaked.value; });
  type.addEventListener('change', () => { ui.type = type.value; refresh(); });

  const kids = [el('summary', { textContent: 'Damage and healing' }),
    el('div', { className: 'cast-grid' }, field('Damage taken', amount), field('Kind', type), field('Soaked (if rolled elsewhere)', soaked))];
  if (SOAK_SPECIAL[sp]) {
    const tick = el('input', { type: 'checkbox', checked: ui.special });
    tick.addEventListener('change', () => { ui.special = tick.checked; if (sp === 'werewolf' && tick.checked) ui.type = 'aggravated'; refresh(); });
    kids.push(el('label', { className: 'damage-special' }, tick, ` ${SOAK_SPECIAL[sp]}`));
  }
  kids.push(el('p', { className: 'cast-result', textContent: soak.pool ? `Soak: ${soak.parts.join(' + ')} = ${soak.pool} ${soak.pool === 1 ? 'die' : 'dice'}, difficulty ${soak.difficulty}.` : 'No soak roll against this.' }));
  if (soak.note) kids.push(el('p', { className: 'damage-note', textContent: soak.note }));
  if (soak.pool) {
    kids.push(button('Set up soak', rollSoak, 'btn btn-sm btn-accent'), howBox(`soak-${sp}`, { ...soak, ...about, noWounds: true }));
  }
  kids.push(button(soak.pool ? 'Mark without rolling' : 'Mark damage', () => mark(soak.pool ? ui.soaked : 0)));
  if (heal) {
    kids.push(el('p', { className: 'damage-note', textContent: `Next to heal: ${heal.level} (${heal.type}). Takes ${heal.time} (${heal.page}).` }),
      button('Heal this level', healOne));
  }
  kids.push(...extraLevelsField(st), hazards(sp, ui, refresh));
  kids.push(note(`Damage first, then soak, then mark what is left. Rules: ${soak.pages}.`));
  const focus = box.contains(document.activeElement) ? [...box.querySelectorAll('input, select, button')].indexOf(document.activeElement) : -1;
  box.replaceChildren(...kids);
  if (focus >= 0) box.querySelectorAll('input, select, button')[focus]?.focus();
}

/* ---------- screen-reader names ---------- */

function nameFields(root = document) {
  root.querySelectorAll('.splat-container input[type=text], .splat-container textarea, .splat-container select').forEach(f => {
    if (f.getAttribute('aria-label') && f.getAttribute('aria-label') !== 'Specialty') return;
    if (f.labels && f.labels.length) return;
    const clean = (n) => (n ? n.textContent.replace(/[?:]|\+ Add.*$/g, '').trim() : '');
    let name = '';
    const textRow = f.closest('.text-row');
    const traitRow = f.closest('.trait-row');
    const tr = f.closest('tr');
    if (f.classList.contains('trait-spec-input') && traitRow) name = `${clean(traitRow.querySelector('.trait-label'))} specialty`;
    else if (textRow) name = clean(textRow.querySelector('.text-label'));
    else if (tr && f.closest('table')) {
      const head = f.closest('table').querySelectorAll('th')[f.closest('td').cellIndex];
      name = `${clean(head) || 'Entry'}, row ${tr.sectionRowIndex + 1}`;
    } else {
      // nearest heading above the field
      for (let n = f; n && !name && !n.classList.contains('splat-container'); n = n.parentElement) {
        const h = n.querySelector(':scope > .pool-title, :scope > .section-title-sm, :scope > .sub-col-title, :scope > .section-header-flex > :first-child')
          || (n.previousElementSibling?.matches('.pool-title, .section-title-sm, .sub-col-title, .section-title') ? n.previousElementSibling : null);
        name = clean(h);
      }
      const row = f.closest('.trait-flex-row, .mf-row');
      if (row) name = `${name || 'Entry'}, row ${Array.from(row.parentElement.children).indexOf(row) + 1}`;
    }
    f.setAttribute('aria-label', name || f.placeholder || 'Sheet field');
  });
}

export function refreshExtras() {
  if (!api) return;
  keepPoolsInStep();
  drawPoolHelper(api.splat());
  const st = api.capture();
  if (st.splat === 'mortal') { drawHumanType(st); drawNumina(st); drawFaith(st); if (typeOf(st) === 'Kinain') drawCantrip(st); }
  if (st.splat === 'changeling') drawCantrip(st);
  if (st.splat !== 'wraith') drawExtraLevels(st);
  drawDamage(st);
}

export function initExtras(options) {
  api = options;
  document.querySelectorAll('[data-xplog]').forEach(b => b.addEventListener('click', () => openXpLog(b.dataset.xplog)));
  bindCasting();
  const ways = el('datalist', { id: 'practiceList' }, ...Object.keys(PRACTICE_ABILITIES).map(value => el('option', { value })));
  document.body.append(ways);
  nameFields();
  const sheet = byId('sheetForm');
  let t = 0;
  const later = () => { clearTimeout(t); t = setTimeout(refreshExtras, 250); };
  // Typing inside a helper must not redraw it under the player's cursor.
  const inHelper = (e) => e.target.closest('.damage-helper, .numina-helper, #faithHelper, #cantripCasting, #kinainCasting');
  sheet.addEventListener('input', (e) => { if (!inHelper(e)) later(); });
  sheet.addEventListener('click', (e) => { if (e.target.closest('.dot, .dots-container, .health-box, .clearHealthBtn, .removeDynRowBtn, .shift-form-btn')) later(); });
  new MutationObserver((muts) => {
    if (muts.some(m => [...m.addedNodes].some(n => n.nodeType === 1 && n.querySelector?.('input, textarea')))) nameFields();
  }).observe(sheet, { childList: true, subtree: true });
  refreshExtras();
}
