/** avrae-ui.js: the window that takes a character to Discord: the server's one-time command, then the character's own line. */
import { avraeSheet, AVRAE_SETUP, hasAvraeCommand, setAvraeCommand } from './avrae.js';

const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
let api = null;

async function copy(text, done, fallback) {
  try { await navigator.clipboard.writeText(text); api.toast(done); return true; } catch (e) {
    fallback.hidden = false; // the browser said no: show the text, selected, to copy by hand
    fallback.value = text;
    fallback.focus();
    fallback.select();
    return false;
  }
}

const TRY = [['!wod sneak 7', 'a roll by its name'], ['!wod dex+melee 6', 'any two of your traits'], ['!wod attack', 'your attacks'], ['!wod status', 'health and points'], ['!wod help', 'everything else']];

export function openAvrae() {
  const d = document.getElementById('avraeDialog') || document.body.appendChild(el('dialog', { id: 'avraeDialog', className: 'modal-overlay no-print easy-dialog' }));
  d.setAttribute('aria-labelledby', 'avraeTitle');
  d.onclick = (e) => { if (e.target === d) d.close(); };
  const state = api.capture(), ready = api.hasData(), { text, left } = avraeSheet(state);
  const name = String(state.inputs?.[`${state.splat}_char_name`] || '').trim() || 'this character';
  const box = (label) => { const t = el('textarea', { className: 'avrae-text', readOnly: true, hidden: true, rows: 4 }); t.setAttribute('aria-label', label); return t; };
  const setupText = box('The command for your server'), sheetText = box('The line for Avrae');
  const say = el('p', { className: 'helper-note' });
  say.setAttribute('role', 'status');

  const setup = el('details', { className: 'avrae-step', open: !hasAvraeCommand() },
    el('summary', { textContent: 'Set up the server (once)' }),
    el('p', {}, 'Your server needs the free Avrae bot (', el('a', { href: 'https://avrae.io/', target: '_blank', rel: 'noopener noreferrer', textContent: 'avrae.io' }), ') and this one command, pasted into any channel. Only somebody with the role “Server Aliaser” or “Dragonspeaker” can add it. Not your server? Ask its owner, and go on below.'),
    el('button', { type: 'button', className: 'btn', textContent: 'Copy the server command', onclick: () => copy(AVRAE_SETUP, 'Copied. Paste it into your Discord server.', setupText) }), setupText,
    el('p', { className: 'helper-note', textContent: 'Just for yourself? Change !servalias to !alias. Set up before version 1.42? Do it once more: the old command can’t read characters.' }));
  const send = el('section', { className: 'avrae-step' },
    el('h4', { textContent: 'Bring your character' }),
    el('p', { textContent: ready ? 'Copy the line and paste it into Discord. Then you can roll by name.' : 'This sheet is empty. Fill in a character first.' }),
    el('button', { type: 'button', className: 'btn btn-accent', textContent: `Copy ${name}`, disabled: !ready, onclick: async () => {
      const ok = await copy(text, 'Copied. Paste it into Discord.', sheetText);
      setAvraeCommand(true); // whoever brings a character has the command
      api.changed();
      say.textContent = `${ok ? 'Copied. Now paste it into Discord.' : 'Copy the text above and paste it into Discord.'}${left.length ? ` The sheet is very full, so these stayed behind: ${left.join(', ')}.` : ''}`;
    } }), sheetText, say,
    el('p', { className: 'helper-note', textContent: 'Changed something here later? Copy it again: Avrae keeps the last copy, and health and points start from what this sheet says.' }));
  const list = el('section', { className: 'avrae-step' }, el('h4', { textContent: 'Then type' }),
    el('ul', { className: 'avrae-try' }, ...TRY.map(([c, t]) => el('li', {}, el('code', { textContent: c }), ` ${t}`))));

  d.replaceChildren(el('div', { className: 'modal-content card-box easy-box' },
    el('h3', { id: 'avraeTitle', textContent: 'Roll in Discord with Avrae' }), setup, send, list,
    el('p', { className: 'helper-note', textContent: 'Avrae is a separate Discord bot and stores what you paste. The line holds the name, dots, specialties, points, health, attacks and saved rolls: no history, notes or picture.' }),
    el('div', { className: 'card-foot' }, el('button', { type: 'button', className: 'btn', textContent: 'Close', onclick: () => d.close() }))));
  if (!d.open) d.showModal();
}

export function initAvrae(options) {
  api = options;
  document.getElementById('avraeBtn').addEventListener('click', openAvrae);
}
