/**
 * storyteller.js: the Storyteller screen. Everyone in the scene on one page, with initiative and
 * health. Changes here never touch a player's own sheet. Names are only ever set as text.
 */
import { KINDS, quickCharacter, fromSheet, cleanFight, byInitiative, woundOf, hurt, heal, advance } from './fight.js';
import { resolveInitiative, resolveRoll } from './dice.js';
import { hydrateContainers } from './hydrate.js';
import { stateFromLink } from './share-link.js';

const KEY = 'wod_storyteller_v1';
const ROSTER_KEY = 'wod_1to1_sheet_v3';
const byId = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const read = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
const MARK = { empty: '', bashing: '/', lethal: 'X', aggravated: '*' };

try { if (localStorage.getItem('wod_sheet_theme_v1') === 'parchment') document.body.dataset.theme = 'parchment'; } catch (e) { /* dark */ }

let fight = cleanFight(read(KEY));
const said = new Map(); // last roll of each entry, for this visit

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(fight)); } catch (e) { byId('stRound').textContent = 'Not saved: browser storage is full or blocked.'; }
}
function change(i, p) {
  if (said.has(fight.list[i])) said.set(p, said.get(fight.list[i]));
  fight.list[i] = p;
  save();
  draw();
}
const button = (text, onclick, title = '') => {
  const b = el('button', { type: 'button', className: 'btn', textContent: text, onclick, title });
  if (title) b.setAttribute('aria-label', title);
  return b;
};

function roll(i, label, pool, applyWound) {
  const p = fight.list[i];
  const r = resolveRoll({ pool, difficulty: 6, wound: woundOf(p), applyWound, noBotch: !applyWound });
  said.set(p, `${label}: ${r.effectivePool} dice, difficulty 6 [${r.dice.map(d => d.val).join(', ')}] ${r.outcomeLabel}`);
  draw();
}

function draw() {
  const list = byId('stList');
  const at = document.activeElement?.dataset?.key;
  list.replaceChildren(...fight.list.map((p, i) => {
    const wound = woundOf(p);
    const init = el('input', { type: 'number', className: 'st-init', value: p.init ?? '' });
    init.setAttribute('aria-label', `Initiative of ${p.name}`);
    init.dataset.key = `init-${i}`;
    init.addEventListener('change', () => {
      const v = Number.parseInt(init.value, 10);
      const current = fight.list[fight.turn];
      p.init = Number.isFinite(v) ? v : null;
      fight.list.sort(byInitiative);
      fight.turn = current ? fight.list.indexOf(current) : -1;
      save();
      draw();
    });
    const marked = p.health.filter(h => h !== 'empty').length;
    const health = el('div', { className: 'st-health' }, ...p.health.map(h => el('span', { className: 'st-box', textContent: MARK[h], ariaHidden: 'true' })),
      el('span', { className: 'st-pen', textContent: marked && !wound.penalty ? 'Bruised (0)' : wound.label }));
    const acts = el('div', { className: 'st-acts' },
      ...(p.attack ? [button(`Attack ${p.attack}`, () => roll(i, 'Attack', p.attack, true), `Roll ${p.attack} dice to attack for ${p.name}`)] : []),
      ...(p.soak ? [button(`Soak ${p.soak}`, () => roll(i, 'Soak', p.soak, false), `Roll ${p.soak} dice to soak for ${p.name}`)] : []),
      button('Bashing', () => change(i, hurt(p, 'bashing')), `1 bashing to ${p.name}`),
      button('Lethal', () => change(i, hurt(p, 'lethal')), `1 lethal to ${p.name}`),
      button('Aggravated', () => change(i, hurt(p, 'aggravated')), `1 aggravated to ${p.name}`),
      button('Heal', () => change(i, heal(p)), `Heal 1 level of ${p.name}`),
      button('×', () => {
        const current = fight.list[fight.turn];
        fight.list.splice(i, 1);
        fight.turn = current && current !== p ? fight.list.indexOf(current) : -1;
        save();
        draw();
      }, `Remove ${p.name}`));
    const li = el('li', { className: `st-who${i === fight.turn ? ' is-turn' : ''}${wound.incapacitated ? ' is-out' : ''}` },
      init, el('div', { className: 'st-name' }, el('strong', { textContent: p.name }), el('span', { textContent: p.status || p.note })), health, acts,
      el('p', { className: 'st-said', textContent: said.get(p) || '' }));
    if (i === fight.turn) li.setAttribute('aria-current', 'true');
    return li;
  }));
  if (at) list.querySelector(`[data-key="${at}"]`)?.focus();
  const some = fight.list.length > 0;
  byId('stEmpty').hidden = some;
  ['stRollBtn', 'stNextBtn', 'stClearBtn'].forEach(id => { byId(id).disabled = !some; });
  byId('stRound').textContent = fight.round && fight.turn >= 0 ? `Turn ${fight.round}: ${fight.list[fight.turn].name}` : '';
}

/* ---------- adding people ---------- */

function add(p) {
  if (fight.list.length >= 60) { note('That is the most this screen can hold.'); return; }
  fight.list.push(p);
  save();
  draw();
}
const note = (t) => { byId('stLinkNote').textContent = t; };

KINDS.forEach(k => byId('stKinds').append(el('button', {
  type: 'button', className: 'start-option',
  onclick: () => {
    const base = byId('stNpcName').value.trim() || k.label;
    const n = Math.min(10, Math.max(1, Number.parseInt(byId('stNpcCount').value, 10) || 1));
    for (let i = 1; i <= n; i++) add(quickCharacter(k, n > 1 ? `${base} ${i}` : base));
    note(`Added ${n > 1 ? `${n} × ` : ''}${base}.`);
  }
}, el('strong', { textContent: k.label }), el('span', { textContent: k.blurb }))));

function drawRoster() {
  const slots = (read(ROSTER_KEY)?.roster || []).filter(s => s?.state?.splat && s.state.inputs?.[`${s.state.splat}_char_name`]?.trim());
  byId('stRoster').replaceChildren(...(slots.length
    ? slots.map(s => el('button', { type: 'button', className: 'btn', textContent: fromSheet(s.state).name, onclick: () => { const p = fromSheet(s.state); add(p); note(`Added ${p.name}.`); } }))
    : [el('p', { className: 'helper-note', textContent: 'No named characters are saved on this device.' })]));
}

/* Share links store values by position, so reading one needs the sheet's own markup. */
let sheetDoc = null;
async function sheetMarkup() {
  if (!sheetDoc) {
    const res = await fetch('./index.html');
    if (!res.ok) throw new Error('sheet not available');
    sheetDoc = new DOMParser().parseFromString(await res.text(), 'text/html');
    hydrateContainers(sheetDoc);
  }
  return sheetDoc.cloneNode(true);
}

const dots = '<span class="dot"></span>'.repeat(10);
const BLANK_ROW = {
  mf: () => '<tr><td><input type="text"></td><td><input type="text"></td><td><input type="text"></td></tr>',
  combat: (sp) => `<tr>${'<td><input type="text"></td>'.repeat(sp === 'wraith' ? 8 : 7)}<td><input type="text" class="combat-roll" data-late="4"></td></tr>`,
  adv: () => `<div class="trait-flex-row"><input type="text"><div class="dots-container">${dots}</div></div>`,
  abi: () => `<div class="trait-flex-row"><input type="text"><input type="text"><div class="dots-container">${dots}</div></div>`
};
/** Gives the parsed sheet as many rows as the link says, with the ids the sheet itself uses. */
const setRows = (doc) => (sp, counts) => {
  const parts = [['merit', 'mf', ['name', 'type', 'cost']], ['flaw', 'mf', ['name', 'type', 'cost']], ['combat', 'combat', null],
    ['adv_0', 'adv', ['name']], ['adv_1', 'adv', ['name']], ['adv_2', 'adv', ['name']],
    ['custom_abi_0', 'abi', ['name', 'spec']], ['custom_abi_1', 'abi', ['name', 'spec']], ['custom_abi_2', 'abi', ['name', 'spec']]];
  parts.forEach(([key, kind, names], n) => {
    const body = doc.getElementById(`${sp}_${key}_tbody`);
    if (!body) return;
    body.innerHTML = BLANK_ROW[kind](sp).repeat(counts[n]);
    [...body.children].forEach((row, i) => {
      row.querySelectorAll('input').forEach((inp, c) => { inp.id = `${sp}_${key}_${i}_${inp.matches('.combat-roll') ? 'roll' : (names ? names[c] : c)}`; });
      row.querySelectorAll('.dots-container').forEach(d => { d.dataset.id = `${sp}_${key}_${i}_dots`; });
    });
  });
};

async function addFromLink() {
  const text = byId('stLink').value.trim();
  const at = text.indexOf('#v');
  if (at < 0) { note('That does not look like a share link. In the sheet, press Share and copy it from there.'); return; }
  note('Reading…');
  try {
    const doc = await sheetMarkup();
    const state = await stateFromLink(text.slice(at), doc, setRows(doc));
    if (!state) throw new Error('unknown format');
    const p = fromSheet(state);
    add(p);
    byId('stLink').value = '';
    note(`Added ${p.name}.`);
  } catch (e) {
    console.warn(e);
    note('That link could not be read. Ask for a fresh one.');
  }
}

/* ---------- buttons ---------- */

const dialog = byId('stAddDialog');
byId('stAddBtn').addEventListener('click', () => { drawRoster(); note(''); dialog.showModal(); });
byId('stAddDone').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
byId('stLinkBtn').addEventListener('click', addFromLink);
byId('stLink').addEventListener('keydown', (e) => { if (e.key === 'Enter') addFromLink(); });

byId('stRollBtn').addEventListener('click', () => {
  fight.list.forEach(p => {
    const r = resolveInitiative({ dex: p.dex, wits: p.wits, wound: woundOf(p), applyWound: true });
    p.init = r.incapacitated ? null : r.total;
    said.set(p, r.incapacitated ? '' : `Initiative: ${r.die} + ${p.dex} + ${p.wits}${r.woundMod ? ` ${r.woundMod}` : ''} = ${r.total}`);
  });
  fight.list.sort(byInitiative);
  fight.turn = -1;
  fight = advance(fight);
  save();
  draw();
});
byId('stNextBtn').addEventListener('click', () => { fight = advance(fight); save(); draw(); });

let sure = 0;
byId('stClearBtn').addEventListener('click', (e) => {
  if (Date.now() - sure > 4000) {
    sure = Date.now();
    e.target.textContent = 'Press again to clear';
    setTimeout(() => { e.target.textContent = 'Clear all'; }, 4000);
    return;
  }
  sure = 0;
  fight = { round: 0, turn: -1, list: [] };
  said.clear();
  save();
  draw();
});

draw();
