/**
 * attack-choice.js: the small window where the player says what an attack rolls.
 * The sheet may suggest; what is saved here always wins.
 */
import { NO_ROLL, PICK_EACH_TIME, CAST } from './combat.js';

export const ATTRS = { str: 'Strength', dex: 'Dexterity', sta: 'Stamina', cha: 'Charisma', man: 'Manipulation', app: 'Appearance', per: 'Perception', int: 'Intelligence', wit: 'Wits' };
const USUAL = ['Brawl', 'Melee', 'Firearms', 'Athletics', 'Martial Arts'];

const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const option = (value, textContent, selected = false) => el('option', { value, textContent, selected });
let dialog = null;

/** `now` is what it rolls at the moment, `guess` what the sheet would suggest. `save('')` goes back to the suggestion. */
export function openAttackChoice({ name, now, guess, mage, traits, value, save }) {
  if (!dialog) {
    dialog = el('dialog', { className: 'modal-overlay no-print attack-choice' });
    dialog.setAttribute('aria-labelledby', 'attackChoiceTitle');
    dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
    document.body.append(dialog);
  }
  const suggested = { weapon: guess.ability && `${ATTRS[guess.attr]} + ${guess.ability.name}`, magick: 'Arete', power: 'picking the traits each time' }[guess.kind];
  const why = now.chosen ? 'You chose this roll.'
    : now.lost ? `It used ${now.lost}, which is no longer on the sheet. Choose again.`
      : (suggested ? `Suggested from the name: ${suggested}. You decide.` : 'The sheet does not recognise this name, so the choice is yours.');

  const abilities = traits.filter(t => /_(custom_)?abi_/.test(t.id) && !/^Custom Ability$/.test(t.name));
  const attr = el('select', {}, ...Object.entries(ATTRS).map(([k, label]) => option(k, `${label} ${traits.find(t => t.id.endsWith(`_attr_${k}`))?.val ?? ''}`.trim(), k === now.attr)));
  const ability = el('select', {}, option('', 'Choose an Ability…'));
  const group = (label, list) => { if (list.length) { const g = el('optgroup', { label }); g.append(...list.map(a => option(a.name, `${a.name} ${a.val}`, a.name === now.ability?.name))); ability.append(g); } };
  group('Usual for attacks', USUAL.map(n => abilities.find(a => a.name === n)).filter(Boolean));
  group('All others', abilities.filter(a => !USUAL.includes(a.name)));
  attr.setAttribute('aria-label', 'Attribute');
  ability.setAttribute('aria-label', 'Ability');

  const start = { magick: CAST, power: PICK_EACH_TIME, none: NO_ROLL }[now.kind] || 'traits';
  const ok = el('button', { type: 'button', className: 'btn btn-accent', textContent: 'Use this' });
  const pick = (v, title, text) => {
    const r = el('input', { type: 'radio', name: 'attackChoice', value: v, checked: v === start });
    return el('label', {}, r, el('span', {}, el('b', { textContent: title }), ...(text ? [el('small', { textContent: text })] : [])));
  };
  const chosen = () => dialog.querySelector('[name="attackChoice"]:checked').value;
  const list = el('fieldset', { className: 'print-options' }, el('legend', { textContent: 'What does it roll?' }),
    pick('traits', 'These two traits'),
    el('div', { className: 'attack-traits' }, attr, el('span', { textContent: '+' }), ability),
    ...(mage ? [pick(CAST, 'Arete', 'Opens the casting helper.')] : []),
    pick(PICK_EACH_TIME, 'I will pick each time', 'For powers with a roll of their own.'),
    pick(NO_ROLL, 'No attack roll', 'It just happens. Damage can still be rolled.'));
  const check = () => { ok.disabled = chosen() === 'traits' && !ability.value; };
  list.addEventListener('change', (e) => {
    if (e.target === attr || e.target === ability) list.querySelector('[value="traits"]').checked = true;
    check();
  });
  ok.addEventListener('click', () => { const v = chosen(); dialog.close(); save(v === 'traits' ? `${attr.value}+${ability.value}` : v); });

  dialog.replaceChildren(el('div', { className: 'modal-content card-box' },
    el('h3', { id: 'attackChoiceTitle', textContent: name }),
    el('p', { className: 'attack-why', textContent: why }),
    list,
    el('div', { className: 'modal-actions' },
      el('button', { type: 'button', className: 'btn', textContent: 'Cancel', onclick: () => dialog.close() }),
      ...(value && suggested ? [el('button', { type: 'button', className: 'btn', textContent: 'Back to the suggestion', onclick: () => { dialog.close(); save(''); } })] : []),
      ok)));
  check();
  dialog.showModal();
  if (now.kind === 'unknown') ability.focus();
}
