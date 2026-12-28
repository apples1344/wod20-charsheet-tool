/** whats-new.js: three short lines after an update, shown once to people who already use the site. */
export const NEWS = {
  version: '1.25.0',
  lines: ['Making a character: each step can fill the rest for you.', 'Extra dots wait for the Freebies step, so none are spent by surprise.', 'Got extra XP from your Storyteller? Add it in the Freebies step.']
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
