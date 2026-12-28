// Common rolls: everyday actions with plain names, worked out from the sheet in Play Mode.
// Names and groups are this site's own. The Storyteller can always ask for another pair or number.
// The pure half (no DOM) comes first so it can be tested.

// Checked against V20 p.258-266 and 279, W20 p.272-296, M20 p.403-404 and 448, C20 p.244-283 (Wraith was not checked).
/** [name, Attribute, Ability id(s), only on these games] */
const ROLLS = {
  Fight: [
    ['Punch', 'dex', ['brawl'], ['mortal', 'vampire', 'mage', 'changeling', 'wraith']],
    ['Claw or punch', 'dex', ['brawl'], ['werewolf']],
    ['Bite', 'dex', ['brawl'], ['werewolf']], // see commonNote: it depends on the form
    ['Grab', 'str', ['brawl']],
    ['Dodge', 'dex', ['athletics']],
    ['Swing a weapon', 'dex', ['melee']],
    ['Shoot', 'dex', ['firearms']],
    ['Throw', 'dex', ['athletics']]
  ],
  Notice: [
    ['Spot trouble', 'per', ['alertness']],
    ['Read someone', 'per', ['empathy']],
    ['Catch a lie', 'per', ['subterfuge'], ['mortal', 'vampire', 'werewolf', 'mage', 'wraith']],
    ['Catch a lie', 'per', ['empathy'], ['changeling']],
    ['Search a place', 'per', ['investigation']],
    ['Track', 'per', ['primal-urge', 'survival']],
    ['Sense the uncanny', 'per', ['awareness', 'primal-urge', 'kenning']]
  ],
  Talk: [
    ['Lie', 'man', ['subterfuge']],
    ['Charm', 'cha', ['empathy']],
    ['Flirt', 'app', ['subterfuge']],
    ['Persuade', 'cha', ['persuasion']],
    ['Threaten', 'man', ['intimidation']],
    ['Inspire', 'cha', ['leadership']],
    ['Fit in', 'cha', ['etiquette']],
    ['Work the street', 'cha', ['streetwise']]
  ],
  Do: [
    ['Sneak', 'dex', ['stealth']],
    ['Climb', 'dex', ['athletics']],
    ['Drive', 'dex', ['drive']],
    ['Pick a lock', 'dex', ['larceny']],
    ['Treat a wound', 'int', ['medicine']],
    ['Look it up', 'int', ['research', 'academics']],
    ['Use a computer', 'int', ['computer']],
    ['Know the occult', 'int', ['occult']]
  ]
};
export const COMMON_GROUPS = Object.keys(ROLLS);

/** The common rolls whose two traits are on this game's sheet. `has(id)` says whether a trait is there. */
export function commonRolls(splat, has) {
  const ability = (keys) => {
    for (const k of keys) for (const column of [0, 1, 2]) {
      const id = `${splat}_abi_${column}_${k}`;
      if (has(id)) return { id, column };
    }
    return null;
  };
  return COMMON_GROUPS.flatMap(group => ROLLS[group]
    .filter(([, , , only]) => !only || only.includes(splat))
    .map(([name, attr, keys]) => {
      const a = ability(keys);
      return a && has(`${splat}_attr_${attr}`) ? { group, name, attr: `${splat}_attr_${attr}`, ability: a.id, column: a.column } : null;
    }).filter(Boolean));
}

/**
 * What the player should know before choosing a difficulty. The number itself is always theirs to choose.
 * `blocked` says why the roll cannot be made at all.
 */
export function commonNote(roll, dots, ability, form = '') {
  if (roll.name === 'Bite') {
    if (form === 'homid') return { blocked: 'Not in Homid form' };
    return { hint: form === 'glabro' ? 'A Glabro bite is usually difficulty 8, if your Storyteller allows it.' : 'A bite is usually difficulty 5.' };
  }
  if (dots === 0 && roll.column === 2) return { blocked: `Needs a dot in ${ability}` };
  if (dots === 0 && roll.column === 1) return { short: 'no dots', hint: `No dots in ${ability}: a Skill roll is 1 harder, so add 1 to the difficulty.` };
  return {};
}

/* ---------- the tabs in Play Mode ---------- */

let api = null;
let tab = '';
const byId = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };

export function drawCommonRolls() {
  if (!api) return;
  const mine = api.mine() > 0;
  const shown = tab || (mine ? 'Mine' : 'Fight');
  byId('rollTabs').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.rollTab === shown)));
  byId('myRolls').hidden = shown !== 'Mine';
  byId('commonRolls').hidden = shown === 'Mine';
  if (shown === 'Mine') return;
  const weapons = shown === 'Fight' ? api.weapons().map(w => {
    const go = el('button', { type: 'button', className: 'saved-roll-go' },
      el('strong', { textContent: w.name }),
      el('span', { textContent: { magick: 'Magick: roll Arete', power: 'Pick the traits its book names' }[w.kind] || `Dexterity${w.ability ? ` + ${w.ability.name}` : ''}` }),
      el('span', { textContent: [w.kind === 'weapon' ? `${w.dice} ${w.dice === 1 ? 'die' : 'dice'}` : '', w.damage ? (/^(str|\d)/i.test(w.damage) ? `damage ${w.damage}` : w.damage) : ''].filter(Boolean).join(', ') }));
    go.addEventListener('click', w.run);
    return el('div', { className: 'saved-roll' }, go);
  }) : [];
  const own = shown === 'Do' ? api.own() : { list: [] };
  const ownCards = own.list.map(o => {
    const go = el('button', { type: 'button', className: 'saved-roll-go', onclick: o.run }, el('strong', { textContent: o.name }), el('span', { textContent: o.text }));
    return el('div', { className: 'saved-roll' }, go);
  });
  const heading = (text) => el('h3', { className: 'roll-heading', textContent: text });
  byId('commonRolls').replaceChildren(...(weapons.length ? [heading('From your Combat table'), ...weapons, heading('Common moves')] : []), ...(ownCards.length ? [heading(own.heading), ...ownCards, heading('Everyday actions')] : []), ...commonRolls(api.splat(), id => Boolean(api.find({ id }))).filter(r => r.group === shown).map(r => {
    const a = api.find({ id: r.attr }), b = api.find({ id: r.ability });
    const note = commonNote(r, b.val, b.name, api.form());
    const pool = a.val + b.val;
    const go = el('button', { type: 'button', className: 'saved-roll-go', disabled: Boolean(note.blocked) },
      el('strong', { textContent: r.name }),
      el('span', { textContent: `${a.name} + ${b.name}` }),
      el('span', { textContent: note.blocked || `${pool} ${pool === 1 ? 'die' : 'dice'}${note.short ? `, ${note.short}` : ''}` }));
    // sets the roll up; the player picks the difficulty and presses Roll
    go.addEventListener('click', () => api.setUp({ name: r.name, traits: [{ id: r.attr, name: a.name }, { id: r.ability, name: b.name }], mod: 0, difficulty: null, specialty: false, wounds: true }, { title: r.name, hint: note.hint || '' }));
    return el('div', { className: 'saved-roll' }, go);
  }));
}

export function initCommonRolls(options) {
  api = options;
  byId('rollTabs').addEventListener('click', (e) => {
    const b = e.target.closest('[data-roll-tab]');
    if (!b) return;
    tab = b.dataset.rollTab;
    drawCommonRolls();
  });
  document.addEventListener('wod:splatchange', () => { tab = ''; drawCommonRolls(); });
  drawCommonRolls();
}
