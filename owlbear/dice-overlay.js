/** dice-overlay.js: the see-through page over the map. Throws the dice it is given, shows the result, and goes away. */
import OBR from './obr.js';
import { throwDice, canThrow } from '../assets/js/dice-throw.js';
import { toneFor } from '../assets/js/dice3d.js';
import { settle } from './dice-rules.js';
import { meaning, toneOf } from './character.js';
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

if (OBR.isAvailable) OBR.onReady(async () => {
  const mine = await OBR.player.getConnectionId().catch(() => '');
  OBR.broadcast.onMessage(HERE, ({ data, connectionId }) => { if (data?.t === 'throw' && (!mine || connectionId === mine)) roll(data); });
  here({ t: 'dice-ready' });
});
