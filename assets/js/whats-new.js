/** whats-new.js: three short lines after an update, shown once to people who already use the site. */
export const NEWS = {
  version: '1.27.0',
  lines: ['Making a character is now a conversation: one question at a time.', 'Every clan, tribe, kith, power and Background has a plain line.', 'It ends with your character on one page, and advice before you play.']
};
const KEY = 'wod_sheet_news_v1';

export function initNews({ fresh }) {
  let seen = null;
  try { seen = localStorage.getItem(KEY); localStorage.setItem(KEY, NEWS.version); } catch (e) { return; }
  const bar = document.getElementById('newsTip');
  if (seen === NEWS.version || fresh) return; // a first visit has nothing to compare with
  bar.querySelector('ul').replaceChildren(...NEWS.lines.map(t => Object.assign(document.createElement('li'), { textContent: t })));
  bar.hidden = false;
  document.getElementById('newsTipClose').addEventListener('click', () => { bar.hidden = true; });
}
