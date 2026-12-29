/**
 * tidy.js: the sheet in Edit. One section at a time, empty blocks behind an "Add" line, and
 * long names on a line of their own. Screen only: printing, saving and links see everything.
 */
const TAB_KEY = 'wod_sheet_tab_v1'; // 'all' is remembered for good, the others for this visit
const TITLES = { 'combat & merits': 'mechanics', 'backgrounds & gear': 'gear', 'description & history': 'bio' };
/** Blocks nobody has to fill in: [field, name on the Add line]. */
const SPARE = [['p2_custom', 'Other traits'], ['armor_class', 'Armor'], ['exp_bgs', 'Background notes'], ['locations', 'Places'], ['desc', 'Description'], ['visuals', 'Notes'], ['portrait_url', 'Portrait']];
/** Lines at the top of the sheet that can stay empty. */
const HEAD = ['player', 'chronicle', 'sire', 'affiliation', 'occupation', 'drive', 'packname', 'packtotem', 'sect', 'house', 'motley', 'shadow', 'regret'];
const NOTHING = /^(|none|n\/a|0|-|\u2014)$/i;

const byId = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
let api = null;
let tab = 'traits';
const opened = new Set(); // `${character}|${field}`: empty blocks the player asked for on this visit

export const currentTab = () => tab;

function tagParts(root) {
  let part = 'traits';
  for (const k of root.children) {
    if (k.matches('.wod-header')) part = TITLES[k.textContent.trim().toLowerCase()] || 'traits';
    k.dataset.part = part;
  }
  for (const p of ['head', 'mechanics', 'gear', 'bio']) {
    const last = p === 'head' ? root.querySelector(':scope > .row') : [...root.children].filter(k => k.dataset.part === p && !k.matches('.pdf-share-container')).pop();
    if (!last) continue;
    const row = el('div', { className: 'add-parts no-print' });
    row.dataset.part = p === 'head' ? 'traits' : p;
    row.dataset.list = p;
    row.dataset.play = 'hide';
    row.dataset.step = 'none';
    last.after(row);
  }
}

export function showTab(next, { top = true } = {}) {
  tab = ['traits', 'mechanics', 'gear', 'bio', 'all'].includes(next) ? next : 'traits';
  try { localStorage.setItem(TAB_KEY, tab === 'all' ? 'all' : ''); } catch (e) { /* this visit only */ }
  document.body.dataset.tab = tab;
  document.querySelectorAll('.quick-nav-btn').forEach(b => { b.classList.toggle('active', b.dataset.jump === tab); b.setAttribute('aria-pressed', String(b.dataset.jump === tab)); });
  refreshTidy();
  api.relayout();
  if (top) scrollTo({ top: 0 });
}
/** Opens the tab, and the folded block, that holds `at`. */
export function revealInTabs(at) {
  const root = at?.closest?.('.splat-container');
  if (!root || !api) return;
  const spare = at.closest('.empty-away');
  if (spare) { const f = spare.dataset.spare || spare.querySelector('[data-spare]')?.dataset.spare; if (f) { opened.add(`${api.slot()}|${f}`); refreshTidy(); } }
  const part = [...root.children].find(k => k.contains(at))?.dataset.part;
  if (part && tab !== 'all' && part !== tab) showTab(part, { top: false });
}

const blockOf = (field) => field.closest('.armor-block, .sheet-card-block') || field.closest('.col');
const isEmpty = (block) => !block.querySelector('.portrait-consent') && [...block.querySelectorAll('input:not([hidden]), textarea')].every(i => NOTHING.test(i.value.trim()));

function drawSpare(root, sp) {
  const waiting = {};
  for (const [key, label] of SPARE) {
    const field = byId(`${sp}_${key}`), block = field && blockOf(field);
    if (!block) continue;
    block.dataset.spare = key;
    const away = isEmpty(block) && !opened.has(`${api.slot()}|${key}`) && !block.contains(document.activeElement);
    block.classList.toggle('empty-away', away);
    if (away) (waiting[[...root.children].find(k => k.contains(block))?.dataset.part] ||= []).push([key, label, block]);
  }
  for (const key of HEAD) {
    const field = byId(`${sp}_char_${key}`), block = field?.closest('.text-row');
    if (!block) continue;
    block.dataset.spare = `char_${key}`;
    const away = !field.value.trim() && !opened.has(`${api.slot()}|char_${key}`) && field !== document.activeElement;
    block.classList.toggle('empty-away', away);
    if (away) (waiting.head ||= []).push([`char_${key}`, block.querySelector('.text-label').firstChild.textContent.replace(/:\s*$/, ''), block]);
  }
  root.querySelectorAll(':scope > .row:has(> [data-spare])').forEach(r => r.classList.toggle('empty-away', [...r.children].every(c => c.classList.contains('empty-away'))));
  root.querySelectorAll(':scope > .add-parts').forEach(row => {
    const list = waiting[row.dataset.list] || [], said = list.map(([k]) => k).join();
    row.classList.toggle('empty-away', !list.length);
    if (row.dataset.said === said) return;
    row.dataset.said = said;
    row.replaceChildren(el('span', { textContent: 'Add:' }), ...list.map(([key, label, block]) => el('button', { type: 'button', className: 'btn btn-sm', textContent: label, onclick: () => {
      opened.add(`${api.slot()}|${key}`);
      refreshTidy();
      api.relayout();
      const f = block.querySelector('textarea, input:not([hidden])');
      f?.focus({ preventScroll: true });
      if (key.startsWith('char_')) f?.focus({ preventScroll: true }); else block.scrollIntoView({ block: 'center' });
    } })));
  });
}

/** A name too long for its line gets the whole width, with the dots under it. */
function drawLongNames(root) {
  const rows = [...root.querySelectorAll('.trait-flex-row')].filter(r => r.offsetParent && !r.contains(document.activeElement));
  rows.forEach(r => r.classList.remove('long-name'));
  const long = rows.filter(r => { const i = r.querySelector('.trait-name-input'); return i && i.value && i.scrollWidth > i.clientWidth + 1; });
  long.forEach(r => r.classList.add('long-name'));
}

/** Merits, Flaws and attacks: no table around nothing. */
function drawTables(root) {
  root.querySelectorAll('.combat-table tbody tr').forEach(r => {
    const heads = r.closest('table').querySelectorAll('th');
    [...r.children].forEach((c, k) => { if (k && !c.classList.contains('td-action')) c.dataset.label = heads[k]?.textContent.trim() || ''; });
  });
  root.querySelectorAll('[id$="_merit_tbody"], [id$="_flaw_tbody"], [id$="_combat_tbody"]').forEach(b => b.closest('table').classList.toggle('empty-table', ![...b.children].some(r => !r.classList.contains('row-spare') && !r.classList.contains('row-blank')) && ![...b.children].some(r => !r.classList.contains('row-spare'))));
}

export function refreshTidy() {
  if (!api) return;
  const sp = api.splat(), root = byId(`splat-${sp}`);
  if (!root) return;
  drawSpare(root, sp);
  drawTables(root);
  drawLongNames(root);
  root.querySelector('.werewolf-shift-bar')?.classList.toggle('is-base', api.form() === 'homid');
}

export function initTidy(options) {
  api = options;
  document.querySelectorAll('.splat-container').forEach(tagParts);
  let kept = '';
  try { kept = localStorage.getItem(TAB_KEY) || ''; } catch (e) { /* the first section */ }
  document.querySelectorAll('.quick-nav-btn').forEach(b => b.addEventListener('click', () => showTab(b.dataset.jump)));
  document.addEventListener('wod:splatchange', refreshTidy);
  addEventListener('resize', refreshTidy);
  showTab(kept || 'traits', { top: false });
}
