/**
 * explain-ui.js: the "How this roll works" fold-out, the copy buttons for other dice tools and the
 * practice dice in the Guide. Trait names typed by players are only ever set as text.
 */
import { explainRoll, rollFor, ROLL_SITES, AVRAE_SETUP, makePractice, PRACTICE_ANSWERS } from './explain.js';

const AVRAE_KEY = 'wod_sheet_avrae_v1';
const el = (tag, { role, ariaLabel, ...props } = {}, ...kids) => {
  const n = Object.assign(document.createElement(tag), props);
  if (role) n.setAttribute('role', role);
  if (ariaLabel) n.setAttribute('aria-label', ariaLabel);
  n.append(...kids);
  return n;
};
const list = (lines) => el('ol', { className: 'how-steps' }, ...lines.map(t => el('li', { textContent: t })));

let api = { roll: () => null, toast: () => {} };

const hasAvraeCommand = () => { try { return localStorage.getItem(AVRAE_KEY) === '1'; } catch (e) { return false; } };

async function copy(text, done) {
  try {
    await navigator.clipboard.writeText(text);
    api.toast(done);
  } catch (e) {
    api.toast('Couldn\'t copy. Select the text and copy it by hand.');
  }
}

/** Fold-out for a helper. Call `update(roll)` whenever the numbers change. */
const openState = {};
export function howBox(key, roll) {
  const box = el('details', { className: 'how-roll', open: Boolean(openState[key]) },
    el('summary', { textContent: 'How this roll works' }), list(explainRoll(roll)));
  box.addEventListener('toggle', () => { openState[key] = box.open; });
  box.update = (r) => box.querySelector('ol').replaceWith(list(explainRoll(r)));
  return box;
}

let how, chosen = 'plain';

function drawElsewhere() {
  const root = document.getElementById('rollElsewhere');
  const roll = api.roll();
  if (!root || !roll) return;
  const out = rollFor(chosen, roll, { avraeCommand: hasAvraeCommand() });
  root.querySelectorAll('[data-site]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.site === chosen)));
  root.querySelector('.elsewhere-text').textContent = out.text || '—';
  root.querySelector('.elsewhere-check').textContent = out.check;
  root.querySelector('.elsewhere-copy').disabled = !out.text;
  root.querySelector('.avrae-setup').hidden = chosen !== 'avrae';
}

export function refreshRollHelp() {
  const roll = api.roll();
  if (how && roll) how.update(roll);
  drawElsewhere();
}

export function initRollHelp(options) {
  api = { ...api, ...options };
  const host = document.getElementById('rollHelp');
  if (!host) return;
  how = howBox('panel', api.roll());

  const tick = el('input', { type: 'checkbox', checked: hasAvraeCommand() });
  tick.addEventListener('change', () => {
    try { localStorage.setItem(AVRAE_KEY, tick.checked ? '1' : '0'); } catch (e) {}
    drawElsewhere();
  });
  const copyBtn = el('button', { type: 'button', className: 'btn btn-sm btn-accent elsewhere-copy', textContent: 'Copy' });
  copyBtn.addEventListener('click', () => copy(host.querySelector('.elsewhere-text').textContent, `Copied for ${ROLL_SITES[chosen].label}`));
  const setupBtn = el('button', { type: 'button', className: 'btn btn-sm', textContent: 'Copy the setup message' });
  setupBtn.addEventListener('click', () => copy(AVRAE_SETUP, 'Copied. Paste it into your Discord server.'));

  const else_ = el('details', { id: 'rollElsewhere', className: 'roll-elsewhere' },
    el('summary', { textContent: 'Roll it elsewhere' }),
    el('div', { className: 'elsewhere-sites', role: 'group', ariaLabel: 'Where will you roll?' },
      ...Object.entries(ROLL_SITES).map(([k, s]) => {
        const b = el('button', { type: 'button', className: 'btn btn-sm', textContent: s.label });
        b.dataset.site = k;
        b.addEventListener('click', () => { chosen = k; drawElsewhere(); });
        return b;
      })),
    el('div', { className: 'elsewhere-line' }, el('code', { className: 'elsewhere-text' }), copyBtn),
    el('p', { className: 'elsewhere-check' }),
    el('div', { className: 'avrae-setup' },
      el('label', {}, tick, ' Our server has the !wod command'),
      el('details', {}, el('summary', { textContent: 'Set up !wod (once per server)' }),
        el('p', { textContent: 'Avrae is built for D&D and can\'t count these successes by itself. This message teaches it to. Someone allowed to manage Avrae\'s server aliases pastes it once; to keep it to yourself, change !servalias to !alias.' }),
        setupBtn,
        el('p', { textContent: 'Then anyone can type !wod 5 6 for five dice at difficulty 6. Add spec for a Specialty, wp for Willpower, and what it is for in quotes: !wod 5 6 spec "Pick the lock".' }), el('p', { textContent: 'Did you set it up before version 1.40? Paste it again. Now it says what was rolled, with what, and how it counted.' }))));
  host.append(how, else_);
  drawElsewhere();
}

/** Practice dice inside the Rolling tab. */
export function drawPractice(root = document.getElementById('rollPractice')) {
  if (!root) return;
  const p = makePractice();
  const row = el('p', { className: 'rolling-dice' }, ...p.result.dice.map(d => el('span', { className: 'die-badge die-miss', textContent: d.val })));
  const say = el('div', { className: 'practice-say' });
  say.setAttribute('role', 'status');
  const again = el('button', { type: 'button', className: 'btn btn-sm', textContent: 'New dice' });
  again.addEventListener('click', () => { drawPractice(root); root.querySelector('button')?.focus({ preventScroll: true }); });
  const answers = el('div', { className: 'elsewhere-sites', role: 'group', ariaLabel: 'Your answer' }, ...PRACTICE_ANSWERS.map(a => {
    const b = el('button', { type: 'button', className: 'btn btn-sm', textContent: a });
    if (/\d/.test(a)) b.setAttribute('aria-label', `${a} ${a === '1' ? 'success' : 'successes'}`);
    b.addEventListener('click', () => {
      const right = a === p.answer;
      answers.querySelectorAll('button').forEach(x => { x.disabled = true; if (x.textContent === p.answer) x.classList.add('btn-accent'); });
      row.querySelectorAll('.die-badge').forEach((n, i) => {
        const v = p.result.dice[i].val;
        n.className = `die-badge ${v === 1 ? 'die-one' : (v === 10 ? 'die-ten' : (v >= p.difficulty ? 'die-success' : 'die-miss'))}`;
      });
      const name = /\d/.test(p.answer) ? `${p.answer} ${p.answer === '1' ? 'success' : 'successes'}` : p.answer.toLowerCase();
      say.replaceChildren(el('strong', { textContent: right ? 'Right!' : `Not quite: ${name}.` }), list(p.steps));
    });
    return b;
  }));
  root.replaceChildren(
    el('p', { textContent: `Difficulty ${p.difficulty}${p.specialty ? ', with a Specialty' : ''}. How many successes?` }),
    row, answers, say, again);
}
