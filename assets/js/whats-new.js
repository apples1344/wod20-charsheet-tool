/** whats-new.js: three short lines after an update, shown once to people who already use the site. */
export const NEWS = {
  version: '1.31.0',
  lines: ['Fixed: dots went missing in the steps after you switched to another game.', 'Every step has a few ideas that suit you, and says why. Hide them any time.', 'Call a Path what you like. The Technocracy can use its own names.']
};
const KEY = 'wod_sheet_news_v1';

export function initNews({ fresh }) {
  let seen = null;
  try { seen = localStorage.getItem(KEY); } catch (e) { return; }
  const done = () => { try { localStorage.setItem(KEY, NEWS.version); } catch (e) { /* shown again next time */ } };
  const bar = document.getElementById('newsTip');
  if (seen === NEWS.version || fresh) { done(); return; } // a first visit has nothing to compare with
  bar.querySelector('ul').replaceChildren(...NEWS.lines.map(t => Object.assign(document.createElement('li'), { textContent: t })));
  bar.hidden = false;
  setTimeout(done, 8000); // an update can load the page twice in a row, and the first one is gone before anybody reads it
  document.getElementById('newsTipClose').addEventListener('click', () => { bar.hidden = true; done(); });
}
