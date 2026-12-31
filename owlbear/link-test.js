/** link-test.js: the window of the connection test. It says in plain words whether a sheet window can work here. */
import { fromUs, tell, around } from './link.js';

const $ = (id) => document.getElementById(id);
const facts = new Map(); // what was found: name -> [ok, text]
let botch = null, waits = new Map(), hidden = 0, closedSeen = false;
const again = (() => { try { const r = sessionStorage.getItem('botch_test_reload'); sessionStorage.removeItem('botch_test_reload'); return r || ''; } catch (e) { return ''; } })();
const saved = (() => { try { return JSON.parse(sessionStorage.getItem('botch_test_facts') || '[]'); } catch (e) { return []; } })();
if (again) saved.forEach(([k, v]) => { if (k !== 'Finds Botch after a reload') facts.set(k, v); });

function note(name, ok, text) { facts.set(name, [ok, text]); draw(); }
const text = () => [`Botch connection test 1: ${$('verdict').textContent}`, ...[...facts].map(([k, [ok, t]]) => `${ok ? 'yes' : 'NO'} | ${k} | ${t}`), navigator.userAgent].join('\n');
function draw() {
  const link = facts.get('Botch answers');
  const put = (id, t) => { if ($(id).textContent !== t) $(id).textContent = t; }; // so a screen reader says it once
  put('verdict', !link ? 'Looking for Botch…' : (link[0] ? 'Connected' : 'Blocked'));
  $('verdict').className = link ? (link[0] ? 'result is-good' : 'result is-botch') : 'result';
  put('means', !link ? '' : (link[0] ? 'A sheet window can talk to Botch here. Two more things to try below, if you like.' : 'This window can’t reach Botch. Send the result to whoever makes Botch.'));
  $('facts').replaceChildren(...[...facts].map(([k, [ok, t]]) => { const li = document.createElement('li'), b = document.createElement('strong'); b.textContent = `${ok ? '✓' : '✕'} ${k}`; li.append(b, ` ${t}`); return li; }));
  $('more').hidden = !link?.[0];
  $('send').hidden = !link;
}

let count = 0;
/** Asks for an answer. Resolves with how long it took, or null after `ms`. */
function ask(targets, ms) {
  const n = ++count, start = performance.now();
  return new Promise((done) => {
    const t = setTimeout(() => { waits.delete(n); done(null); }, ms);
    waits.set(n, () => { clearTimeout(t); waits.delete(n); done(Math.max(1, Math.round(performance.now() - start))); });
    targets.forEach(w => tell(w, { t: 'hello', n }));
  });
}
addEventListener('message', (e) => {
  if (!fromUs(e)) return;
  if (e.data.t === 'welcome') { botch = e.source; waits.get(e.data.n)?.(); }
  if (e.data.t === 'again' && !facts.get('Finds Botch after a reload')?.[0]) { botch = e.source; start(); }
  if (e.data.t === 'ping' && hidden) {
    const late = Date.now() - Number(e.data.at), was = document.hidden;
    hidden = 0;
    note('Works while minimized', was, was ? `The message arrived after ${Math.max(0, late)} ms.` : 'The window was not hidden when the message came. Press the button, then minimize it at once.');
    $('mini').disabled = false;
    $('mini').textContent = 'Try it minimized again';
  }
});

let busy = false;
async function start() {
  if (busy) return;
  busy = true;
  let ms = null;
  for (let i = 0; i < 6 && ms === null; i++) ms = await ask([...(botch ? [botch] : []), ...around()], 1000);
  busy = false;
  if (again) { note('Finds Botch after a reload', ms !== null, ms !== null ? `It came back by itself${again === 'closed' ? ', with the panel closed' : ''}.` : 'It did not come back.'); return; }
  note('Botch answers', ms !== null, ms !== null ? `In ${ms} ms.` : (opener ? 'The window sees Owlbear, but nobody answers.' : 'Owlbear or the browser cuts the tie between the two windows.'));
}

let list = null;
try { list = JSON.parse(localStorage.getItem('wod_1to1_sheet_v3') || '{}').roster?.length || 0; } catch (e) { /* stays null */ }
note('Sees your saved characters', list !== null, list === null ? 'This browser keeps them out of reach here.' : `${list} saved in this browser${list ? '' : '. If you have some on the site in this same browser, tell me'}.`);
start();

// the panel was closed: does Botch still answer?
setInterval(async () => {
  if (closedSeen || !botch || !facts.get('Botch answers')?.[0] || (opener && !opener.closed)) return;
  closedSeen = true;
  const ms = await ask([botch], 3000);
  note('Works with the panel closed', ms !== null, ms !== null ? `In ${ms} ms.` : 'Nobody answered.');
}, 1000);
$('mini').addEventListener('click', () => { hidden = 1; tell(botch, { t: 'ping-later', ms: 8000 }); $('mini').disabled = true; $('mini').textContent = 'Minimize this window now. Come back after 10 seconds'; });
$('again').addEventListener('click', () => { try { sessionStorage.setItem('botch_test_facts', JSON.stringify([...facts])); sessionStorage.setItem('botch_test_reload', opener && !opener.closed ? 'open' : 'closed'); } catch (e) { /* then it starts over */ } location.reload(); });
addEventListener('pagehide', () => { if (botch) tell(botch, { t: 'bye' }); });
$('copy').addEventListener('click', async () => {
  $('text').value = text();
  try { await navigator.clipboard.writeText(text()); $('copy').textContent = 'Copied'; } catch (e) { $('text').hidden = false; $('text').select(); }
});
