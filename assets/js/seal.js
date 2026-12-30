/**
 * seal.js: the mark of the site (XX is twenty) and what it does. It takes the material of the game in
 * view, opens a short menu, and its ring shows how far a new character is, or health at the table.
 * Also the switch between the game's theme and the plain look. All drawings are this site's own.
 */
const LOOK_KEY = 'wod_sheet_look_v1';
const byId = (id) => document.getElementById(id);
let api = null;

/* ---------- the material of each game, or plain ---------- */

let look = 'game';
try { if (localStorage.getItem(LOOK_KEY) === 'plain') look = 'plain'; } catch (e) { /* this visit only */ }
export const lookOn = () => look === 'game';
export function setLook(on, persist = true) {
  look = on ? 'game' : 'plain';
  document.body.dataset.look = look;
  if (persist) { try { localStorage.setItem(LOOK_KEY, look); } catch (e) { /* this visit only */ } }
  const label = byId('lookToggleLabel');
  if (label) { label.textContent = `Game theme: ${on ? 'On' : 'Off'}`; byId('lookToggleBtn').setAttribute('aria-pressed', String(on)); }
  drawn = '';
}

/* ---------- the drawings: [the round shape, the XX] ---------- */

const MADE_OF = {
  mortal: [
    '<defs><radialGradient id="seal-mortal" cx=".5" cy=".45" r=".6"><stop offset="0" stop-color="#fff3d2"/><stop offset=".5" stop-color="#ffc45c"/><stop offset="1" stop-color="#e07a1f"/></radialGradient></defs><circle cx="60" cy="60" r="51" fill="url(#seal-mortal)" stroke="#2b2622" stroke-width="5"/><circle cx="60" cy="60" r="43" fill="none" stroke="#8a4a10" stroke-opacity=".55" stroke-width="2"/>',
    '<path d="M33 42 57 78M57 42 33 78M63 42 87 78M87 42 63 78" stroke="#2a1604" stroke-width="8" fill="none"/>'
  ],
  vampire: [
    '<defs><radialGradient id="seal-vampire" cx=".36" cy=".28" r=".85"><stop offset="0" stop-color="#e0434a"/><stop offset=".45" stop-color="#9c1620"/><stop offset="1" stop-color="#4c060c"/></radialGradient></defs><path fill="url(#seal-vampire)" d="M108.5 60.0C108.6 68.7 113.5 79.4 110.3 86.4C107.0 93.4 96.4 98.1 89.0 102.1C81.7 106.0 74.2 108.5 66.1 110.0C58.0 111.6 48.1 113.9 40.5 111.5C32.8 109.0 25.2 101.9 20.1 95.3C15.0 88.8 12.3 80.4 10.0 72.3C7.7 64.2 4.9 54.9 6.3 46.8C7.8 38.6 12.8 29.4 18.6 23.3C24.4 17.2 33.1 13.0 41.1 10.1C49.1 7.2 58.3 4.9 66.6 5.7C74.9 6.6 83.7 10.7 90.8 15.4C97.9 20.1 106.5 26.6 109.5 34.0C112.4 41.5 108.4 51.3 108.5 60.0Z"/><circle cx="60" cy="60" r="38" fill="none" stroke="#3f050a" stroke-width="4"/><circle cx="60" cy="61.5" r="38" fill="none" stroke="#ef7a7a" stroke-opacity=".5" stroke-width="1.5"/>',
    '<path d="M33 42 57 78M57 42 33 78M63 42 87 78M87 42 63 78" stroke="#ffe3dc" stroke-width="8" fill="none"/>'
  ],
  werewolf: [
    '<defs><radialGradient id="seal-werewolf" cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="#f3e8cf"/><stop offset=".6" stop-color="#d3bd93"/><stop offset="1" stop-color="#8b6f45"/></radialGradient></defs><path fill="url(#seal-werewolf)" d="M111.3 60.0C111.4 65.9 111.5 72.5 109.6 78.1C107.8 83.7 104.1 89.2 100.1 93.6C96.1 98.1 90.8 101.2 85.7 104.5C80.6 107.8 75.2 112.2 69.4 113.4C63.6 114.7 56.8 113.1 50.9 111.9C44.9 110.6 38.7 108.9 33.5 106.0C28.2 103.0 23.4 98.6 19.5 94.0C15.6 89.4 12.2 83.8 10.3 78.1C8.3 72.4 7.6 66.0 7.8 60.0C7.9 54.0 9.3 48.0 11.1 42.2C13.0 36.5 15.0 30.0 18.8 25.5C22.7 20.9 28.8 18.1 34.1 15.2C39.5 12.3 45.0 9.5 50.9 8.2C56.7 6.9 63.2 6.7 69.3 7.5C75.3 8.3 81.9 10.0 87.1 13.1C92.2 16.2 96.7 21.3 100.3 26.2C103.8 31.1 106.6 36.7 108.4 42.4C110.3 48.0 111.1 54.1 111.3 60.0Z"/><path d="M92 14 84 27 88 35 80 44M14 80 26 77 31 84M70 112 68 101 74 95" stroke="#6b4f2b" stroke-width="2" fill="none"/><path d="M74.7 19.6A43 43 0 0 1 81.5 97.2M67.6 103.3A44 44 0 0 1 18.7 75.0M17.2 63.7A43 43 0 0 1 52.5 17.7" stroke="#7a5c33" stroke-width="3" fill="none" stroke-linecap="round"/>',
    '<path d="M33 42 57 78M57 42 33 78M63 42 87 78M87 42 63 78" stroke="#4a3216" stroke-width="8" fill="none"/><path d="M33 42 57 78M57 42 33 78M63 42 87 78M87 42 63 78" transform="translate(1.2 1.8)" stroke="#fff8e6" stroke-opacity=".5" stroke-width="1.6" fill="none"/>'
  ],
  mage: [
    '<defs><linearGradient id="seal-mage" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6dfa0"/><stop offset=".5" stop-color="#b98a3c"/><stop offset="1" stop-color="#e2bf74"/></linearGradient></defs><circle cx="60" cy="60" r="53" fill="#1c1226" stroke="url(#seal-mage)" stroke-width="4"/><path d="M60.0 11.0L60.0 17.0M67.7 11.6L66.7 17.5M75.1 13.4L73.3 19.1M82.2 16.3L79.5 21.7M88.8 20.4L85.3 25.2M94.6 25.4L90.4 29.6M99.6 31.2L94.8 34.7M103.7 37.8L98.3 40.5M106.6 44.9L100.9 46.7M108.4 52.3L102.5 53.3M109.0 60.0L103.0 60.0M108.4 67.7L102.5 66.7M106.6 75.1L100.9 73.3M103.7 82.2L98.3 79.5M99.6 88.8L94.8 85.3M94.6 94.6L90.4 90.4M88.8 99.6L85.3 94.8M82.2 103.7L79.5 98.3M75.1 106.6L73.3 100.9M67.7 108.4L66.7 102.5M60.0 109.0L60.0 103.0M52.3 108.4L53.3 102.5M44.9 106.6L46.7 100.9M37.8 103.7L40.5 98.3M31.2 99.6L34.7 94.8M25.4 94.6L29.6 90.4M20.4 88.8L25.2 85.3M16.3 82.2L21.7 79.5M13.4 75.1L19.1 73.3M11.6 67.7L17.5 66.7M11.0 60.0L17.0 60.0M11.6 52.3L17.5 53.3M13.4 44.9L19.1 46.7M16.3 37.8L21.7 40.5M20.4 31.2L25.2 34.7M25.4 25.4L29.6 29.6M31.2 20.4L34.7 25.2M37.8 16.3L40.5 21.7M44.9 13.4L46.7 19.1M52.3 11.6L53.3 17.5" stroke="url(#seal-mage)" stroke-width="1.5"/><path d="M60.0 11.0L60.0 22.0M94.6 25.4L86.9 33.1M109.0 60.0L98.0 60.0M94.6 94.6L86.9 86.9M60.0 109.0L60.0 98.0M25.4 94.6L33.1 86.9M11.0 60.0L22.0 60.0M25.4 25.4L33.1 33.1" stroke="url(#seal-mage)" stroke-width="3"/><circle cx="60" cy="60" r="36" fill="none" stroke="url(#seal-mage)" stroke-width="1.5"/>',
    '<path d="M33 42 57 78M57 42 33 78M63 42 87 78M87 42 63 78" stroke="#f3d896" stroke-width="7" fill="none"/>'
  ],
  changeling: [
    '<path d="M60 60L60.0 8.0A52 52 0 0 1 96.8 23.2Z" fill="#1f8f80"/><path d="M60 60L96.8 23.2A52 52 0 0 1 112.0 60.0Z" fill="#d99a2b"/><path d="M60 60L112.0 60.0A52 52 0 0 1 96.8 96.8Z" fill="#2b6fa3"/><path d="M60 60L96.8 96.8A52 52 0 0 1 60.0 112.0Z" fill="#b0455f"/><path d="M60 60L60.0 112.0A52 52 0 0 1 23.2 96.8Z" fill="#23a08c"/><path d="M60 60L23.2 96.8A52 52 0 0 1 8.0 60.0Z" fill="#7a55a8"/><path d="M60 60L8.0 60.0A52 52 0 0 1 23.2 23.2Z" fill="#d9772b"/><path d="M60 60L23.2 23.2A52 52 0 0 1 60.0 8.0Z" fill="#1a7f8f"/><path d="M60.0 32.0L60.0 8.0M79.8 40.2L96.8 23.2M88.0 60.0L112.0 60.0M79.8 79.8L96.8 96.8M60.0 88.0L60.0 112.0M40.2 79.8L23.2 96.8M32.0 60.0L8.0 60.0M40.2 40.2L23.2 23.2" stroke="#0a1211" stroke-width="4"/><circle cx="60" cy="60" r="52" fill="none" stroke="#0a1211" stroke-width="6"/><circle cx="60" cy="60" r="55" fill="none" stroke="#6f8a86" stroke-width="2"/><circle cx="60" cy="60" r="36" fill="#f3e7c4" stroke="#0a1211" stroke-width="5"/>',
    '<path d="M33 42 57 78M57 42 33 78M63 42 87 78M87 42 63 78" transform="translate(10 10) scale(.833)" stroke="#0f2a27" stroke-width="6" fill="none"/>'
  ],
  wraith: [
    '<defs><radialGradient id="seal-wraith" cx=".5" cy=".42" r=".62"><stop offset="0" stop-color="#e6ecee"/><stop offset=".55" stop-color="#93a3ab"/><stop offset="1" stop-color="#2d383e"/></radialGradient></defs><circle cx="60" cy="60" r="54" fill="#d7dcdc"/><circle cx="60" cy="60" r="47" fill="url(#seal-wraith)"/>',
    '<g opacity=".38" transform="translate(6 -4)"><path d="M33 42 57 78M57 42 33 78M63 42 87 78M87 42 63 78" stroke="#22303a" stroke-width="7" fill="none"/></g><path d="M33 42 57 78M57 42 33 78M63 42 87 78M87 42 63 78" stroke="#18242b" stroke-width="7" fill="none"/>'
  ]
};
const PLAIN = ['<circle cx="60" cy="60" r="52" fill="var(--accent-color)"/>', '<path d="M33 42 57 78M57 42 33 78M63 42 87 78M87 42 63 78" stroke="#fff" stroke-width="8" fill="none"/>'];
const INK = { mortal: '#2a1604', vampire: '#fff1ee', werewolf: '#4a3216', mage: '#f3d896', changeling: '#0f2a27', wraith: '#18242b' };

const point = (r, deg) => { const a = (deg - 90) * Math.PI / 180; return `${(60 + r * Math.cos(a)).toFixed(1)} ${(60 + r * Math.sin(a)).toFixed(1)}`; };
/** `total` parts of a circle, the first `done` of them lit. */
export function ringParts(done, total) {
  if (!total) return '';
  const each = 360 / total, gap = total > 1 ? Math.min(9, each / 4) : 0;
  return Array.from({ length: total }, (_, i) => {
    const from = i * each + gap / 2, to = (i + 1) * each - gap / 2 - (total === 1 ? 0.1 : 0);
    return `<path class="${i < done ? 'ring-on' : 'ring-off'}" d="M${point(56, from)}A56 56 0 ${to - from > 180 ? 1 : 0} 1 ${point(56, to)}"/>`;
  }).join('');
}
/** Every drawing gets its own colour names, so two seals on a page never borrow from each other. */
const own = (svg, id) => svg.replace(/seal-(\w+)/g, `seal-$1-${id}`);
export function sealSvg(splat, { ring = '', number = null, id = 'a' } = {}) {
  const [shape, xx] = lookOn() ? MADE_OF[splat] || MADE_OF.mortal : PLAIN;
  const mark = number === null ? xx : `<text x="60" y="${String(number).length > 1 ? 75 : 78}" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="${String(number).length > 1 ? 42 : 52}" fill="${lookOn() ? INK[splat] || INK.mortal : '#fff'}">${Number(number)}</text>`;
  return `<svg viewBox="0 0 120 120" aria-hidden="true" focusable="false">${ring}<g${ring ? ' transform="translate(13.2 13.2) scale(.78)"' : ''}>${own(shape + mark, id)}</g></svg>`;
}

/* ---------- what the ring says, always in words too ---------- */

/** { done, total, words, short, next } for the character in view; total 0 means there is nothing to show. */
function stateOf() {
  if (api.fresh()) return { done: 0, total: 0, words: '', short: '' };
  if (api.playing()) {
    const corpus = api.corpus();
    if (corpus) return { done: corpus.now, total: Math.max(10, corpus.now), words: `Corpus ${corpus.now} of ${Math.max(10, corpus.now)}`, short: '', hurt: corpus.now < 10 };
    const boxes = api.health(), hurt = boxes.filter(b => b !== 'empty').length, wound = api.wound();
    const words = !hurt ? 'Not hurt' : `${hurt} of ${boxes.length} health boxes hurt${wound.incapacitated ? ': Incapacitated' : wound.penalty < 0 ? `, ${wound.penalty} to rolls` : ''}`;
    return { done: boxes.length - hurt, total: boxes.length, words, short: '', hurt: hurt > 0 };
  }
  if (!api.hasData()) return { done: 0, total: 0, words: '', short: '' };
  const p = api.progress();
  if (!p || p.finished) return { done: 1, total: 1, words: 'Ready to play', short: '' };
  return { ...p, words: `${p.done} of ${p.total} steps done`, short: `${p.done} of ${p.total} done` };
}

/** The mark in the browser tab, in the material of the game in view. Drawn to a picture, because not every browser takes an SVG there. */
let tabFor = '';
function drawTab(splat) {
  const key = `${splat}|${look}`;
  if (key === tabFor) return;
  tabFor = key;
  const [shape, xx] = lookOn() ? MADE_OF[splat] || MADE_OF.mortal : PLAIN;
  const accent = getComputedStyle(document.body).getPropertyValue('--accent-color').trim() || '#8b0000';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="4 4 112 112">${shape}<g transform="translate(-9 -9) scale(1.15)">${xx}</g></svg>`.replaceAll('var(--accent-color)', accent);
  const img = new Image();
  img.onload = () => {
    if (key !== tabFor) return; // another game was chosen meanwhile
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    c.getContext('2d').drawImage(img, 0, 0, 64, 64);
    document.querySelector('link[rel="icon"]').href = c.toDataURL('image/png');
  };
  img.src = `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

let drawn = '', now = null;
export function drawSeal() {
  if (!api) return;
  drawTab(api.splat());
  now = stateOf();
  const key = [api.splat(), look, now.done, now.total, now.words, now.hurt].join('|');
  if (key === drawn) return;
  drawn = key;
  const b = byId('sealBtn');
  byId('sealArt').innerHTML = sealSvg(api.splat(), { ring: ringParts(now.done, now.total), id: 'bar' });
  b.classList.toggle('is-hurt', Boolean(now.hurt));
  b.setAttribute('aria-label', `Menu${now.words ? `. ${now.words}` : ''}`);
  b.title = now.words ? `Menu: ${now.words}` : 'Menu';
  byId('sealLine').textContent = now.short;
  if (!byId('sealMenu').hidden) fillMenu();
}

/** The seal beside a roll, with the number of successes on it. */
export function drawResultSeal(label) {
  const host = byId('resultSeal'), n = /\d+/.exec(label || '');
  host.hidden = !n || !lookOn();
  host.innerHTML = host.hidden ? '' : sealSvg(api.splat(), { number: Number(n[0]), id: 'roll' });
}

/* ---------- the menu ---------- */

function item(text, run, note = '') {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'dropdown-item'; b.setAttribute('role', 'menuitem');
  b.textContent = text;
  if (note) { const s = document.createElement('small'); s.textContent = note; b.append(s); }
  b.addEventListener('click', () => { open(false, false); run(); });
  return b;
}
function fillMenu() {
  const head = document.createElement('p');
  head.className = 'seal-now'; head.textContent = now.words;
  const kids = now.words && !(now.next && !api.playing()) ? [head] : [];
  if (now.next && !api.playing()) kids.push(item(`Next: ${now.next.label}`, () => api.goNext(now.next.key), now.words));
  kids.push(item('Your characters', api.characters), item('New character', api.create), item('Roll dice', api.dice),
    item(lookOn() ? 'Turn game theme off' : 'Turn game theme on', () => api.look(!lookOn())));
  byId('sealMenu').replaceChildren(...kids);
}
function open(on, focus = true) {
  const b = byId('sealBtn'), m = byId('sealMenu');
  if (on) { api.closeOthers(); drawSeal(); fillMenu(); }
  m.hidden = !on;
  b.setAttribute('aria-expanded', String(on));
  if (on) m.querySelector('button').focus({ preventScroll: true }); else if (focus) b.focus({ preventScroll: true });
}

export function initSeal(options) {
  api = options;
  setLook(lookOn(), false);
  const b = byId('sealBtn'), m = byId('sealMenu');
  b.addEventListener('click', () => open(m.hidden));
  document.addEventListener('click', (e) => { if (!m.hidden && !m.contains(e.target) && !b.contains(e.target)) open(false, false); });
  m.addEventListener('keydown', (e) => {
    const all = [...m.querySelectorAll('button')], at = all.indexOf(document.activeElement);
    const to = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: all.length - 1 }[e.key];
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); open(false); } else if (e.key === 'Tab') open(false, false);
    else if (to !== undefined) { e.preventDefault(); all[(to + all.length) % all.length].focus(); }
  });
  byId('lookToggleBtn').addEventListener('click', () => api.look(!lookOn()));
  drawSeal();
}
