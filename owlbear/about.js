/** about.js: settings, a short help, and who made this. */
import { el, button, show } from './panel.js';
import { settings, save } from './message.js';
import { DESIGNS } from '../assets/js/dice-designs.js';

export const VERSION = '1.1.0';
const link = (href, textContent) => el('a', { href, target: '_blank', rel: 'noopener noreferrer', textContent });

/** A first test for the sheet window that is planned: can a window beside the map talk to Botch? */
function tryWindow(say) {
  const w = window.open('/owlbear/link-test.html', 'botchLinkTest', 'popup,width=420,height=720');
  say.hidden = false;
  say.textContent = w ? 'A window opened. It says “Connected” or “Blocked”.' : 'Blocked: no window could open. Allow pop-ups for Owlbear Rodeo in this browser and try again. If it still says this, tell me.';
}

export function drawSettings(host, { again, role }) {
  const s = settings();
  const put = (change) => { save('settings', { ...settings(), ...change }); };
  const tick = (key, text, note, after) => el('label', { className: 'tick' }, el('input', { type: 'checkbox', checked: s[key], onchange: (e) => { put({ [key]: e.target.checked }); after?.(); } }), el('span', {}, text, el('small', { textContent: note })));
  const design = el('select', { onchange: () => put({ design: design.value }) }, el('option', { value: 'match', textContent: 'Match my character’s game' }), ...Object.entries(DESIGNS).map(([value, d]) => el('option', { value, textContent: d.name })));
  design.value = s.design;
  const said = el('p', { className: 'advice', hidden: true });
  said.setAttribute('role', 'status');
  host.replaceChildren(el('div', { className: 'view-head' }, button('← Back', () => show('Roll')), el('h1', { textContent: 'Settings and help' })),
    el('section', { className: 'card' }, el('h2', { textContent: 'On this device' }),
      tick('dice', 'Throw dice over the map', 'yours and everyone else’s. Off: a short message instead', again), tick('sound', 'Sound of the dice', ''), tick('fast', 'Quick dice', 'less rolling, more playing'),
      el('label', {}, 'My dice look like', design)),
    el('section', { className: 'card' }, el('h2', { textContent: 'Connection test' }), el('p', { className: 'small', textContent: 'For a coming feature: your sheet in a small window beside the map, always up to date. This checks whether your browser allows it.' }), button('Test the connection', () => tryWindow(said), 'wide'), said),
    el('details', { className: 'card' }, el('summary', { textContent: 'How rolls work' }), el('ol', {},
      ...['Add your dots. That is how many dice you roll.', 'The Storyteller sets a difficulty from 2 to 10. Usually 6.', 'Each die at or above it is a success.', 'Each 1 takes one success away.', 'Nothing succeeded and a 1 shows? A botch.'].map(textContent => el('li', { textContent }))),
      el('p', { textContent: 'Willpower: one point, one success that no 1 can take away. Specialty: each 10 counts as two. Wounds take dice away from actions, not from soak.' }),
      el('p', { className: 'small', textContent: 'V20 p.246-253, W20 p.232-238, M20 p.386-395, C20 p.241-248. This is a short summary in our own words: your book and your Storyteller have the last word. The Wraith book was not checked, so it has no ready difficulties or soak.' })),
    el('details', { className: 'card' }, el('summary', { textContent: role === 'GM' ? 'For the Storyteller' : 'Who can see what' }), el('ul', {},
      ...(role === 'GM' ? ['Your players need to install nothing: they find the same button in this room.', 'Add your cast under the name at the top. The same character can’t be there twice, so number your guards.', 'Choose “Only me” and nobody is told that you rolled.', 'More options has “Against”, which rolls both sides at once.'] : []).map(textContent => el('li', { textContent })),
      ...['“Storyteller” locks the roll, so only a Storyteller’s browser can open it. The others are told that you rolled, not what.', '“Only me” stays on your device.', 'Dice are rolled in the browser of whoever rolls. Like any dice at home, that takes a little trust.'].map(textContent => el('li', { textContent })))),
    el('section', { className: 'card about' }, el('h2', { textContent: `Botch ${VERSION}` }),
      el('p', {}, link('https://www.paradoxinteractive.com/games/world-of-darkness/community/dark-pack-agreement', ''), 'Portions of the materials are the copyrights and trademarks of Paradox Interactive AB, and are used with permission. All rights reserved. For more information please visit ', link('https://worldofdarkness.com', 'worldofdarkness.com'), '.'),
      el('p', { textContent: 'This is an unofficial fan creation and not official World of Darkness material. It is not affiliated with or endorsed by Paradox Interactive or Owlbear Rodeo. Free to use; no part of this tool is sold.' }),
      el('p', { textContent: 'Privacy: no accounts, analytics or cookies. Your characters stay in this browser. A roll you show goes to your room through Owlbear Rodeo: names, dots and dice. The web host keeps standard access logs.' }),
      el('p', {}, 'By apples1344. A sheet that works with it: ', link('https://wod20-charsheet-tool.vercel.app/', 'WoD20 Sheet'), '. ', link('https://github.com/apples1344/wod20-charsheet-tool', 'Source code'), '. Questions: theapples1344@gmail.com')));
  const logo = host.querySelector('.about a');
  logo.append(el('img', { src: '../assets/img/dark_pack_logo.png', alt: 'World of Darkness Dark Pack Logo', className: 'pack' }));
}
