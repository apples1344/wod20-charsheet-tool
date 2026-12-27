// Common rolls: everyday actions with plain names, worked out from the sheet in Play Mode.
// Names and groups are this site's own. The Storyteller can always ask for another pair or number.
// The pure half (no DOM) comes first so it can be tested.

// Checked against V20 p.258-266 and 279, W20 p.272-296, M20 p.403-404 and 448, C20 p.244-283 (Wraith was not checked).
/** [name, Attribute, Ability id(s), difficulty change, only on these games] */
const ROLLS = {
  Fight: [
    ['Punch', 'dex', ['brawl'], 0, ['mortal', 'vampire', 'mage', 'changeling', 'wraith']],
    ['Claw or punch', 'dex', ['brawl'], 0, ['werewolf']],
    ['Bite', 'dex', ['brawl'], -1, ['werewolf']], // see biteShift: it depends on the form
    ['Grab', 'str', ['brawl']],
    ['Dodge', 'dex', ['athletics']],
    ['Swing a weapon', 'dex', ['melee']],
    ['Shoot', 'dex', ['firearms']],
    ['Throw', 'dex', ['athletics']]
  ],
  Notice: [
    ['Spot trouble', 'per', ['alertness']],
    ['Read someone', 'per', ['empathy']],
    ['Catch a lie', 'per', ['subterfuge'], 0, ['mortal', 'vampire', 'werewolf', 'mage', 'wraith']],
    ['Catch a lie', 'per', ['empathy'], 0, ['changeling']],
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
    .filter(([, , , , only]) => !only || only.includes(splat))
    .map(([name, attr, keys, shift = 0]) => {
      const a = ability(keys);
      return a && has(`${splat}_attr_${attr}`) ? { group, name, attr: `${splat}_attr_${attr}`, ability: a.id, column: a.column, shift } : null;
    }).filter(Boolean));
}

/** Werewolf bite: usual difficulty 5 in Crinos, Hispo and Lupus, 8 in Glabro if the Storyteller allows it, none in Homid. */
export const biteShift = (form) => ({ homid: null, glabro: 2 }[form] === undefined ? -1 : { homid: null, glabro: 2 }[form]);

/** With no dots: Talents roll as normal, Skills are 1 harder, Knowledges cannot be rolled. */
export function commonDifficulty(roll, base, dots) {
  if (dots === 0 && roll.column === 2) return null;
  return Math.max(2, Math.min(10, base + roll.shift + (dots === 0 && roll.column === 1 ? 1 : 0)));
}

/* ---------- the tabs in Play Mode ---------- */

let api = null;
let tab = '';
let base = 6;
const byId = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };

export function drawCommonRolls() {
  if (!api) return;
  const mine = api.mine() > 0;
  const shown = tab || (mine ? 'Mine' : 'Fight');
  byId('rollTabs').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.rollTab === shown)));
  byId('myRolls').hidden = shown !== 'Mine';
  byId('commonRolls').hidden = shown === 'Mine';
  byId('commonDiff').hidden = shown === 'Mine';
  byId('commonDiffVal').textContent = base;
  if (shown === 'Mine') return;
  byId('commonRolls').replaceChildren(...commonRolls(api.splat(), id => Boolean(api.find({ id }))).filter(r => r.group === shown).map(r => {
    const a = api.find({ id: r.attr }), b = api.find({ id: r.ability });
    const shift = r.name === 'Bite' ? biteShift(api.form()) : r.shift;
    const difficulty = shift === null ? null : commonDifficulty({ ...r, shift }, base, b.val);
    const pool = a.val + b.val;
    const go = el('button', { type: 'button', className: 'saved-roll-go', disabled: difficulty === null },
      el('strong', { textContent: r.name }),
      el('span', { textContent: `${a.name} + ${b.name}` }),
      el('span', { textContent: shift === null ? 'Not in Homid form' : difficulty === null ? `Needs a dot in ${b.name}` : `${pool} ${pool === 1 ? 'die' : 'dice'}, difficulty ${difficulty}` }));
    go.addEventListener('click', () => api.roll({ name: r.name, traits: [{ id: r.attr, name: a.name }, { id: r.ability, name: b.name }], mod: 0, difficulty, specialty: false, wounds: true }, { title: r.name }));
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
  byId('commonDiff').addEventListener('click', (e) => {
    const b = e.target.closest('[data-step]');
    if (!b) return;
    base = Math.max(2, Math.min(10, base + Number(b.dataset.step)));
    drawCommonRolls();
  });
  document.addEventListener('wod:splatchange', () => { tab = ''; base = 6; drawCommonRolls(); });
  drawCommonRolls();
}
