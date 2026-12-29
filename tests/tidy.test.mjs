import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (f) => fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const html = read('index.html'), pages = html + fs.readdirSync(new URL('../', import.meta.url)).filter(f => f.endsWith('.html') && f !== 'index.html').map(read).join(''), js = fs.readdirSync(new URL('../assets/js/', import.meta.url)).filter(f => f.endsWith('.js'));
const all = js.map(f => read(`assets/js/${f}`)).join('\n');

test('every control the scripts reach by id is on the page, or is made by a script', () => {
  const ids = new Set([...pages.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]));
  const made = (id) => new RegExp(`id\\s*[:=]\\s*['"\`]${id}['"\`]|id=["']${id}["']`).test(all);
  const lost = [...new Set([...all.matchAll(/(?:byId|getElementById)\('([A-Za-z][\w-]*)'\)(?!\?)/g)].map(m => m[1]))].filter(id => !ids.has(id) && !made(id));
  assert.deepEqual(lost, []);
});
test('no id is used twice', () => {
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(ids.filter((x, i) => ids.indexOf(x) !== i), []);
});
test('every button on the page has words or a label', () => {
  const bare = [...html.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)].filter(([, a, inner]) => !/aria-label|title=|id="step(Where|Next)"|data-act="raise"/.test(a) && !inner.replace(/<svg[\s\S]*?<\/svg>|<[^>]+>/g, '').trim());
  assert.deepEqual(bare.map(m => m[0].slice(0, 90)), []);
});
test('the Dark Pack notice stays complete', () => {
  assert.match(html, /Portions of the materials are the copyrights and trademarks of Paradox Interactive AB, and are used with permission\. All rights reserved\./);
  assert.match(html, /dark[-_ ]?pack/i);
});
test('a consor who placed every Background without a Mentor still gets one, and no extra dots', async () => {
  const { finishAll } = await import('../assets/js/finish.js');
  const st = { splat: 'mortal', inputs: { mortal_char_type: 'Consor', mortal_adv_1_0_name: 'Blessing', mortal_adv_1_1_name: 'Contacts' }, dots: { mortal_adv_1_0_dots: 3, mortal_adv_1_1_dots: 2 } };
  const { state } = finishAll(st, { traits: () => [], freebies: false });
  const rows = Object.keys(state.inputs).filter(k => /^mortal_adv_1_\d+_name$/.test(k) && state.inputs[k]).map(k => [state.inputs[k], state.dots[k.replace('_name', '_dots')] || 0]);
  assert.ok(rows.some(([n, d]) => n === 'Mentor' && d === 1), JSON.stringify(rows));
  assert.equal(rows.reduce((s, [, d]) => s + d, 0), 5);
});
test('"Do this step for me" also gets past a broken rule, and never hangs', async () => {
  const { fillOrMend } = await import('../assets/js/finish.js'), { courseGaps } = await import('../assets/js/course.js'), { computeCreation } = await import('../assets/js/creation.js');
  const named = (st) => Object.keys(st.dots).map(id => ({ id, name: st.inputs[id.replace(/_dots$/, '_name')] || id.split('_').slice(3).join(' '), val: st.dots[id] }));
  const fomor = { splat: 'mortal', inputs: { mortal_char_type: 'Fomor', mortal_adv_0_0_name: 'Regeneration', mortal_adv_0_1_name: 'Hazardous Heave', mortal_adv_0_2_name: 'Armored Skin' }, dots: { mortal_adv_0_0_dots: 1, mortal_adv_0_1_dots: 1, mortal_adv_0_2_dots: 1 } };
  const mage = { splat: 'mage', inputs: { mage_char_affiliation: 'Verbena' }, dots: { mage_arete_dots: 1, mage_adv_0_life: 3, mage_adv_0_prime: 3 } };
  for (const st of [fomor, mage]) for (let i = 0; i < 20; i += 1) {
    const out = fillOrMend(st, 'powers', { traits: named(st) }).state;
    assert.ok(!(courseGaps(out, computeCreation(out)).powers || []).some(t => /needs|above/.test(t)), JSON.stringify(courseGaps(out, computeCreation(out)).powers));
  }
});
test('concept ideas are titles of one to three words, and the site knows every job in them', async () => {
  const { ideasFor, deathIdeas } = await import('../assets/js/starters.js'), { jobOf } = await import('../assets/js/suggest.js'), { QUICK_ROLES } = await import('../assets/js/quickstart.js');
  const { example } = await import('../assets/js/words.js');
  const title = (s) => assert.ok(/^\p{Lu}/u.test(s) && s.split(' ').length <= 3 && s.length <= 26, s);
  const all = QUICK_ROLES.flatMap(r => ideasFor(r.key).map(s => [s, r.key]));
  all.forEach(([s, role]) => { title(s); assert.equal(jobOf({ splat: 'mortal', inputs: { mortal_char_concept: s }, dots: {} })?.role, role, s); });
  assert.equal(new Set(all.map(([s]) => s)).size, all.length);
  assert.ok(ideasFor('').length >= 6);
  deathIdeas().forEach(title);
  ['mortal', 'vampire', 'werewolf', 'mage', 'changeling', 'wraith'].forEach(sp => title(example(sp)));
});
