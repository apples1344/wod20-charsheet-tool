/** about.js: settings, a short help, and who made this. */
import { el, button, show, dress, gameNow, forgetAll, toast } from './panel.js';
import { settings, save } from './message.js';

export const VERSION = '1.5.0';
const link = (href, textContent) => el('a', { href, target: '_blank', rel: 'noopener noreferrer', textContent });

export function drawSettings(host, { again, role }) {
  const s = settings();
  const put = (change) => { save('settings', { ...settings(), ...change }); };
  const tick = (key, text, note, after) => el('label', { className: 'tick' }, el('input', { type: 'checkbox', checked: s[key], onchange: (e) => { put({ [key]: e.target.checked }); after?.(); } }), el('span', {}, text, el('small', { textContent: note })));
  /** Pictures to choose from: one group of radio buttons, so the arrow keys work too. */
  const pictures = (name, title, list, pic, done) => el('fieldset', { className: 'pics' }, el('legend', { textContent: title }), el('div', {}, ...list.map(([value, text]) => el('label', {},
    el('input', { type: 'radio', name, value, checked: s[name] === value, onchange: () => { put({ [name]: value }); done?.(); } }), el('span', {}, pic(value), text)))));
  const die = (v) => { const p = el('i', { className: 'die-pic' }); p.dataset.pic = v === 'match' ? gameNow() : v; return p; };
  const look = (v) => { const p = el('i', { className: 'look-pic' }, el('b')); p.dataset.pic = v === 'match' ? gameNow() : v; return p; };
  const forget = () => {
    const box = el('div', { className: 'person' });
    const usual = () => box.replaceChildren(button('Delete everything Botch keeps here', () => { box.replaceChildren(el('span', { className: 'sure', textContent: 'Characters, log and settings?' }), button('Yes', () => { forgetAll(); toast('All gone from this browser.'); show('Roll'); }, 'danger'), button('No', usual)); }, 'wide'));
    usual();
    return box;
  };
  const games = [['mortal', 'Human'], ['vampire', 'Vampire'], ['werewolf', 'Werewolf'], ['mage', 'Mage'], ['changeling', 'Changeling'], ['wraith', 'Wraith']];
  host.replaceChildren(el('div', { className: 'view-head' }, button('← Back', () => show('Roll')), el('h1', { textContent: 'Settings and help' })),
    el('section', { className: 'card' }, el('h2', { textContent: 'On this device' }),
      tick('dice', 'Throw dice over the map', 'yours and everyone else’s. Off: a short message instead', again), tick('sound', 'Sound of the dice', ''), tick('fast', 'Quick dice', 'less rolling, more playing')),
    el('section', { className: 'card' }, pictures('design', 'My dice', [['match', 'Match'], ...games, ['neutral', 'Plain']], die), pictures('theme', 'Theme', [['match', 'Match'], ...games, ['plain', 'Plain']], look, dress),
      el('p', { className: 'small', textContent: 'Match follows the game of your character. Everybody sees your dice; only you see your theme.' })),
    el('details', { className: 'card' }, el('summary', { textContent: 'How rolls work' }), el('ol', {},
      ...['Add your dots. That is how many dice you roll.', 'The Storyteller sets a difficulty from 2 to 10. Usually 6.', 'Each die at or above it is a success.', 'Each 1 takes one success away.', 'Nothing succeeded and a 1 shows? A botch.'].map(textContent => el('li', { textContent }))),
      el('p', { textContent: 'Willpower: one point, one success that no 1 can take away. Specialty: each 10 counts as two. Wounds take dice away from actions, not from soak.' }),
      el('p', { className: 'small', textContent: 'V20 p.246-253, W20 p.232-238, M20 p.386-395, C20 p.241-248. This is a short summary in our own words: your book and your Storyteller have the last word. The Wraith book was not checked, so it has no ready difficulties or soak.' })),
    el('details', { className: 'card' }, el('summary', { textContent: 'Fights and the turn order' }), el('ul', {},
      ...[...(role === 'GM' ? ['Press “Fight”, tick who is there, add the others and call for initiative. Then you only press Next.', 'Press the text on the strip: there you can move, change, hide or remove anybody, and undo.', 'Tap one of your own people for attack, dodge, damage, soak and health. After an attack, Damage has the extra successes in it; take dice off for a dodge. Only you see these rolls, unless you tick the box, and only you see their health.', 'Ordinary people soak only bashing damage (V20 p.273).'] : []), 'When the Storyteller calls for initiative, a strip over the map asks you to roll. On your turn, say what you do, roll it, and press Done.', 'Press the text on the strip for the whole order with its numbers, and for a bonus before you roll. The line on the right makes the strip small; press it to have it back.', 'Delaying: say so and press Done. Act later that turn, whenever you choose. Extra actions come at the end of the turn.', 'With equal numbers the higher Dexterity + Wits goes first; if that is equal too, you act together.'].map(textContent => el('li', { textContent }))),
      el('p', { className: 'small', textContent: 'V20 p.271-272, W20 p.267-269, M20 p.399-400, C20 p.275-276.' })),
    el('details', { className: 'card' }, el('summary', { textContent: 'Your sheet beside the map' }), el('ul', {},
      ...['“Open my sheet” opens your sheet in a small window. Whatever you mark there counts here at once, and the other way round.', 'You can minimize it or close Botch: they stay connected. Close the sheet and Botch goes on with what it knew last.', 'Dots and XP are only changed on the sheet.', 'It works when the room and the sheet are open in the same browser on the same device. On a phone, or with a sheet on another device, copy the character’s line instead.'].map(textContent => el('li', { textContent })))),
    el('details', { className: 'card' }, el('summary', { textContent: role === 'GM' ? 'For the Storyteller' : 'Who can see what' }), el('ul', {},
      ...(role === 'GM' ? ['Your players need to install nothing: they find the same button in this room.', 'Add your cast under the name at the top. The same character can’t be there twice, so number your guards.', 'Choose “Only me” and nobody is told that you rolled.', 'More options has “Against”, which rolls both sides at once.'] : []).map(textContent => el('li', { textContent })),
      ...['“Storyteller” locks the roll, so only a Storyteller’s browser can open it. The others are told that you rolled, not what.', '“Only me” stays on your device.', 'Dice are rolled in the browser of whoever rolls. Like any dice at home, that takes a little trust.'].map(textContent => el('li', { textContent })))),
    el('section', { className: 'card about' }, el('h2', { textContent: `Botch ${VERSION}` }),
      el('p', {}, link('https://www.paradoxinteractive.com/games/world-of-darkness/community/dark-pack-agreement', ''), 'Portions of the materials are the copyrights and trademarks of Paradox Interactive AB, and are used with permission. All rights reserved. For more information please visit ', link('https://worldofdarkness.com', 'worldofdarkness.com'), '.'),
      el('p', { textContent: 'This is an unofficial fan creation and not official World of Darkness material. It is not affiliated with or endorsed by Paradox Interactive or Owlbear Rodeo. Free to use; no part of this tool is sold.' }),
      el('h2', { textContent: 'Privacy' }), el('p', { textContent: 'No accounts, analytics, ads or cookies, and nothing is loaded from other websites. Your characters, settings and the log stay in this browser, and so does everything your sheet’s window and Botch tell each other. A roll you show goes to your room through Owlbear Rodeo: your name there, the character’s name, the traits rolled and the dice. Rolls for the Storyteller are locked first. During a fight the turn order is kept in the room: names, initiative and whose turn it is, without anybody the Storyteller hides; it is wiped when the fight ends. Logs of rooms unused for 30 days are deleted. The web host keeps standard access logs, and Owlbear Rodeo has its own privacy policy.' }),
      forget(),
      el('p', {}, 'By apples1344. A sheet that works with it: ', link('https://wod20-charsheet-tool.vercel.app/', 'WoD20 Sheet'), '. ', link('https://github.com/apples1344/wod20-charsheet-tool', 'Source code'), '. Questions: theapples1344@gmail.com')));
  const logo = host.querySelector('.about a');
  logo.append(el('img', { src: '../assets/img/dark_pack_logo.png', alt: 'World of Darkness Dark Pack Logo', className: 'pack' }));
}
