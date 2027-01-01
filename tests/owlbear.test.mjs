import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { avraeSheet } from '../assets/js/avrae.js';
import { SAMPLE_CHARACTERS } from '../assets/js/sampleCharacters.js';
import { resolveRoll } from '../assets/js/dice.js';
import { tidy, throwFor, settle, judge, odds } from '../owlbear/dice-rules.js';
import * as C from '../owlbear/character.js';
globalThis.location ??= { search: '' };
const M = await import('../owlbear/message.js');
const { readRef } = await (async () => { globalThis.addEventListener ??= () => {}; return import('../owlbear/obr.js'); })();

const at = (f) => new URL(`../owlbear/${f}`, import.meta.url);
const line = (s) => avraeSheet(s, { most: Infinity }).text;
const seq = (l) => { let i = 0; return () => l[i++]; };

test('the panel counts dice the way the sheet does', () => {
  for (let i = 0; i < 20000; i++) {
    const pool = 1 + Math.floor(Math.random() * 14), d = 2 + Math.floor(Math.random() * 9), o = { spec: Math.random() < 0.4, wp: Math.random() < 0.3, safe: Math.random() < 0.3 };
    const dice = Array.from({ length: pool }, () => 1 + Math.floor(Math.random() * 10));
    const site = resolveRoll({ pool, difficulty: d, specialty: o.spec, willpower: o.wp, noBotch: o.safe, rng: seq([...dice]) });
    const r = tidy({ n: pool, d, ...o }), mine = settle(r, [dice]);
    assert.equal(mine.botch, site.isBotch, JSON.stringify({ dice, d, o }));
    assert.equal(mine.net, Math.max(0, site.netSuccesses), JSON.stringify({ dice, d, o }));
  }
});

test('long tasks, contests, plain dice and initiative', () => {
  const long = tidy({ n: 3, d: 6, times: 3, need: 4 });
  assert.equal(settle(long, [[6, 7, 2], [1, 3, 4], [8, 9, 9]]).title, '3 of 4, 1 short', 'a botch wipes out what came before');
  assert.equal(settle(long, [[6, 7, 2], [6, 3, 4], [8, 2, 2]]).title, 'Done: 4 of 4');
  const vs = tidy({ n: 2, d: 6, vs: [2, 7] });
  assert.equal(settle(vs, [[6, 7]], [6, 7]).title, 'Wins by 1');
  assert.equal(settle(vs, [[6, 2]], [8, 7]).title, 'Loses by 1');
  assert.equal(settle(vs, [[6, 2]], [8, 2]).title, 'A tie');
  assert.equal(settle(tidy({ n: 3, d: 0 }), [[1, 4, 10]]).lines[0], 'Total 15');
  assert.equal(settle(tidy({ init: true, plus: 5 }), [[4]]).title, 'Initiative 9');
  assert.deepEqual(judge([10, 10, 1], 6, { spec: true, sure: 1 }), { hit: 2, ten: 2, off: 1, net: 4, botch: false });
});

test('the odds are right', () => {
  for (const [n, d] of [[1, 6], [2, 6], [3, 9], [3, 10], [4, 2]]) {
    let win = 0, botch = 0; const all = 10 ** n;
    for (let i = 0; i < all; i++) { const j = judge(Array.from({ length: n }, (_, k) => Math.floor(i / 10 ** k) % 10 + 1), d); if (j.net > 0) win++; if (j.botch) botch++; }
    assert.deepEqual(odds(n, d), { win: Math.round(100 * win / all), botch: Math.round(100 * botch / all) }, `${n} at ${d}`);
  }
});

test('every sample comes in whole and every ready roll of it can be thrown', () => {
  for (const [k, s] of Object.entries(SAMPLE_CHARACTERS)) {
    const { sheet, error } = C.readLine(line(s));
    assert.ok(sheet, `${k}: ${error}`);
    for (const a of Object.keys(C.ATTR)) assert.equal(sheet.traits.get(a).dots, s.dots[`${s.splat}_attr_${a}`] || 0, `${k} ${a}`);
    for (const form of sheet.game === 'w' ? C.FORMS : ['homid']) {
      const play = { wound: 2, form, nightmare: 3 };
      for (const x of C.readyRolls(sheet, play)) {
        const sp = x.special && C.specials(sheet).find(q => q.id === x.special);
        const roll = sp ? sp.make(Object.fromEntries(sp.ask(play).map(f => [f.name, f.value])), play) : x.roll, c = C.count(sheet, roll, play);
        assert.ok(Number.isInteger(c.n) && c.n >= 0, `${k} ${x.name}`);
        if (roll.kind) assert.equal(C.cleanKind(roll.kind), roll.kind, `${k} ${x.name}`);
        const r = tidy({ n: c.n, d: roll.d, safe: roll.safe, init: roll.init, plus: c.n, nm: c.nm }), t = throwFor(r), res = settle(r, t.dice, t.vs);
        assert.ok(!/undefined|NaN|null/.test(res.title + C.meaning(roll.kind || '', res, r) + C.sumText(c.parts) + (roll.advice || '')), `${k} ${x.name}`);
        assert.ok(M.cleanRoll({ v: 1, id: 'abcdefgh', r, ...t, title: x.name, kind: roll.kind }), `${k} ${x.name}`);
      }
    }
  }
});

test('the numbers of the books', () => {
  const v = C.readLine('1|v|Test|str=3,dex=2,sta=3,wit=2,per=2,Brawl=2,Self-Control=4,Courage=3,Conscience=2,Humanity=3,Potence=2,Celerity=1,Auspex=2|blood=2/10|Knife~dex+Melee~6~S1L|| soak=4/4/1'.replace('| soak', '|soak')).sheet;
  const make = (s, id, vals = {}, play = {}) => { const sp = C.specials(s).find(x => x.id === id), r = sp.make({ ...Object.fromEntries(sp.ask(play).map(f => [f.name, f.value])), ...vals }, play); return [C.count(s, r, play).n, r.d, r]; };
  assert.deepEqual(make(v, 'frenzy').slice(0, 2), [2, 6], 'no more dice than Blood');
  assert.equal(make(v, 'init', {}, { wound: 4 })[0], 3, 'Dexterity + Wits + Celerity, less 2 for wounds');
  assert.equal(make(v, 'soak', { type: 'aggravated' }, { wound: 6 })[0], 1, 'wounds do not touch soak');
  assert.equal(C.count(v, { traits: ['str', 'brawl'] }).n, 7, 'Potence counts');
  assert.equal(C.count(v, { traits: ['str', 'brawl'], blood: false }).n, 5);
  assert.equal(C.count(v, C.hurtRoll(v, 'Knife', v.attacks[0].damage, 3)).n, 3 + 2 + 1 + 2);
  const w = C.readLine('1|w|Wolf|str=2,dex=3,sta=2,man=3,Primal-Urge=2,Brawl=3,Rage=4,Gnosis=3|rage=2/0|||breed=homid,auspice=full,rank=3').sheet;
  assert.equal(C.count(w, { traits: ['str'] }, { form: 'crinos' }).n, 6);
  assert.equal(C.count(w, { traits: ['man'] }, { form: 'crinos' }).n, 0);
  assert.deepEqual(make(w, 'rage', { moon: 'full' }).slice(0, 2), [4, 4], 'one easier under your moon, one harder at Rank 3');
  assert.equal(make(w, 'soak', { type: 'lethal' })[2].blocked !== '', true, 'a homid in Homid form');
  assert.equal(make(w, 'soak', { type: 'lethal' }, { form: 'crinos' })[0], 5);
  assert.equal(C.readyRolls(w, { form: 'homid' }).find(x => x.name === 'Claw').off, 'Not in Homid form');
  assert.equal(C.readyRolls(w, { form: 'hispo' }).find(x => x.name === 'Bite').roll.damage.dice, 2);
  const m = C.readLine('1|m|Mage|int=3,Arete=3,Willpower=5|paradox=4/20,wp=5/5|||soak=2/0/0').sheet;
  assert.deepEqual(make(m, 'cast', { how: 'w', ball: 5, help: 1 }).slice(0, 2), [3, 10]);
  assert.match(make(m, 'cast', { how: 'w', ball: 5, help: 1 })[2].kind, /\|1$/, 'one past 10 needs one more');
  const c = C.readLine('1|c|Pooka|cha=3,Wayfare=2,Actor=1,Fae=3,Glamour=5|nightmare=2/0|||soak=2/0/0').sheet, cant = C.count(c, C.specials(c).find(x => x.id === 'cantrip').make({ art: 'wayfare', realm: 'fae' }, {}), { nightmare: 2, wound: 5 });
  assert.deepEqual([cant.n, cant.nm], [5, 2]);
});

test('broken and hostile text is turned away', () => {
  for (const t of ['', 'hello', '1|v|x', '2|v|A|str=1||||', '1|x|A|str=1||||', '1|v|A|||||', '1|v|A|str=99999||||', '{"a":1}', 'x'.repeat(30000)]) assert.ok(C.readLine(t).error, t.slice(0, 30));
  const s = C.readLine('1|v|<img src=x onerror=alert(1)>|str=3,__proto__=5,constructor=2|blood=1/1|A~dex+__proto__~6~S1L|B~str+constructor~0~6|soak=1/1/1').sheet;
  assert.equal(({}).dots, undefined);
  assert.ok(C.readyRolls(s, {}).length > 20);
  const ok = { v: 1, id: 'abcdefgh', r: { n: 2, d: 6 }, dice: [[3, 4]] };
  assert.ok(M.cleanRoll(ok));
  for (const bad of [null, 5, { ...ok, dice: [[3, 11]] }, { ...ok, dice: [[3]] }, { ...ok, dice: 'x' }, { ...ok, id: '<b>' }, { ...ok, r: null }, { ...ok, v: 2 }, { ...ok, dice: [[3, '4']] }]) assert.equal(M.cleanRoll(bad), null);
  const odd = M.cleanRoll({ ...ok, title: 'x'.repeat(5000), who: { a: 1 }, kind: 'shift|<b>|1', design: '__proto__' });
  assert.ok(odd.title.length <= 60 && odd.kind === '' && odd.design === 'neutral');
});

test('a roll for the Storyteller can be opened by the Storyteller alone', async () => {
  const gm = await M.makeKeys(), other = await M.makeKeys();
  const roll = M.cleanRoll({ v: 1, id: 'secret-roll', r: { n: 2, d: 6 }, dice: [[1, 1]], title: 'Lie' });
  const locked = await M.seal(roll, [{ connectionId: 'gm', key: gm.open }]);
  assert.ok(!JSON.stringify(locked).includes('Lie') && !('dice' in locked));
  assert.deepEqual((await M.unseal(locked, 'gm', gm.secret)).dice, [[1, 1]]);
  assert.equal(await M.unseal(locked, 'gm', other.secret), null);
  assert.equal(await M.unseal(locked, 'player', other.secret), null);
  assert.equal(await M.seal(roll, [{ connectionId: 'x', key: 'nonsense' }]), null);
});

test('a character written by hand', () => {
  const text = C.writeLine({ game: 'v', name: 'A|B;C~D', traits: [['str', 3], ['sta', 2], ['Melee', 2, 'Knives'], ['Law', 0], ['Fortitude', 2]], attacks: [['Knife', 'dex', 'Melee', '4', 'Str+1 lethal'], ['', 'dex', 'Melee', '', '']], breed: '', auspice: '', rank: '1' });
  const { sheet } = C.readLine(text);
  assert.equal(sheet.x.soak, '4/4/2');
  assert.equal(sheet.traits.get('melee').spec, 'Knives');
  assert.deepEqual(sheet.attacks, [{ name: 'Knife', traits: ['dex', 'melee'], d: 4, damage: { strength: true, dice: 1, type: 'lethal' } }]);
  assert.equal(sheet.name, 'A B C D');
});

test('the files Owlbear asks for', () => {
  const m = JSON.parse(fs.readFileSync(at('manifest.json')));
  assert.ok(m.name.length <= 45 && m.description.length <= 128);
  for (const p of [m.icon, m.action.icon, m.action.popover, m.background_url]) { assert.match(p, /^\/owlbear\//); assert.ok(fs.existsSync(new URL(`..${p}`, import.meta.url)), p); }
  assert.match(fs.readFileSync(at('about.js'), 'utf8'), new RegExp(`VERSION = '${m.version}'`));
  for (const f of ['index.html', 'dice.html', 'background.html']) assert.match(fs.readFileSync(at(f), 'utf8'), /script-src 'self'; style-src 'self'/);
  const was = fs.readFileSync(at('tables.js'), 'utf8');
  execFileSync('node', [new URL('../tools/owlbear/build.mjs', import.meta.url).pathname]);
  assert.equal(fs.readFileSync(at('tables.js'), 'utf8'), was, 'run node tools/owlbear/build.mjs');
  assert.deepEqual(readRef(`?obrref=${encodeURIComponent(btoa('https://www.owlbear.rodeo r00m-1'))}`), { origin: 'https://www.owlbear.rodeo', roomId: 'r00m-1' });
  assert.deepEqual(readRef('?obrref=%%%'), { origin: '', roomId: '' });
});

test('only the extension’s folder can be shown inside Owlbear', () => {
  const { headers } = JSON.parse(fs.readFileSync(new URL('../vercel.json', import.meta.url)));
  const got = (path) => Object.assign({}, ...headers.filter(h => new RegExp(`^${h.source}$`).test(path)).map(h => Object.fromEntries(h.headers.map(x => [x.key, x.value]))));
  for (const p of ['/', '/index.html', '/storyteller.html', '/assets/js/app.js', '/owlbear', '/x/owlbear/']) { assert.equal(got(p)['X-Frame-Options'], 'DENY', p); assert.equal(got(p)['Content-Security-Policy'], "frame-ancestors 'none'", p); }
  for (const p of ['/owlbear/index.html', '/owlbear/dice.html']) { assert.equal(got(p)['X-Frame-Options'], undefined); assert.match(got(p)['Content-Security-Policy'], /^frame-ancestors https:\/\/owlbear\.rodeo https:\/\/\*\.owlbear\.rodeo$/); }
});

test('the page that runs for everybody stays light', () => {
  const seen = new Set(), walk = (u) => { if (seen.has(u.href)) return; seen.add(u.href); for (const m of fs.readFileSync(u, 'utf8').matchAll(/^(?:import|export)[^;]*? from '(\.[^']+)'/gm)) walk(new URL(m[1], u)); };
  walk(at('background.js'));
  const size = [...seen].reduce((a, u) => a + fs.statSync(new URL(u)).size, 0);
  assert.ok(seen.size > 4 && size < 45000, `${seen.size} files, ${size} bytes`);
});

test('the names of the forms are the ones of the rules', async () => {
  const { WEREWOLF_FORMS } = await import('../assets/js/rules.js');
  for (const [f, v] of Object.entries(WEREWOLF_FORMS)) assert.match(C.meaning(`shift|${f}|1`, { net: 1 }), new RegExp(v.label));
});

test('what the sheet’s window says is kept in range', async () => {
  const { cleanLive } = await import('../owlbear/hub.js');
  const c = cleanLive({ id: 'x'.repeat(500), line: 5, now: { health: ['lethal', '<b>', ...Array(50).fill('empty')], pools: [{ key: 'wp', label: 'Willpower', now: 1e9, max: -4 }, null] } });
  assert.equal(c.id.length, 80);
  assert.equal(c.now.health.length, 12);
  assert.deepEqual(c.now.health.slice(0, 2), ['lethal', 'empty']);
  assert.deepEqual(c.now.pools[0], { key: 'wp', label: 'Willpower', now: 99, max: 0 });
  assert.deepEqual(cleanLive({}).now, { health: [], chimerical: [], pools: [] });
});

test('what a result costs', () => {
  const at = (kind, r) => C.costsOf(kind, { net: 0, botch: false, gain: 0, ...r }).map(x => x.slice(0, 2));
  assert.deepEqual(at('cast|w|4|0', { botch: true }), [['para', 10]]);
  assert.deepEqual(at('cast|v|2|0', { net: 2 }), [['para', 1]]);
  assert.deepEqual(at('cast|c|2|0', { net: 2 }), []);
  assert.deepEqual(at('backlash|5', { net: 3 }), [['para', -3]]);
  assert.deepEqual(at('backlash|5', { botch: true }), [['para', -5]]);
  assert.deepEqual(at('unleash', { net: 1, gain: 1 }), [['nightmare', 1], ['glamour', -2], ['nightmare', 1]]);
  assert.deepEqual(at('hit', { net: 3 }), []);
});

test('the sheet works offline without the owlbear folder', () => {
  const dir = new URL('../assets/js/', import.meta.url);
  for (const f of fs.readdirSync(dir)) assert.ok(!/from '[^']*owlbear\//.test(fs.readFileSync(new URL(f, dir), 'utf8')), f);
});

test('everyday words find the roll', async () => {
  const { findRolls } = await import('../assets/js/find-roll.js');
  for (const [k, words] of Object.entries({ vampire_abbess: { initiative: 'Initiative', inisiatif: 'Initiative', giliran: 'Initiative', 'got hit': 'Soak damage', tahan: 'Soak damage', sembunyi: 'Sneak', bohong: /lie/i, menghindar: 'Dodge', elak: 'Dodge', marah: 'Resist frenzy', attack: /Sword|Punch|Kick|Shoot|weapon/, serang: /Sword|Punch|Shoot|weapon/ }, mortal_reporter: { inisiatif: 'Initiative', pukul: /Punch|Soak/, tembak: 'Shoot', lari: 'Chase or flee', menembak: 'Shoot', berbohong: 'Lie', bersembunyi: 'Sneak', memanjat: 'Climb' } })) {
    const { sheet } = C.readLine(line(SAMPLE_CHARACTERS[k]));
    const all = C.readyRolls(sheet, {}).map(x => ({ ...x, lines: [x.say || '', x.group === 'Your attacks' ? 'attack serang fight' : ''] }));
    for (const [w, want] of Object.entries(words)) { const got = findRolls(w, all)[0]?.name || ''; assert.ok(want instanceof RegExp ? want.test(got) : got === want, `${k}: ${w} gave ${got}`); }
  }
});

test('only Owlbear Rodeo is believed, and a locked roll does not show its size', async () => {
  const { isOwlbear, readRef } = await import('../owlbear/obr.js');
  for (const good of ['https://owlbear.rodeo', 'https://www.owlbear.rodeo']) assert.ok(isOwlbear(good, 'wod20-charsheet-tool.vercel.app'), good);
  for (const bad of ['https://evil.com', 'https://owlbear.rodeo.evil.com', 'https://evilowlbear.rodeo', 'http://owlbear.rodeo', 'https://owlbear.rodeo@evil.com', 'http://localhost:1', 'null', '*', '']) assert.ok(!isOwlbear(bad, 'wod20-charsheet-tool.vercel.app'), bad);
  assert.equal(readRef(`?obrref=${btoa('https://evil.com room')}`).origin, '');
  const gm = await M.makeKeys(), length = async (n) => (await M.seal(M.cleanRoll({ v: 1, id: 'length-roll', r: { n, d: 6 }, dice: [Array(n).fill(7)] }), [{ connectionId: 'gm', key: gm.open }])).boxes[0].box.length;
  assert.equal(await length(1), await length(30));
});

test('the Storyteller’s own rolls are hidden unless the box is exactly ticked', () => {
  const strip = fs.readFileSync(at('strip.js'), 'utf8'), npc = fs.readFileSync(at('strip-npc.js'), 'utf8');
  assert.match(strip, /shown: seenByAll === true/);
  assert.equal((strip.match(/(?:let|const|,)\s*seenByAll\s*=/g) || []).length, 1, 'no second thing by that name');
  assert.match(npc, /all = shown === true;/);
  assert.match(npc, /sees: all \? 'all' : 'me'/);
  assert.match(npc, /if \(all\) sendRoll\(e\);/);
});
