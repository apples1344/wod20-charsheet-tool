// Play Mode (the same sheet with everything but the table essentials hidden), blank rows
// folded away, and the full text of fields that are too narrow. Screen only: printing, saving
// and share links always see the whole sheet.

const OPEN_KEY = 'wod_sheet_open_play_v1'; // '0': always open the full sheet
const VIEW_KEY = 'wod_sheet_view_v1'; // how each character was last left: { id: 'play' | 'edit' }
const TRAITS_KEY = 'wod_sheet_play_sheet_v2'; // whether the sheet is shown under the rolls, once the player has chosen
const get = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const set = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* this visit only */ } };
const byId = (id) => document.getElementById(id);

let api = null;
export const playModeOn = () => document.body.classList.contains('mode-play');

/* ---------- what each block is for ---------- */

/** Marks every block 'show', 'traits' (behind Show traits) or 'hide' while playing. */
function tagSheet(root) {
  const mark = (el, v) => { if (el) el.dataset.play = v; };
  let area = '';
  for (const el of root.children) {
    if (el.matches('.wod-header')) { area = el.textContent.trim(); mark(el, 'hide'); continue; }
    if (el.matches('.section-title')) { mark(el, 'traits'); continue; }
    if (el.matches('.werewolf-shift-bar, .wraith-shadow-block, #mageCasting, #cantripCasting')) { mark(el, 'show'); continue; }
    if (el.matches('.numina-helper, .armor-block')) { mark(el, 'traits'); continue; }
    if (el.querySelector('.combat-table')) { mark(el, 'traits'); continue; }
    if (el.querySelector('.pool-box')) {
      mark(el, 'show');
      el.classList.add('play-pools');
      el.querySelectorAll('.pool-box').forEach(b => mark(b, b.querySelector('[id$="_xp"], .xp-log-btn, .pool-helper') ? 'hide' : (b.matches('.health-card') ? 'traits' : 'show')));
      continue;
    }
    if (el.matches('.row') && el.querySelector('.dots-container')) {
      mark(el, 'traits');
      el.querySelectorAll(':scope > .col').forEach(c => { if (c.querySelector('[data-id*="_adv_"]') && /^Backgrounds/.test(c.textContent.trim())) mark(c, 'hide'); });
      continue;
    }
    mark(el, 'hide');
  }
}

export function setPlayMode(on, remember = true) {
  document.body.classList.toggle('mode-play', on);
  const btn = byId('playModeBtn');
  btn.setAttribute('aria-pressed', String(on));
  btn.querySelector('span').firstChild.textContent = on ? 'Edit' : 'Play';
  btn.querySelector('.nav-more').textContent = on ? ' sheet' : ' at the table';
  btn.title = on ? 'Back to the full sheet' : 'Show only what you need at the table. Dots are locked.';
  byId('playBar').hidden = !on;
  if (remember) keepView(on ? 'play' : 'edit');
  refreshPlay();
  api.relayout();
}

const views = () => { try { const v = JSON.parse(get(VIEW_KEY)); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch (e) { return {}; } };
export function keepView(view) {
  const { [api.slot()]: old, ...rest } = views();
  set(VIEW_KEY, JSON.stringify(Object.fromEntries([...Object.entries(rest).slice(-80), [api.slot(), view]])));
}

/** Opens a character the way it was left. A finished one nobody has edited yet opens ready to play. */
export function openView() {
  if (!api) return;
  const left = views()[api.slot()];
  const play = api.hasData() && (left ? left === 'play' : get(OPEN_KEY) !== '0' && api.finished());
  if (play !== playModeOn()) setPlayMode(play, false);
}

function setPlayTraits(on, remember = true) {
  document.body.classList.toggle('play-traits', on);
  const b = byId('playTraitsBtn');
  b.setAttribute('aria-expanded', String(on));
  b.textContent = on ? 'Hide sheet' : 'Show sheet';
  if (remember) set(TRAITS_KEY, on ? '1' : '0');
}

/** Makes a block visible before something jumps to it. */
export function revealInPlay(el) {
  if (!playModeOn() || !el || el.offsetParent) return;
  if (el.closest('[data-play="traits"]') && !el.closest('[data-play="hide"]')) setPlayTraits(true, false);
  if (!el.offsetParent) setPlayMode(false, false);
}

/* ---------- blank rows ---------- */

const ROWS = '[id*="_adv_"][id$="_tbody"], [id*="_custom_abi_"][id$="_tbody"], [id$="_merit_tbody"], [id$="_flaw_tbody"], [id$="_combat_tbody"]';
const isBlank = (row) => ![...row.querySelectorAll('input[type="text"]')].some(i => i.value.trim())
  && ![...row.querySelectorAll('.dots-container')].some(d => Number(d.dataset.val) > 0);

/** Shows filled rows and one blank one to type in; the rest wait behind the + Add button. */
export function tidyRows(root) {
  if (!root) return;
  root.querySelectorAll(ROWS).forEach(body => {
    let room = body.id.includes('_custom_abi_') ? Infinity : 1 + (Number(body.dataset.extra) || 0);
    for (const row of body.children) {
      const blank = isBlank(row);
      row.classList.toggle('row-blank', blank);
      const spare = blank && !row.contains(document.activeElement) && room <= 0;
      if (blank) room -= 1;
      row.classList.toggle('row-spare', spare);
    }
  });
  // Blood Pool boxes above what this Generation can hold
  const bloodMax = api.bloodMax();
  root.querySelectorAll('.boxes-container[data-id^="vampire_blood_sq"]').forEach((c, n) => {
    c.querySelectorAll('.square-box').forEach(b => b.classList.toggle('row-spare', n * 10 + Number(b.dataset.idx) > bloodMax));
    c.classList.toggle('row-spare', n * 10 >= bloodMax);
  });
}

/** + Add opens the next blank row that is already there before making a new one. */
function addRowFirst(e) {
  const btn = e.target.closest('.addTraitRowBtn, .addDynRowBtn, .addCombatRowBtn');
  if (!btn) return;
  const { splat, kind } = btn.dataset;
  const body = byId(`${splat}_${kind || 'combat'}_tbody`);
  const spare = body && body.querySelector(':scope > .row-spare');
  if (!spare) { if (body) body.dataset.extra = String((Number(body.dataset.extra) || 0) + 1); return; }
  e.stopImmediatePropagation();
  body.dataset.extra = String((Number(body.dataset.extra) || 0) + 1);
  spare.classList.remove('row-spare');
  spare.querySelector('input')?.focus();
}

/* ---------- full text of narrow fields ---------- */

function initFullText() {
  const tip = document.createElement('div');
  tip.className = 'trait-tip full-text-tip no-print';
  tip.setAttribute('role', 'tooltip');
  tip.hidden = true;
  document.body.append(tip);
  let cur = null;
  const hide = () => { tip.hidden = true; cur = null; };
  const show = (f) => {
    if (!f?.matches?.('.sheet-wrapper input[type="text"]') || f.scrollWidth <= f.clientWidth + 1 || !f.value.trim()) { hide(); return; }
    cur = f;
    tip.textContent = f.value;
    tip.hidden = false;
    const r = f.getBoundingClientRect();
    const top = r.bottom + 6 + tip.offsetHeight > innerHeight - 8 ? r.top - tip.offsetHeight - 6 : r.bottom + 6;
    tip.style.left = `${Math.round(Math.max(8, Math.min(r.left, innerWidth - tip.offsetWidth - 8)))}px`;
    tip.style.top = `${Math.round(top)}px`;
  };
  const sheet = byId('sheetForm');
  sheet.addEventListener('focusin', (e) => show(e.target));
  sheet.addEventListener('focusout', hide);
  sheet.addEventListener('input', (e) => { if (e.target === document.activeElement) show(e.target); });
  sheet.addEventListener('pointerover', (e) => { if (e.pointerType === 'mouse' && document.activeElement?.tagName !== 'INPUT') show(e.target); });
  sheet.addEventListener('pointerout', (e) => { if (e.target === cur && cur !== document.activeElement) hide(); });
  addEventListener('scroll', () => { if (cur && cur === document.activeElement) show(cur); else hide(); }, { passive: true });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') hide(); });
}

/* ---------- setup ---------- */

let queued = 0;
export function refreshPlay() {
  if (queued || !api) return;
  queued = requestAnimationFrame(() => {
    queued = 0;
    const root = byId('splat-' + api.splat());
    tidyRows(root);
    const name = byId(`${api.splat()}_char_name`)?.value.trim();
    byId('playName').textContent = name || 'Unnamed character';
    // nothing to show: no weapons or armour written down
    root?.querySelectorAll('.combat-table, .armor-block').forEach(t => {
      const block = t.closest('[data-play]');
      if (block) block.classList.toggle('play-empty', ![...t.querySelectorAll('input')].some(i => !/^(|none|n\/a|0|-|—)$/i.test(i.value.trim())));
    });
    root?.querySelectorAll('[data-play="traits"] > .col').forEach(c => {
      c.classList.toggle('play-empty', ![...c.querySelectorAll('.dots-container')].some(d => Number(d.dataset.val) > 0));
    });
    root?.querySelectorAll('.pool-box').forEach(b => {
      const fields = [...b.querySelectorAll('input[type="text"], textarea')];
      b.classList.toggle('play-empty', fields.length > 0 && !b.querySelector('.dots-container, .boxes-container, .health-box') && !fields.some(f => f.value.trim()));
    });
    api.changed();
  });
}

export function initPlay(options) {
  api = options;
  document.querySelectorAll('.splat-container').forEach(tagSheet);
  const sheet = byId('sheetForm');
  sheet.addEventListener('click', addRowFirst, true);
  sheet.addEventListener('input', refreshPlay);
  sheet.addEventListener('focusout', refreshPlay);
  new MutationObserver(refreshPlay).observe(sheet, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-val', 'data-state'] });
  document.addEventListener('wod:splatchange', () => {
    sheet.querySelectorAll('[data-extra]').forEach(b => delete b.dataset.extra);
    refreshPlay();
  });
  const turn = () => { setPlayMode(!playModeOn()); scrollTo({ top: 0 }); };
  byId('playModeBtn').addEventListener('click', () => { if (playModeOn()) turn(); else api.beforePlay(turn); });
  byId('playTraitsBtn').addEventListener('click', () => setPlayTraits(!document.body.classList.contains('play-traits')));
  // building tools make no sense on a locked sheet
  ['quickStartMenuBtn', 'showStartTipsBtn'].forEach(id => byId(id)?.addEventListener('click', () => { if (playModeOn()) setPlayMode(false); }, true));
  initFullText();
  // a phone starts with the rolls alone; a wider screen has room for both
  setPlayTraits(get(TRAITS_KEY) ? get(TRAITS_KEY) === '1' : !matchMedia('(max-width: 768px)').matches, false);
  const openBtn = byId('openPlayToggleBtn');
  const drawOpen = () => { const on = get(OPEN_KEY) !== '0'; openBtn.setAttribute('aria-pressed', String(on)); byId('openPlayToggleLabel').textContent = `Open finished characters in: ${on ? 'Play' : 'the full sheet'}`; };
  openBtn.addEventListener('click', () => { set(OPEN_KEY, get(OPEN_KEY) === '0' ? '1' : '0'); set(VIEW_KEY, '{}'); drawOpen(); });
  drawOpen();
  openView();
  refreshPlay();
}
