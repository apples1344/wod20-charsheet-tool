/** dice-overlay.js: the see-through page over the map. Throws the dice it is given, shows the result, and goes away. */
import OBR from './obr.js';
import { throwDice, tossDie, canThrow } from '../assets/js/dice-throw.js';
import { toneFor } from '../assets/js/dice3d.js';
import { settle } from './dice-rules.js';
import { meaning, toneOf } from './results.js';
import { cleanRoll, HERE } from './message.js';

const here = (data) => OBR.broadcast.sendMessage(HERE, data, { destination: 'LOCAL' }).catch(() => {});
const card = document.getElementById('result');
const el = (tag, className, textContent) => Object.assign(document.createElement(tag), { className, textContent });
let turn = 0;

function show(e, fast) {
  const res = settle(e.r, e.dice, e.vs), more = meaning(e.kind, res, e.r);
  card.className = `over-card is-${toneOf(e.kind, res)}`;
  card.replaceChildren(el('p', 'over-who', [e.who || e.player, e.title].filter(Boolean).join(' · ')), el('p', 'over-title', res.title));
  if (more) card.append(el('p', 'over-more', more));
  if (e.sees !== 'all') card.append(el('p', 'over-who', e.sees === 'gm' ? 'Only the Storyteller and the roller see this' : 'Only you see this'));
  card.hidden = false;
  return (fast ? 1900 : 3400) + more.length * (fast ? 8 : 25);
}

function roll(m) {
  const e = cleanRoll(m.entry), id = ++turn;
  if (!e) return;
  if (!canThrow()) { here({ t: 'cannot' }); return; }
  card.hidden = true;
  const values = e.dice.flat().map(value => ({ value, tone: e.r.d && !e.r.init ? toneFor(value, e.r.d) : 'neutral' }));
  let until = 0;
  throwDice(values, { design: e.design, fast: Boolean(m.fast), sound: Boolean(m.sound),
    onLand: () => { if (id !== turn) return; until = performance.now() + show(e, m.fast); here({ t: 'landed', id: e.id }); },
    onGone: () => { if (id === turn) setTimeout(() => { if (id === turn) { card.hidden = true; here({ t: 'gone', id: e.id }); } }, Math.max(0, until - performance.now())); }
  });
}

/* One die for each character in a fight, each in its own place, with a name and the total when it lies still. */
const taken = [];
let slow = false;
function toss(m) {
  const e = cleanRoll(m.entry);
  if (!e || !e.r.init) return;
  const cols = Math.max(2, Math.min(5, Math.floor(innerWidth / 170))), w = Math.min(230, innerWidth / cols), h = 190, rows = Math.max(1, Math.floor((innerHeight - 230) / h));
  let slot = 0;
  while (taken[slot] && slot < cols * rows - 1) slot++;
  taken[slot] = true;
  // the middle of a row first, then left and right of it
  const c = slot % cols, col = Math.floor((cols - 1) / 2) + (c % 2 ? (c + 1) / 2 : -c / 2), left = (innerWidth - w * cols) / 2 + w * col, top = Math.max(140, innerHeight / 2 - h * Math.min(rows, 2) / 2) + h * Math.floor(slot / cols);
  const tag = el('p', 'over-tag', ''), free = () => { taken[slot] = false; tag.remove(); };
  const say = () => { tag.textContent = `${e.who || e.player} ${e.dice[0][0] + e.r.plus}`; document.body.append(tag); const half = tag.offsetWidth / 2 + 8; tag.style.left = `${Math.min(innerWidth - half, Math.max(half, parseFloat(tag.style.left)))}px`; };
  tag.style.left = `${left + w / 2}px`;
  const at = slow ? null : tossDie(e.dice[0][0], { design: e.design, fast: Boolean(m.fast), sound: Boolean(m.sound), area: { left, top, width: w, height: h }, onLand: say, onGone: free, onSlow: () => { slow = true; } });
  Object.assign(tag.style, { left: `${at ? at.x : left + w / 2}px`, top: `${at ? at.y + at.r + 4 : top + h / 2}px` });
  if (!at) { say(); setTimeout(free, 2600); }
}

if (OBR.isAvailable) OBR.onReady(async () => {
  let mine = await OBR.player.getConnectionId().catch(() => '');
  OBR.broadcast.onMessage(HERE, async ({ data, connectionId }) => {
    if (!mine) mine = await OBR.player.getConnectionId().catch(() => '');
    if (!mine || connectionId !== mine) return;
    if (data?.t === 'throw') roll(data);
    if (data?.t === 'toss') toss(data);
  });
  here({ t: 'dice-ready' });
});
