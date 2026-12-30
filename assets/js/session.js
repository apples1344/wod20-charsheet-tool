/** session.js: three small windows in Play. Before or after a session, what is kept under Mine, and a roll of one's own. */
import { MAX_SAVED_ROLLS } from './saved-rolls.js';

const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.filter(Boolean)); return n; };
const button = (textContent, onclick, cls = '') => el('button', { type: 'button', className: `btn ${cls}`.trim(), textContent, onclick });
let api = null;
export const initSession = (options) => { api = options; };

function windowFor(id, label) {
  const d = document.getElementById(id) || document.body.appendChild(el('dialog', { id, className: 'modal-overlay no-print easy-dialog' }));
  d.setAttribute('aria-label', label);
  d.onclick = (e) => { if (e.target === d) d.close(); };
  return d;
}

/* ---------- Session ---------- */

/** Ticks and lines. Nothing changes until the player presses the button, and one Undo takes it all back. */
export function openSession() {
  const d = windowFor('sessionWindow', 'Session'), st = api.capture(), sp = st.splat, tasks = [];
  const tick = (text, note, run) => {
    const box = el('input', { type: 'checkbox' });
    tasks.push([box, run]);
    return el('label', { className: 'session-tick' }, box, el('span', {}, text, note ? el('small', { textContent: note }) : null));
  };
  const pools = api.pools().filter(p => p.full > p.now).map(p => tick(`${p.label} back to ${p.full}`, `now ${p.now}`, (n) => p.put(n)));
  const hurt = Object.values(st.health || {}).some(v => v && v !== 'empty');
  if (hurt) pools.push(tick('Heal all damage', 'every box is cleared', (n) => { Object.keys(n.health).forEach(k => { n.health[k] = 'empty'; }); }));
  const xp = el('input', { type: 'number', min: 1, max: 999, inputMode: 'numeric', placeholder: '0' });
  const note = el('textarea', { rows: 3, maxLength: 1500, placeholder: 'What happened, who you met, what you owe' });
  const go = () => {
    const n = Math.trunc(Number(xp.value)) || 0, words = note.value.trim(), on = tasks.filter(([b]) => b.checked);
    if (!n && !words && !on.length) { api.toast('Nothing ticked yet.'); return; }
    if (n < 0 || n > 999) { api.toast('Enter an amount of XP from 1 to 999.'); return; }
    const next = structuredClone(st), said = [];
    on.forEach(([, run]) => run(next));
    if (n && !api.earn(next, n)) { api.toast('The XP log is full. Remove an old entry first.'); return; }
    if (words) {
      const key = `${sp}_visuals`, day = new Date().toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' });
      next.inputs[key] = [String(next.inputs[key] || '').trimEnd(), `${day}: ${words}`].filter(Boolean).join('\n');
    }
    d.close();
    api.replace(next, st);
    if (n) said.push(`${n} XP added`);
    if (on.length) said.push(`${on.length} ${on.length === 1 ? 'thing' : 'things'} set back`);
    if (words) said.push('note kept under Bio');
    api.toast(`${said.join(', ')}. Undo takes it back.`);
  };
  d.replaceChildren(el('div', { className: 'modal-content card-box easy-box' },
    el('h3', { textContent: 'Session' }),
    el('p', { className: 'helper-note', textContent: 'For the start or the end of a game. Tick what your Storyteller allows.' }),
    pools.length ? el('div', { className: 'session-ticks' }, ...pools) : el('p', { textContent: 'You are unhurt, and your pools are full.' }),
    el('label', {}, 'XP you earned', xp), el('label', {}, 'A note for next time', note),
    el('div', { className: 'card-foot' }, button('Do it', go, 'btn-accent'), button('XP log', () => { d.close(); api.openXp(); }), button('Cancel', () => d.close()))));
  if (!d.open) d.showModal();
}

/* ---------- Mine ---------- */

export function openMine() {
  const d = windowFor('mineWindow', 'Add a roll to Mine');
  let query = '';
  const draw = (focus) => {
    const pins = api.pins(), own = api.rolls(), groups = api.entries().map(([name, list]) => [name, list.filter(e => `${e.name} ${e.lines.join(' ')}`.toLowerCase().includes(query.toLowerCase()))]).filter(([, l]) => l.length);
    const find = el('input', { type: 'text', value: query, placeholder: 'Find a roll', autocomplete: 'off', oninput: () => { query = find.value; draw('*'); } });
    find.setAttribute('aria-label', 'Find a roll');
    const star = (e) => {
      const on = pins.includes(e.key), b = el('button', { type: 'button', className: 'mine-pick', onclick: () => { api.setPins(on ? pins.filter(k => k !== e.key) : [...pins, e.key]); draw(e.key); } }, el('b', { textContent: on ? '\u2605' : '\u2606' }), el('span', {}, e.name, el('small', { textContent: e.lines.filter(Boolean)[0] || '' })));
      b.setAttribute('aria-pressed', String(on));
      b.dataset.pin = e.key;
      return b;
    };
    const at = d.querySelector('.pick-scroll')?.scrollTop || 0;
    d.replaceChildren(el('div', { className: 'modal-content card-box easy-box' },
      el('h3', { textContent: 'Rolls under Mine' }), el('p', { className: 'helper-note', textContent: 'Tap a roll to keep it under Mine, or to take it off.' }), find,
      el('div', { className: 'pick-scroll' },
        ...(own.length && !query ? [el('h4', { textContent: 'Your own' }), ...own.map((r, i) => el('div', { className: 'mine-own' }, el('span', { textContent: r.name }), button('Remove', () => { api.store(own.filter((_, n) => n !== i)); draw(); }, 'btn-sm')))] : []),
        ...groups.flatMap(([name, list]) => [el('h4', { textContent: name }), ...list.map(star)])),
      el('div', { className: 'card-foot' }, button('Done', () => d.close(), 'btn-accent'), button('Build my own', () => { d.close(); openOwnRoll(); }))));
    d.querySelector('.pick-scroll').scrollTop = at;
    if (focus === '*') { const f = d.querySelector('input'); f.focus(); f.setSelectionRange(query.length, query.length); } else if (focus) d.querySelector(`[data-pin="${CSS.escape(focus)}"]`)?.focus({ preventScroll: true });
  };
  draw();
  if (!d.open) d.showModal();
}

/** Name it, pick one or two traits, save. */
export function openOwnRoll() {
  const d = windowFor('ownRollWindow', 'Build a roll'), traits = api.traits();
  const kinds = [['Attributes', /_attr_/], ['Abilities', /_(custom_)?abi_/], ['Powers and the rest', /./]], used = new Set();
  const groups = kinds.map(([label, re]) => [label, traits.filter(t => re.test(t.id) && !used.has(t.id) && (t.val > 0 || /_(attr|abi)_/.test(t.id)) && used.add(t.id))]).filter(([, l]) => l.length);
  const listed = (ls) => ls.map(([label, l]) => el('optgroup', { label }, ...l.map(t => el('option', { value: t.id, textContent: `${t.name.replace(/\s*\?$/, '')} ${t.val}` }))));
  const pick = (first) => el('select', {}, el('option', { value: '', textContent: first }), ...listed(groups));
  /** A pool is one Attribute and one Ability at most: what one list has taken is not in the other. */
  const lock = (from, to) => {
    const kind = groups.find(([, l]) => l.some(t => t.id === from.value))?.[0], was = to.value;
    to.replaceChildren(to.options[0], ...listed(groups.filter(([label]) => label !== kind || kind === kinds[2][0]).map(([label, l]) => [label, l.filter(t => t.id !== from.value)])));
    to.value = was;
  };
  const name = el('input', { type: 'text', maxLength: 40, placeholder: 'Such as Pick the vault', autocomplete: 'off' }), a = pick('Choose one'), b = pick('None');
  const extra = el('input', { type: 'number', min: -10, max: 20, value: 0, inputMode: 'numeric' }), diff = el('select', {}, ...[2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => el('option', { value: n, textContent: n, selected: n === 6 })));
  const total = el('p', { className: 'helper-note' });
  const spec = () => { const list = [a, b].map(s => traits.find(t => t.id === s.value)).filter(Boolean); return { list, mod: Math.trunc(Number(extra.value)) || 0 }; };
  const say = () => { const { list, mod } = spec(), n = Math.max(0, list.reduce((s, t) => s + t.val, 0) + mod); total.textContent = list.length ? `${n} ${n === 1 ? 'die' : 'dice'}` : 'Pick at least one trait.'; };
  [a, b, extra].forEach(x => x.addEventListener('input', say));
  a.addEventListener('change', () => lock(a, b)); b.addEventListener('change', () => lock(b, a));
  say();
  const save = () => {
    const { list, mod } = spec(), rolls = api.rolls();
    if (!list.length) { a.focus(); api.toast('Pick at least one trait.'); return; }
    const title = name.value.trim() || list.map(t => t.name.replace(/\s*\?$/, '')).join(' + ').slice(0, 40), same = rolls.findIndex(r => r.name.toLowerCase() === title.toLowerCase());
    if (same < 0 && rolls.length >= MAX_SAVED_ROLLS) { api.toast(`${MAX_SAVED_ROLLS} rolls at most. Remove one first.`); return; }
    const roll = { name: title, traits: list.map(t => ({ id: t.id, name: t.name })), mod, difficulty: Number(diff.value), specialty: false, wounds: true };
    if (same >= 0) rolls[same] = roll; else rolls.push(roll);
    if (!api.store(rolls)) return;
    d.close();
    api.toast(`Saved: ${title}. It is under Mine.`);
  };
  d.replaceChildren(el('div', { className: 'modal-content card-box easy-box' }, el('h3', { textContent: 'Build a roll' }),
    el('label', {}, 'Name', name), el('label', {}, 'First trait', a), el('label', {}, 'Second trait', b),
    el('div', { className: 'own-roll-row' }, el('label', {}, 'Extra dice', extra), el('label', {}, 'Usual difficulty', diff)), total,
    el('div', { className: 'card-foot' }, button('Save', save, 'btn-accent'), button('Cancel', () => d.close()))));
  if (!d.open) d.showModal();
  name.focus();
}
