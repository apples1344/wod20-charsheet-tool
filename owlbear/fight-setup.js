/** fight-setup.js: the Storyteller's page to start a fight, and to add somebody to one. */
import OBR from './obr.js';
import { el, button, show, toast } from './panel.js';
import { load, save } from './message.js';

/* The same starting points as on the website's Storyteller screen: [label, Dexterity + Wits]. Not from any book. */
const KINDS = [['Ordinary person', 4], ['Tough', 5], ['Trained fighter', 6], ['Something worse', 8]];
const SHOW = [['name', 'Name and number'], ['mask', 'Only “?”'], ['none', 'Nothing']];
let rows = []; // what is filled in, until it is used
const int = (v, lo, hi) => Math.min(hi, Math.max(lo, Math.trunc(Number(v)) || 0));

/** @param {{ fight:object|null, runs:boolean, ask:Function }} now */
export async function drawFight(host, { fight, runs, ask }) {
  const party = OBR.isAvailable ? (await OBR.party.getPlayers().catch(() => [])).filter(p => p.role !== 'GM') : [], old = load('cast', null), here = new Set((fight?.list || []).map(p => p.owner));
  const free = party.filter(p => !here.has(p.id)), ticks = free.map(p => ({ p, box: el('input', { type: 'checkbox', checked: !fight }) }));
  const cast = el('div', { className: 'cast' });
  const draw = () => cast.replaceChildren(...rows.map(r => {
    const less = button('−', () => { if (r.n > 1) r.n--; else rows = rows.filter(x => x !== r); draw(); }, 'square'), more = button('+', () => { r.n = Math.min(50, r.n + 1); draw(); }, 'square');
    less.setAttribute('aria-label', r.n > 1 ? `One ${r.name} less` : `Remove ${r.name}`); more.setAttribute('aria-label', `One ${r.name} more`);
    const sees = el('select', { onchange: () => { r.show = sees.value; } }, ...SHOW.map(([value, textContent]) => el('option', { value, textContent, selected: value === r.show })));
    const who = el('select', { onchange: () => { r.owner = who.value; draw(); } }, el('option', { value: '', textContent: 'You' }), ...party.map(p => el('option', { value: p.id, textContent: p.name, selected: p.id === r.owner })));
    return el('div', { className: 'npc' }, el('label', { className: 'grow' }, 'Name', el('input', { type: 'text', maxLength: 34, value: r.name, oninput: (e) => { r.name = e.target.value; } })), el('div', { className: 'many' }, less, el('b', { textContent: r.n }), more),
      el('details', { open: Boolean(r.open), ontoggle: (e) => { r.open = e.target.open; } }, el('summary', { textContent: `Dexterity + Wits ${r.rating}${r.show === 'name' ? '' : r.show === 'mask' ? ', shown as “?”' : ', hidden'}${r.owner ? `, rolled by ${party.find(p => p.id === r.owner)?.name || 'a player'}` : ''}` }), el('div', { className: 'pair' },
        el('label', {}, 'Dexterity + Wits', el('input', { type: 'number', inputMode: 'numeric', min: 0, max: 40, value: r.rating, oninput: (e) => { r.rating = int(e.target.value, 0, 40); } })), r.owner ? '' : el('label', {}, 'Players see', sees), el('label', {}, 'Who rolls', who))));
  }));
  const list = () => [...ticks.filter(t => t.box.checked).map(({ p }) => ({ id: crypto.randomUUID(), owner: p.id, player: p.name, name: p.name, given: null, show: 'name' })),
    ...rows.filter(r => r.name.trim()).map(r => ({ id: crypto.randomUUID(), owner: r.owner, player: party.find(p => p.id === r.owner)?.name || '', name: r.n > 1 ? `${r.name.trim()} (${r.n})` : r.name.trim(), given: r.rating, show: r.owner ? 'name' : r.show }))];
  const radio = (value, text, note, on) => el('label', { className: 'tick' }, el('input', { type: 'radio', name: 'mode', value, checked: on }), el('span', {}, text, el('small', { textContent: note })));
  const declare = el('input', { type: 'checkbox', checked: old?.declare !== false });
  const go = button(fight ? 'Add to the fight' : 'Call for initiative', () => {
    const l = list();
    if (!l.length) { toast('Tick a player or add somebody first.'); return; }
    if (fight) ask('add', { list: l });
    else {
      const mode = host.querySelector('input[name="mode"]:checked')?.value || 'turn';
      save('cast', { mode, declare: declare.checked, rows: rows.map(({ name, n, rating, show: s }) => ({ name, n, rating, show: s })) });
      ask('start', { set: { mode, declare: declare.checked, list: l } });
    }
    rows = [];
    show('Roll');
  }, 'main');
  draw();
  const again = !fight && !rows.length && Array.isArray(old?.rows) && old.rows.length ? button(`Same people again: ${old.rows.map(r => (r.n > 1 ? `${r.name} (${r.n})` : r.name)).join(', ').slice(0, 80)}`, () => { rows = old.rows.slice(0, 20).map(r => ({ name: String(r.name).slice(0, 34), n: int(r.n, 1, 50), rating: int(r.rating, 0, 40), show: SHOW.some(([v]) => v === r.show) ? r.show : 'name', owner: '' })); again.remove(); draw(); }, 'wide') : '';
  host.replaceChildren(el('div', { className: 'view-head' }, button('← Back', () => show('Roll')), el('h1', { textContent: fight ? 'Add to the fight' : 'Fight' })),
    ...(fight && !runs ? [el('p', { className: 'card small', textContent: 'Another Storyteller runs this fight. Press the text on the turn order to take it over.' })] : [
      el('section', { className: 'card' }, el('h2', { textContent: 'Players' }), ...(ticks.length ? ticks.map(({ p, box }) => el('label', { className: 'tick' }, box, el('span', { textContent: p.name }))) : [el('p', { className: 'small', textContent: fight ? 'Everyone in the room is in it.' : 'Nobody else is in the room yet. You can add them later.' })])),
      el('section', { className: 'card' }, el('h2', { textContent: 'Everyone else' }), cast, again, el('p', { className: 'small', textContent: 'Tap to add. Several of a kind share one roll.' }), el('div', { className: 'pair' }, ...KINDS.map(([name, rating]) => button(`+ ${name}`, () => { const r = rows.find(x => x.name === name); if (r) r.n++; else rows.push({ name, n: 1, rating, show: 'name', owner: '' }); draw(); })))),
      ...(fight ? [] : [el('section', { className: 'card' }, el('fieldset', {}, el('legend', { textContent: 'Roll initiative' }), radio('turn', 'Every turn', '', old?.mode !== 'fight'), radio('fight', 'Once per fight', '', old?.mode === 'fight')), el('label', { className: 'tick' }, declare, el('span', {}, 'Declare before acting', el('small', { textContent: 'slowest first. Off: decide on your turn' }))))]),
      go]));
}
