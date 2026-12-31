/** people.js: the list of characters, bringing one in, and the form to write one by hand. */
import { el, button, show, toast, allPeople, usePerson, addPerson, dropPerson } from './panel.js';
import { openSheet } from './live.js';
import { COLUMNS, EXTRA } from './tables.js';
import { GAMES, ATTR, readLine, writeLine, key } from './character.js';
import { avraeSheet } from '../assets/js/avrae.js';
import { sanitizeImport, MAX_IMPORT_BYTES } from '../assets/js/import-guard.js';

const head = (text, to) => el('div', { className: 'view-head' }, to ? button('← Back', () => show(to)) : el('button', { type: 'button', className: 'btn', textContent: '← Back', onclick: () => show('Roll') }), el('h1', { textContent: text }));

export function drawPeople(host) {
  const { list, on } = allPeople();
  const paste = el('textarea', { id: 'paste', rows: 3, placeholder: 'Paste the line of a character here', spellcheck: false });
  const say = el('p', { className: 'advice', hidden: true });
  say.setAttribute('role', 'status');
  const problem = (t) => { say.textContent = t; say.hidden = false; };
  const bring = (lines) => {
    let last = null;
    for (const l of lines) { last = addPerson(l); if (last.error) { problem(last.error); return; } }
    if (!last) { problem('There is no character in that.'); return; }
    toast(lines.length > 1 ? `${lines.length} characters are ready.` : `${last.person.name} is ${last.again ? 'up to date' : 'ready'}.`);
    show('Roll');
  };
  const read = (text) => {
    const t = text.trim();
    if (!t) { problem('Paste the character first.'); return; }
    if (/^[{[]/.test(t)) {
      try {
        const got = sanitizeImport(JSON.parse(t));
        if (got.kind === 'invalid') { problem('That file is not a character.'); return; }
        const states = got.kind === 'roster' ? got.states : [got.state], rolls = got.kind === 'roster' ? got.rolls : [got.rolls];
        bring(states.slice(0, 40).map((s, i) => avraeSheet({ ...s, savedRolls: rolls[i] || [] }, { most: Infinity }).text));
      } catch (e) { problem('That file can’t be read. Is it whole?'); }
      return;
    }
    if (/^https?:/i.test(t) || /#v\d/.test(t)) { problem('That is a link. Open it, then use “Use in Owlbear Rodeo” in the ⋮ menu there and paste what it copies.'); return; }
    // several lines are several characters; one line that was wrapped is still one
    const many = t.split(/\r?\n/).filter(l => l.trim());
    bring(many.length > 1 && many.every(l => !readLine(l).error) ? many : [t]);
  };
  const file = el('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: async () => {
    const f = file.files[0];
    file.value = '';
    if (!f) return;
    if (f.size > MAX_IMPORT_BYTES) { problem('That file is too big to be a character.'); return; }
    read(await f.text());
  } });
  const row = (p) => {
    const box = el('div', { className: `person${p.id === on ? ' is-on' : ''}` });
    const usual = () => box.replaceChildren(el('button', { type: 'button', className: 'pick', onclick: () => usePerson(p.id) }, el('strong', { textContent: p.name }), el('span', { textContent: `${GAMES[p.game]}${p.id === on ? ', in use' : ''}` })),
      p.own ? button('Edit', () => show('Form', p)) : '', button('Remove', () => { box.replaceChildren(el('span', { className: 'sure', textContent: `Remove ${p.name}?` }), button('Yes', () => { dropPerson(p.id); drawPeople(host); }, 'danger'), button('No', usual)); }));
    usual();
    return box;
  };
  host.replaceChildren(head('Characters'),
    ...list.map(row),
    list.length ? el('button', { type: 'button', className: 'pick', onclick: () => usePerson('') }, el('strong', { textContent: 'Just dice' }), el('span', { textContent: `No character${on ? '' : ', in use'}` })) : '',
    el('section', { className: 'card' }, el('h2', { textContent: 'Your sheet, beside the map' }), el('p', { className: 'small', textContent: 'From WoD20 Sheet, in this same browser. Damage, points and rolls count in both.' }), button('Open my sheet', openSheet, 'main')),
    el('section', { className: 'card' }, el('h2', { textContent: 'Bring one in' }), el('label', {}, 'A character’s line, copied from its sheet', paste), say,
      button('Add', () => read(paste.value), 'wide'), button('Choose a .json file', () => file.click(), 'wide'), file,
      el('p', { className: 'small', textContent: 'Changed the sheet since? Copy it again and paste it here: the same name replaces the old one.' })),
    el('section', { className: 'card' }, el('h2', { textContent: 'Or write one yourself' }), el('p', { className: 'small', textContent: 'From paper or any other sheet: a name and the dots you roll most. You can add the rest later.' }), button('Write a character', () => show('Form'), 'wide')));
}

export function drawForm(host, p) {
  const s = p ? readLine(p.line).sheet : null;
  let game = s?.game || 'v';
  const nameIn = el('input', { type: 'text', maxLength: 40, value: s && s.name !== 'Nameless' ? s.name : '' });
  const gameIn = el('select', {}, ...Object.entries(GAMES).map(([value, textContent]) => el('option', { value, textContent, selected: value === game })));
  const box = el('div'), say = el('p', { className: 'advice', hidden: true });
  const now = new Map(s ? [...s.traits.values()].map(t => [t.id, [t.dots, t.spec, t.name]]) : []);
  let own = [], arms = [], breed, auspice, rank;
  const num = (id, label, or) => { const i = el('input', { type: 'number', inputMode: 'numeric', min: 0, max: 10, value: now.get(id)?.[0] ?? or, oninput: () => now.set(id, [Number(i.value) || 0, now.get(id)?.[1] || '', label]) }); return el('label', { className: 'num' }, label, i); };
  const row = (n = '', d = 1) => { const a = el('input', { type: 'text', maxLength: 30, value: n, placeholder: 'Name' }), b = el('input', { type: 'number', inputMode: 'numeric', min: 0, max: 10, value: d }); a.setAttribute('aria-label', 'Name'); b.setAttribute('aria-label', 'Dots'); return { a, b, box: el('div', { className: 'own-row' }, a, b) }; };
  const arm = (w = {}) => {
    const n = el('input', { type: 'text', maxLength: 40, value: w.name || '', placeholder: 'Sword' }), abis = COLUMNS[game].flat();
    const at = el('select', {}, ...Object.entries(ATTR).map(([value, textContent]) => el('option', { value, textContent, selected: value === (w.traits?.[0] || 'dex') })));
    const ab = el('select', {}, ...abis.map(x => el('option', { value: x, textContent: x, selected: key(x) === (w.traits?.[1] || 'melee') })));
    const d = el('input', { type: 'number', inputMode: 'numeric', min: 2, max: 10, value: w.d || 6 }), dm = w.damage;
    const h = el('input', { type: 'text', maxLength: 20, value: dm ? `${dm.strength ? 'Str' : ''}${dm.dice || !dm.strength ? `${dm.strength && dm.dice >= 0 ? '+' : ''}${dm.dice}` : ''}${dm.type ? ` ${dm.type}` : ''}` : '', placeholder: 'Str+2 lethal' });
    return { n, at, ab, d, h, box: el('div', { className: 'arm' }, el('label', {}, 'Attack', n), el('div', { className: 'pair' }, el('label', {}, 'Attribute', at), el('label', {}, 'Ability', ab), el('label', {}, 'Difficulty', d), el('label', {}, 'Damage', h))) };
  };
  const body = (first) => {
    const known = new Set([...Object.keys(ATTR), ...COLUMNS[game].flat().map(key), ...EXTRA[game].map(key)]);
    if (first) own = s ? [...s.traits.values()].filter(t => !known.has(t.id)).map(t => row(t.name, t.dots)) : [];
    if (first) arms = s ? s.attacks.map(arm) : []; else arms = arms.map(a => arm({ name: a.n.value, traits: [a.at.value, key(a.ab.value)], d: Number(a.d.value) }));
    const pick = (label, options, value) => el('label', {}, label, el('select', {}, ...options.map(([v, textContent]) => el('option', { value: v, textContent, selected: v === value }))));
    breed = pick('Breed', [['', 'Not sure'], ['homid', 'Homid'], ['metis', 'Metis'], ['lupus', 'Lupus']], s?.x.breed || '');
    auspice = pick('Auspice', [['', 'Not sure'], ['new', 'Ragabash'], ['crescent', 'Theurge'], ['half', 'Philodox'], ['gibbous', 'Galliard'], ['full', 'Ahroun']], s?.x.auspice || '');
    rank = pick('Rank', [1, 2, 3, 4, 5, 6].map(n => [String(n), String(n)]), s?.x.rank || '1');
    const group = (title, list, or) => el('fieldset', {}, el('legend', { textContent: title }), el('div', { className: 'nums' }, ...list.map(([id, label]) => num(id, label, or))));
    const ownBox = el('div', {}, ...own.map(o => o.box)), armBox = el('div', {}, ...arms.map(a => a.box));
    box.replaceChildren(group('Attributes', Object.entries(ATTR), 2), ...['Talents', 'Skills', 'Knowledges'].map((t, i) => group(t, COLUMNS[game][i].map(n => [key(n), n]), 0)), group('Other traits', EXTRA[game].map(n => [key(n), n]), 0),
      el('fieldset', {}, el('legend', { textContent: 'Powers you roll' }), el('p', { className: 'small', textContent: { v: 'Such as Fortitude, Potence and Celerity: they add their dice by themselves.', c: 'Your Arts.', h: 'A ghoul’s Potence or a sorcerer’s Path.', m: 'Anything else with dots.', w: 'Anything else with dots. Gifts roll ordinary traits.', r: 'Your Arcanoi.' }[game] }), ownBox, button('+ Add a power', () => { const o = row(); own.push(o); ownBox.append(o.box); o.a.focus(); })),
      ...(game === 'w' ? [el('fieldset', {}, el('legend', { textContent: 'For soak and frenzy' }), el('div', { className: 'pair' }, breed, auspice, rank))] : []),
      el('fieldset', {}, el('legend', { textContent: 'Attacks' }), armBox, button('+ Add an attack', () => { const a = arm(); arms.push(a); armBox.append(a.box); a.n.focus(); })));
  };
  gameIn.addEventListener('change', () => { game = gameIn.value; body(false); });
  body(true);
  const done = () => {
    const names = [...Object.keys(ATTR).map(id => [id, 2]), ...COLUMNS[game].flat().map(n => [n, 0]), ...EXTRA[game].map(n => [n, 0])];
    const seen = new Set();
    const traits = [...names.map(([n, or]) => [n, now.get(key(n))?.[0] ?? or, now.get(key(n))?.[1] || '']), ...own.map(o => [o.a.value, Number(o.b.value), ''])].filter(([n]) => { const k = key(n); if (!k || seen.has(k)) return false; seen.add(k); return true; });
    if (!nameIn.value.trim()) { say.textContent = 'Give the character a name.'; say.hidden = false; nameIn.focus(); return; }
    const line = writeLine({ game, name: nameIn.value, traits, attacks: arms.map(a => [a.n.value, a.at.value, a.ab.value, a.d.value, a.h.value]), breed: breed.lastChild.value, auspice: auspice.lastChild.value, rank: rank.lastChild.value });
    const r = addPerson(line, { own: true, id: p?.id || '' });
    if (r.error) { say.textContent = r.error; say.hidden = false; return; }
    toast(`${r.person.name} is ready.`);
    show('Roll');
  };
  host.replaceChildren(head(p ? `Edit ${p.name}` : 'Write a character', 'People'), el('div', { className: 'card' }, el('label', {}, 'Name', nameIn), el('label', {}, 'Game', gameIn), box, say, button('Done', done, 'main')));
}

