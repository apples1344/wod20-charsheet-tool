/**
 * skill-picker.js: "What are they good at?": what is chosen, ideas for the concept, a line to type in, and the buttons.
 * Used while creating and in Quick Start. It holds no choice itself: the page gives the value and takes the new one.
 */
import { GROUPS, MOST, abilityFor, findSkills, ownSkill, picksOf, skillBy } from './skills.js';
import { readConcept } from './concept.js';
import { sensible } from './sense.js';

const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.flat().filter(k => k !== null && k !== undefined)); return n; };
const plain = (s) => String(s || '').toLowerCase().trim();
let tab = GROUPS[0].name; // the row that is open on a phone

/** { names: Abilities on this sheet, concept, value, change(value), hasConcept }. The element has setConcept(text). */
export function skillPicker({ names, concept = '', value = '', change, hasConcept = true }) {
  const root = el('div', { className: 'good-at ask-field ask-wide' });
  let typed = '', unknown = '';
  const keys = () => picksOf(value).map(p => p.key);
  const set = (list, again = '') => { value = list.slice(0, MOST).join('+'); typed = unknown = ''; if (document.activeElement?.matches('input')) document.activeElement.blur(); draw(); change(value); if (again) (root.isConnected ? root : document).querySelector(`[data-act="${again}"]`)?.focus({ preventScroll: true }); };
  const add = (key, again) => { if (keys().length < MOST && !keys().includes(key)) set([...keys(), key], again); };
  const act = (n, key) => { n.dataset.act = key; return n; };
  const chip = (s, { also = '', again = '' } = {}) => {
    const on = keys().includes(s.key), b = act(el('button', { type: 'button', className: 'btn btn-sm', disabled: !on && keys().length >= MOST, onclick: () => (on ? set(keys().filter(k => k !== s.key)) : add(s.key, again)) }, s.label, also ? el('small', { textContent: also }) : null), `skill-${s.key}`);
    b.setAttribute('aria-pressed', String(on));
    return b;
  };
  const uses = (p) => { const a = abilityFor(p, names); return a ? (a.exact ? a.name : `${a.name}, the closest here`) : ''; };

  const found = el('div', { className: 'skill-found', role: 'status' }), ideas = el('div', { className: 'skill-ideas' });
  function drawFound() {
    const l = findSkills(typed).filter(s => !keys().includes(s.key)), q = plain(typed);
    const kids = l.map(s => { const w = s.words.find(x => x.startsWith(q) || ` ${x}`.includes(` ${q}`)) || ''; return chip(s, { also: w && !plain(s.label).includes(w) ? w : '', again: 'mirror-skill' }); });
    if (unknown) {
      const n = act(el('select', {}, el('option', { value: '', textContent: 'Choose one' }), ...names.map(a => el('option', { value: a, textContent: a }))), 'skill-closest');
      n.addEventListener('change', () => { if (n.value) add(ownSkill(unknown, n.value)); });
      found.replaceChildren(el('label', { className: 'skill-closest' }, el('span', { textContent: `\u201c${unknown}\u201d is new to the site. Which of these is closest?` }), n));
    } else found.replaceChildren(...(typed ? [kids.length ? el('div', { className: 'role-chips' }, ...kids) : el('small', { textContent: 'No match yet. Press Enter or Add, and say which Ability is closest.' })] : []));
  }
  function drawIdeas() {
    const job = readConcept(concept), l = (job?.ideas || []).map(skillBy).filter(Boolean);
    ideas.replaceChildren(...(l.length ? [el('b', { textContent: `Ideas for ${job.said}` }), el('div', { className: 'role-chips' }, ...l.map(s => chip(s)))] : []));
    ideas.querySelectorAll('[data-act]').forEach(b => { b.dataset.act = b.dataset.act.replace('skill-', 'idea-skill-'); });
  }
  function draw() {
    const now = picksOf(value), full = now.length >= MOST;
    const input = act(el('input', { type: 'text', value: typed, maxLength: 30, autocomplete: 'off', disabled: full, placeholder: full ? 'Five is the most' : 'Type any skill', enterKeyHint: 'done' }), 'mirror-skill');
    input.setAttribute('aria-label', 'Type any skill');
    const enter = () => {
      typed = input.value;
      const [best] = findSkills(typed).filter(s => !keys().includes(s.key));
      if (best && best.words.some(w => w === plain(typed) || (w.startsWith(plain(typed)) && typed.trim().length > 2))) { add(best.key, 'mirror-skill'); return; }
      unknown = sensible(typed) ? typed.trim() : '';
      drawFound();
      found.querySelector('select')?.focus();
    };
    input.addEventListener('input', (e) => { e.stopPropagation(); typed = input.value; unknown = ''; drawFound(); });
    input.addEventListener('change', (e) => e.stopPropagation());
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); enter(); } });
    const tabs = el('div', { className: 'skill-tabs' }, ...GROUPS.map(g => { const b = act(el('button', { type: 'button', className: 'link-btn', textContent: g.name, onclick: () => { tab = g.name; draw(); root.querySelector(`[data-act="skill-tab-${g.name}"]`)?.focus({ preventScroll: true }); } }), `skill-tab-${g.name}`); b.setAttribute('aria-pressed', String(g.name === tab)); return b; }));
    root.replaceChildren(...[
      el('b', { textContent: 'What are they good at?' }),
      el('small', { textContent: `Up to five, or skip it. The first counts most${hasConcept ? ', after your concept' : ''}. It guides the ideas and limits nothing.` }),
      now.length ? el('div', { className: 'skill-chosen' }, ...now.map((p, i) => {
        const first = act(el('button', { type: 'button', className: 'btn btn-sm', title: i ? `Make ${p.label} the first` : 'The first counts most', onclick: () => set([p.key, ...keys().filter(k => k !== p.key)], `chosen-${p.key}`) }, el('span', { className: 'good-rank', textContent: String(i + 1) }), el('span', {}, p.label, uses(p) ? el('small', { textContent: uses(p) }) : null)), `chosen-${p.key}`);
        const off = act(el('button', { type: 'button', className: 'btn-icon-remove', textContent: '\u00d7', onclick: () => set(keys().filter(k => k !== p.key)) }), `off-${p.key}`);
        off.setAttribute('aria-label', `Take ${p.label} off`);
        return el('span', { className: 'skill-pick' }, first, off);
      })) : null,
      now.length > 1 ? el('small', { textContent: 'Tap one to make it the first.' }) : null,
      ideas,
      el('div', { className: 'skill-type' }, input, act(el('button', { type: 'button', className: 'btn btn-sm', textContent: 'Add', disabled: full, onclick: enter }), 'skill-add')), found, tabs,
      el('div', { className: 'skill-groups' }, ...GROUPS.map(g => el('div', { className: `skill-group${g.name === tab ? ' is-open' : ''}` }, el('b', { textContent: g.name }), el('div', { className: 'role-chips' }, ...g.items.map(s => chip(s))))))
    ].filter(Boolean));
    drawIdeas();
    drawFound();
  }
  draw();
  root.setConcept = (text) => { concept = text; drawIdeas(); };
  return root;
}
