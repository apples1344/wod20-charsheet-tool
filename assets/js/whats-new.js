/** whats-new.js: three short lines after an update, shown once to people who already use the site. */
export const NEWS = {
  version: '1.29.0',
  lines: ['Rules you break now say so, with the page. Your Storyteller can allow them.', 'Sorcerers: pick a practice, count a spell’s cost, buy Hellfire effects.', 'Specialties are one or two plain words, with two examples for every trait.']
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
