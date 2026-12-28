/** whats-new.js: three short lines after an update, shown once to people who already use the site. */
export const NEWS = {
  version: '1.32.0',
  lines: ['Eight new kinds of human, from Ghoul and Kinfolk to Kinain and Consor.', '"Suits you" now looks at who you are, not only at your type, in every game.', 'Sorcerers say who taught them before they place dots.']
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
