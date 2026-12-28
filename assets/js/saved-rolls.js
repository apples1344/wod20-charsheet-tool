// Saved rolls: named rolls kept beside a character on this device and in backup files.
// They are never part of a share link. The pure half (no DOM) comes first so it can be tested.

export const MAX_SAVED_ROLLS = 30;
const ID_RE = /^[A-Za-z0-9_/-]{1,120}$/;
const text = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const int = (v, lo, hi, dflt) => { const n = Number.parseInt(v, 10); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : dflt; };

/** A safe copy of a saved-roll list from a file or storage. Drops anything malformed. */
export function cleanRolls(raw, splat) {
  if (!Array.isArray(raw)) return [];
  return raw.slice(0, MAX_SAVED_ROLLS).map(r => {
    if (!r || typeof r !== 'object') return null;
    const traits = (Array.isArray(r.traits) ? r.traits : []).slice(0, 2)
      .filter(t => t && typeof t.id === 'string' && ID_RE.test(t.id) && t.id.startsWith(splat + '_'))
      .map(t => ({ id: t.id, name: text(t.name, 80) }));
    const name = text(r.name, 40);
    if (!name) return null;
    return {
      name, traits,
      mod: int(r.mod, -50, 50, 0), // dice added or taken away by hand; the whole pool when there are no traits
      difficulty: int(r.difficulty, 2, 10, 6),
      specialty: r.specialty === true,
      wounds: r.wounds !== false
    };
  }).filter(Boolean);
}

/** Cards the player starred: "Do|Sneak". */
export const MAX_PINS = 40;
export const cleanPins = (raw) => (Array.isArray(raw) ? [...new Set(raw.filter(p => typeof p === 'string' && /^(Fight|Notice|Talk|Do|Powers)\|.{1,120}$/.test(p)))].slice(0, MAX_PINS) : []);

/** Looks the traits up on the sheet. `find(trait)` returns { val, ... } or null. */
export function resolveRollSpec(roll, find) {
  const found = roll.traits.map(find);
  const missing = roll.traits.filter((t, i) => !found[i]).map(t => t.name || 'a trait');
  const sum = found.reduce((s, t) => s + (t ? t.val : 0), 0);
  return { found: found.filter(Boolean), missing, pool: Math.max(0, Math.min(50, sum + roll.mod)) };
}

/* ---------- the lists on the page ---------- */

let api = null;
const byId = (id) => document.getElementById(id);

export function drawSavedRolls() {
  if (!api) return;
  const rolls = api.list();
  document.querySelectorAll('[data-saved-rolls]').forEach(host => {
    const editable = host.dataset.savedRolls === 'edit';
    host.hidden = !rolls.length && editable;
    const list = host.querySelector('.saved-rolls-list');
    if (!rolls.length) {
      if (!editable && api.pinned?.()) { list.replaceChildren(); return; }
      list.replaceChildren(Object.assign(document.createElement('p'), { className: 'saved-rolls-empty', textContent: 'Nothing here yet. Press the star on any card, or set up a roll and press Save roll.' }));
      return;
    }
    list.replaceChildren(...rolls.map((r, i) => {
      const { pool, missing } = resolveRollSpec(r, api.find);
      const item = document.createElement('div');
      item.className = 'saved-roll';
      const go = document.createElement('button');
      go.type = 'button';
      go.className = 'saved-roll-go';
      go.dataset.roll = String(i);
      go.disabled = missing.length > 0;
      const b = document.createElement('strong');
      b.textContent = r.name;
      const s = document.createElement('span');
      s.textContent = missing.length ? `${missing.join(', ')} is no longer on the sheet` : `${pool} ${pool === 1 ? 'die' : 'dice'}, difficulty ${r.difficulty}`;
      go.append(b, s);
      item.append(go);
      if (editable) {
        const x = document.createElement('button');
        x.type = 'button';
        x.className = 'btn-icon-remove';
        x.dataset.forget = String(i);
        x.title = `Remove ${r.name}`;
        x.setAttribute('aria-label', x.title);
        x.textContent = '×';
        item.append(x);
      }
      return item;
    }));
  });
}

export function initSavedRolls(options) {
  api = options;
  const form = byId('saveRollForm');
  const input = byId('saveRollName');
  const openBtn = byId('saveRollBtn');
  const close = () => { form.hidden = true; openBtn.hidden = false; };
  openBtn.addEventListener('click', () => {
    input.value = api.capture().name.slice(0, 40);
    form.hidden = false;
    openBtn.hidden = true;
    input.focus();
    input.select();
  });
  byId('saveRollCancel').addEventListener('click', () => { close(); openBtn.focus(); });
  const save = () => {
    const rolls = api.list();
    const name = input.value.trim();
    if (!name) { input.focus(); return; }
    const same = rolls.findIndex(r => r.name.toLowerCase() === name.toLowerCase());
    if (same < 0 && rolls.length >= MAX_SAVED_ROLLS) { api.toast(`${MAX_SAVED_ROLLS} saved rolls at most. Remove one first.`); return; }
    const roll = { ...api.capture(), name };
    if (same >= 0) rolls[same] = roll; else rolls.push(roll);
    if (!api.store(rolls)) return;
    close();
    drawSavedRolls();
    api.toast(same >= 0 ? `Updated: ${name}` : `Saved: ${name}`);
  };
  byId('saveRollOk').addEventListener('click', save);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); save(); }
    else if (e.key === 'Escape') { e.stopPropagation(); close(); openBtn.focus(); }
  });
  document.addEventListener('click', (e) => {
    const go = e.target.closest('[data-roll]');
    const x = e.target.closest('[data-forget]');
    if (go) { const r = api.list()[Number(go.dataset.roll)]; if (r) api.setUp(r); }
    else if (x) {
      const rolls = api.list();
      const [gone] = rolls.splice(Number(x.dataset.forget), 1);
      if (gone && api.store(rolls)) { drawSavedRolls(); api.toast(`Removed: ${gone.name}`); }
    }
  });
  drawSavedRolls();
}
