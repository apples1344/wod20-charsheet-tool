// Power cards: the player's own notes for a Discipline, Gift, Art or rote, with a roll and a cost.
// Kept beside the character on this device and in backup files, never in share links.
// The app ships no power text: every word on a card is typed by the player.

export const MAX_CARDS = 80;
const ID_RE = /^[A-Za-z0-9_/-]{1,120}$/;
const text = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const int = (v, lo, hi, dflt) => { const n = Number.parseInt(v, 10); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : dflt; };


/** A power's name without what stands in brackets behind it, so a Path keeps its cards when its Ability is chosen. */
export const powerKey = (name) => String(name || '').trim().toLowerCase().replace(/\s*\([^()]*\)$/, '');
/** A safe copy of a card list from a file or storage. */
export function cleanCards(raw, splat) {
  if (!Array.isArray(raw)) return [];
  return raw.slice(0, MAX_CARDS).map(c => {
    if (!c || typeof c !== 'object') return null;
    const card = {
      power: text(c.power, 80).toLowerCase(), name: text(c.name, 60), page: text(c.page, 30), notes: text(c.notes, 1200),
      cost: int(c.cost, 0, 20, 0), pool: /^[a-z]{1,12}$/.test(c.pool) ? c.pool : '',
      traits: (Array.isArray(c.traits) ? c.traits : []).slice(0, 2)
        .filter(t => t && typeof t.id === 'string' && ID_RE.test(t.id) && t.id.startsWith(splat + '_')).map(t => ({ id: t.id, name: text(t.name, 80) })),
      difficulty: c.difficulty === null || c.difficulty === '' ? null : int(c.difficulty, 2, 10, 6) // null: the roller asks
    };
    return card.power && card.name ? card : null;
  }).filter(Boolean);
}

const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const field = (label, control) => el('label', {}, label, control);

let api = null;
let dialog = null;

export function initPowerCards(options) { api = options; }

/** Opens the cards of one power. `power` is the name on the sheet. */
export function openCards(power, title = power) {
  const key = powerKey(power);
  if (!dialog) {
    dialog = el('dialog', { className: 'modal-overlay card-dialog no-print' });
    dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
    document.body.append(dialog);
  }
  dialog.setAttribute('aria-label', `${title}: your notes`);
  let editing = null; // null = list, -1 = new, n = index in the whole list

  const draw = () => {
    const all = api.list();
    const mine = all.map((c, i) => [c, i]).filter(([c]) => powerKey(c.power) === key);
    if (!mine.length && editing === null) editing = -1;
    const box = el('div', { className: 'modal-content card-box' }, el('h3', { textContent: title }));
    if (editing === null) {
      mine.forEach(([c, i]) => {
        const pool = api.pools()[c.pool];
        const cost = c.cost && pool ? `${c.cost} ${pool.label}` : '';
        const item = el('section', { className: 'power-card' },
          el('div', { className: 'power-card-head' }, el('strong', { textContent: c.name }), el('span', { textContent: [c.page && (/^\d+$/.test(c.page) ? `p.${c.page}` : c.page), cost].filter(Boolean).join(' · ') })));
        if (c.notes) item.append(el('p', { className: 'power-card-notes', textContent: c.notes }));
        const row = el('div', { className: 'power-card-acts' });
        if (c.traits.length) {
          const pv = api.preview(c);
          row.append(el('button', {
            type: 'button', className: 'btn btn-accent', disabled: Boolean(pv.missing),
            textContent: pv.missing ? `${pv.missing} is no longer on the sheet` : `Use: ${pv.pool} dice${cost ? `, spend ${cost}` : ''}`,
            onclick: () => { if (cost && !api.spend(c.pool, c.cost)) return; dialog.close(); api.roll(c, title); }
          }));
        } else if (cost) row.append(el('button', { type: 'button', className: 'btn btn-accent', textContent: `Spend ${cost}`, onclick: () => { if (api.spend(c.pool, c.cost)) dialog.close(); } }));
        row.append(el('button', { type: 'button', className: 'btn', textContent: 'Edit', onclick: () => { editing = i; draw(); } }));
        item.append(row);
        box.append(item);
      });
      box.append(el('div', { className: 'card-foot' },
        el('button', { type: 'button', className: 'btn', textContent: '+ Add another', onclick: () => { editing = -1; draw(); } }),
        el('button', { type: 'button', className: 'btn', textContent: 'Close', onclick: () => dialog.close() })));
    } else {
      const c = editing >= 0 ? all[editing] : { name: '', page: '', notes: '', cost: 0, pool: '', traits: [], difficulty: null };
      const opt = (v, t, sel) => el('option', { value: v, textContent: t, selected: sel });
      const name = el('input', { type: 'text', maxLength: 60, value: c.name, placeholder: 'e.g. the name of the level you use' });
      const page = el('input', { type: 'text', maxLength: 30, value: c.page });
      const traits = api.traits();
      const pickTrait = (cur) => el('select', {}, opt('', 'None', !cur), ...traits.map(t => opt(t.id, `${t.name} ${t.val}`, cur?.id === t.id)));
      const own = traits.find(t => t.name.toLowerCase() === key);
      const a = pickTrait(c.traits[0]);
      const b = pickTrait(c.traits[1] || (editing < 0 ? own : null));
      const diff = el('input', { type: 'number', min: 2, max: 10, value: c.difficulty ?? '', placeholder: 'Ask me' });
      const cost = el('input', { type: 'number', min: 0, max: 20, value: c.cost });
      const pool = el('select', {}, ...Object.entries(api.pools()).map(([k, p]) => opt(k, p.label, c.pool === k)));
      const notes = el('textarea', { rows: 4, maxLength: 1200, value: c.notes, placeholder: 'What it does, in your own words' });
      const save = () => {
        if (!name.value.trim()) { name.focus(); return api.toast('Give it a name first'); }
        const pick = [a, b].map(s => traits.find(t => t.id === s.value)).filter(Boolean).map(t => ({ id: t.id, name: t.name }));
        const card = { power: key, name: name.value, page: page.value, notes: notes.value, cost: cost.value, pool: pool.value, traits: pick, difficulty: diff.value };
        if (editing >= 0) all[editing] = card;
        else if (all.length >= MAX_CARDS) return api.toast(`${MAX_CARDS} cards at most. Remove one first.`);
        else all.push(card);
        if (api.store(all)) { editing = null; draw(); }
        return undefined;
      };
      box.append(
        el('p', { className: 'helper-note', textContent: 'Your own notes. They stay on this device and in your backups, not in share links.' }),
        el('div', { className: 'card-form' },
          field('Name', name), field('Book page', page),
          el('fieldset', {}, el('legend', { textContent: 'Roll' }), field('First trait', a), field('Second trait', b), field('Difficulty', diff)),
          el('fieldset', {}, el('legend', { textContent: 'Cost' }), field('Points', cost), field('From', pool)),
          field('Notes', notes)),
        el('div', { className: 'card-foot' },
          el('button', { type: 'button', className: 'btn btn-accent', textContent: 'Save', onclick: save }),
          el('button', { type: 'button', className: 'btn', textContent: 'Cancel', onclick: () => { if (mine.length) { editing = null; draw(); } else dialog.close(); } }),
          ...(editing >= 0 ? [el('button', { type: 'button', className: 'btn text-danger', textContent: 'Remove', onclick: () => { all.splice(editing, 1); if (api.store(all)) { editing = null; if (mine.length > 1) draw(); else dialog.close(); } } })] : [])));
    }
    dialog.replaceChildren(box);
    box.querySelector('button, input')?.focus();
  };
  draw();
  if (!dialog.open) dialog.showModal();
}
