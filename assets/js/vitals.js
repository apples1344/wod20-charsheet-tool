// The strip at the top of Play: health and every pool, so nobody scrolls to mark a wound or spend a point.
// It has no numbers of its own. Health boxes press the real ones on the sheet; pools use the same setter with undo.

let api = null;
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const boxesOf = () => [...(api.root()?.querySelectorAll('tr:not([hidden]) .health-box') || [])];
const nameOf = (box) => box.closest('tr')?.querySelector('.ht-label')?.textContent.trim() || 'Health level';

function step(label, sign, off, run) {
  const b = el('button', { type: 'button', className: 'mini-step', textContent: sign, disabled: off, onclick: run });
  b.setAttribute('aria-label', label);
  return b;
}

export function drawVitals() {
  const host = document.getElementById('vitals');
  if (!api || !host) return;
  const boxes = boxesOf();
  const wound = api.wound();
  const hurt = boxes.some(b => (b.dataset.state || 'empty') !== 'empty');
  document.body.classList.toggle('is-unhurt', !hurt);
  // Changeling has two tracks: real and chimerical
  const tracks = !boxes.length ? [] : Object.values(Object.groupBy ? Object.groupBy(boxes, b => b.dataset.id.replace(/_\d+$/, '')) : boxes.reduce((o, b) => { (o[b.dataset.id.replace(/_\d+$/, '')] ||= []).push(b); return o; }, {}));
  const focus = document.activeElement?.closest('#vitals') ? [...host.querySelectorAll('button')].indexOf(document.activeElement) : -1;
  host.replaceChildren(
    ...tracks.map((track, i) => el('div', { className: 'vital vital-health' },
      el('span', { className: 'vital-name', textContent: tracks.length > 1 ? (/chim/.test(track[0].dataset.id) ? 'Chimerical health' : 'Health') : 'Health' }),
      el('span', { className: 'vital-boxes' }, ...track.map(box => {
        const state = box.dataset.state || 'empty';
        const b = el('button', { type: 'button', className: 'mini-hbox', textContent: box.textContent, title: `${nameOf(box)}: ${state}`, onclick: () => box.click() });
        b.dataset.state = state;
        b.setAttribute('aria-label', `${nameOf(box)}: ${state}. Press to change the damage.`);
        return b;
      })),
      ...(i === 0 ? [el('span', { className: `vital-note${wound.penalty < 0 || wound.incapacitated ? ' is-hurt' : ''}`, textContent: wound.incapacitated ? 'Incapacitated' : (wound.penalty < 0 ? `${wound.penalty} dice` : (hurt ? 'No penalty' : 'Healthy')) })] : []))),
    ...(tracks.length && api.canTakeDamage() ? [el('div', { className: 'vital-acts' },
      el('button', { type: 'button', className: 'btn', id: 'gotHitBtn', textContent: 'I got hit', onclick: () => api.damage(false) }),
      el('button', { type: 'button', className: 'btn', id: 'healBtn', textContent: 'Heal', disabled: !hurt, title: hurt ? '' : 'You are not hurt', onclick: () => api.damage(true) }))] : []),
    ...api.pools().map(p => el('div', { className: 'vital' },
      el('span', { className: 'vital-name', textContent: p.label }),
      step(`Take 1 from ${p.label}`, '\u2212', p.now <= 0, () => { api.setPool(p.key, p.now - 1); drawVitals(); }),
      el('b', { textContent: p.now }),
      step(`Add 1 to ${p.label}`, '+', p.now >= p.max, () => { api.setPool(p.key, p.now + 1); drawVitals(); })))
  );
  if (focus >= 0) host.querySelectorAll('button')[focus]?.focus({ preventScroll: true });
}

export function initVitals(options) {
  api = options;
  drawVitals();
}
