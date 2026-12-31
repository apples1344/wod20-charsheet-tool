/**
 * owlbear-ui.js: the window that takes a character to the dice roller for Owlbear Rodeo (the owlbear folder), and the
 * reminder to copy it again after a change. What is copied is the same line as for Discord: nothing private in it.
 */
import { avraeSheet } from './avrae.js';

const KEY = 'wod_sheet_owlbear_v1'; // { character id: what was copied last, as a short sum }
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
let api = null, later = '', told = false;

const lineOf = (state) => avraeSheet(state, { most: Infinity }).text.replace(/^!wod load /, '');
/** Dots, attacks and rolls count as a change. Health, form and points don't: those move all evening. */
export function owlbearMark(state) {
  const f = lineOf(state).split('|');
  const s = [f[1], f[2], f[3], f[5], f[6], f[7].split(',').filter(x => !/^(hurt|form)=/.test(x)).join(',')].join('|');
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return `${s.length}.${(h >>> 0).toString(36)}`;
}
const marks = () => { try { const m = JSON.parse(localStorage.getItem(KEY) || '{}'); return m && typeof m === 'object' ? m : {}; } catch (e) { return {}; } };

/** Shows the reminder when this character was copied before and is different now. */
export function checkOwlbear(slot) {
  const bar = document.getElementById('owlbearBar');
  if (!bar) return;
  const was = slot && marks()[slot.id], now = was ? owlbearMark({ ...slot.state, savedRolls: slot.rolls || [] }) : '';
  bar.hidden = !was || was === now || later === `${slot.id}${now}`;
  if (!bar.hidden && !told && api) { // once a visit, after any other message: the bar itself may be out of sight
    told = true;
    setTimeout(() => { if (!bar.hidden) api.toast('Changed. Copy it to Owlbear Rodeo again when you are done.'); }, 2800);
  }
  bar.dataset.now = slot && now ? `${slot.id}${now}` : '';
}

async function copy(text, done, box) {
  try { await navigator.clipboard.writeText(text); api.toast(done); return true; } catch (e) {
    box.hidden = false; // the browser said no: show the text, selected, to copy by hand
    box.value = text;
    box.focus();
    box.select();
    return false;
  }
}
function copied(state) {
  const id = api.slotId(), ids = new Set(api.slotIds()), m = Object.fromEntries(Object.entries(marks()).filter(([k]) => ids.has(k)));
  if (!id) return;
  m[id] = owlbearMark(state);
  try { localStorage.setItem(KEY, JSON.stringify(m)); } catch (e) { /* no reminder, then */ }
  document.getElementById('owlbearBar').hidden = true;
}

export function openOwlbear() {
  const d = document.getElementById('owlbearDialog') || document.body.appendChild(el('dialog', { id: 'owlbearDialog', className: 'modal-overlay no-print easy-dialog' }));
  d.setAttribute('aria-labelledby', 'owlbearTitle');
  d.onclick = (e) => { if (e.target === d) d.close(); };
  const state = api.capture(), ready = api.hasData(), name = String(state.inputs?.[`${state.splat}_char_name`] || '').trim() || 'this character';
  const box = (label) => { const t = el('textarea', { className: 'avrae-text', readOnly: true, hidden: true, rows: 3 }); t.setAttribute('aria-label', label); return t; };
  const linkText = box('The install link'), sheetText = box('The line for the dice roller');
  const say = el('p', { className: 'helper-note' });
  say.setAttribute('role', 'status');
  const link = `${api.site()}owlbear/manifest.json`;
  const room = el('details', { className: 'avrae-step', open: false },
    el('summary', { textContent: 'Set up the room (once, by the Storyteller)' }),
    el('p', { textContent: 'It adds a dice roller for these games to your Owlbear Rodeo room. Your players need to install nothing.' }),
    el('ol', { className: 'owl-steps' }, el('li', {}, 'Copy the link: ', el('button', { type: 'button', className: 'btn', textContent: 'Copy the link', onclick: () => copy(link, 'Copied. Paste it in Owlbear Rodeo.', linkText) }), linkText),
      el('li', {}, 'In ', el('a', { href: 'https://www.owlbear.rodeo/', target: '_blank', rel: 'noopener noreferrer', textContent: 'Owlbear Rodeo' }), ', open your profile, find Extensions and choose Add Custom Extension. Paste the link there.'),
      el('li', { textContent: 'In your room, open Extensions and switch on Botch. That is the name of the dice roller.' })));
  const bring = el('section', { className: 'avrae-step' }, el('h4', { textContent: 'Play with your sheet' }),
    el('p', { textContent: 'In the room, open Botch at the top left and press “Open my sheet”. Your sheet opens beside the map and stays connected: damage, points and rolls count in both.' })),
  copyPart = el('details', { className: 'avrae-step', open: ready && Object.keys(marks()).length > 0 }, el('summary', { textContent: 'On a phone, or with the room on another device' }),
    el('p', { textContent: ready ? 'Copy the line. In the room, open Botch, press the name at its top, paste, and press Add.' : 'This sheet is empty. Fill in a character first.' }),
    el('button', { type: 'button', className: 'btn btn-accent', textContent: `Copy ${name}`, disabled: !ready, onclick: async () => {
      const ok = await copy(lineOf(state), 'Copied. Paste it into Botch.', sheetText);
      copied(state);
      say.textContent = ok ? 'Copied. Now paste it into Botch.' : 'Copy the text above and paste it into Botch.';
    } }), sheetText, say,
    el('p', { className: 'helper-note', textContent: 'Spent XP or changed a dot later? Copy it again. This page reminds you.' }));
  d.replaceChildren(el('div', { className: 'modal-content card-box easy-box' }, el('h3', { id: 'owlbearTitle', textContent: 'Roll in Owlbear Rodeo' }), room, bring, copyPart,
    el('p', { className: 'helper-note', textContent: 'The line holds the name, dots, specialties, points, health, attacks and saved rolls: no history, notes or picture. Rolls you show go to your room through Owlbear Rodeo, a separate website that is not connected to this one.' }),
    el('div', { className: 'card-foot' }, el('button', { type: 'button', className: 'btn', textContent: 'Close', onclick: () => d.close() }))));
  if (!d.open) d.showModal();
}

/** @param {{ capture:Function, hasData:Function, toast:Function, site:Function, slotId:Function, slotIds:Function }} options */
export function initOwlbear(options) {
  api = options;
  document.getElementById('owlbearBtn').addEventListener('click', openOwlbear);
  document.getElementById('owlbearAgainBtn').addEventListener('click', openOwlbear);
  document.getElementById('owlbearLaterBtn').addEventListener('click', () => { const bar = document.getElementById('owlbearBar'); later = bar.dataset.now; bar.hidden = true; });
}
