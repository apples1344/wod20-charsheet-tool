/**
 * dice-rules.js: how a roll counts. No page and no Owlbear in here.
 * A roll travels as its settings and its dice; whoever gets it works the result out again with settle().
 * Checked against V20 p.246-253, W20 p.232-238, M20 p.386-395, C20 p.241-248.
 */
import { rollD10 } from '../assets/js/dice.js';

export const MOST_DICE = 50, MOST_TIMES = 10;
export const WOUNDS = [['Unhurt', 0], ['Bruised', 0], ['Hurt', -1], ['Injured', -1], ['Wounded', -2], ['Mauled', -2], ['Crippled', -5], ['Incapacitated', -99]];
const GRADE = ['', 'marginal', 'moderate', 'complete', 'exceptional', 'phenomenal'];
export const many = (n, one, more = `${one}s`) => `${n} ${n === 1 ? one : more}`;
const suc = (n) => many(n, 'success', 'successes');
const int = (v, lo, hi, or) => { const n = Math.trunc(Number(v)); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : or; };

/**
 * The settings of a roll, with every number in range:
 * n dice, d difficulty (0: just dice), spec, wp, auto (automatic successes), safe (can't botch), need, times, vs [dice, difficulty] or null, nm (Nightmare dice), plus (initiative: added to one die).
 */
export function tidy(r) {
  const times = int(r.times, 1, MOST_TIMES, 1), vn = int(r.vs?.[0], 0, MOST_DICE, 0);
  const d = r.d === 0 ? 0 : int(r.d, 2, 10, 6);
  const n = int(r.n, 0, times > 1 ? 25 : MOST_DICE, 0);
  return {
    n, d, times, spec: Boolean(r.spec), wp: Boolean(r.wp), safe: Boolean(r.safe), auto: int(r.auto, 0, 20, 0), need: int(r.need, 0, 99, 0),
    vs: vn && d ? [vn, int(r.vs[1], 2, 10, d)] : null, nm: Math.min(n, int(r.nm, 0, 10, 0)), init: Boolean(r.init), plus: r.init ? int(r.plus, -20, 99, 0) : 0
  };
}

/** Throws the dice for these settings: { dice: [[…], …], vs: […] }. */
export function throwFor(r, rng = rollD10) {
  const some = (n) => Array.from({ length: n }, rng);
  return { dice: Array.from({ length: r.times }, () => some(r.init ? 1 : r.n)), vs: r.vs ? some(r.vs[0]) : [] };
}

/** One pool against one difficulty. 1s take successes away; `sure` ones come last and nothing takes them away. */
export function judge(dice, d, { spec = false, sure = 0, safe = false } = {}) {
  const hit = dice.filter(x => x >= d).length, ten = spec ? dice.filter(x => x === 10).length : 0, ones = dice.filter(x => x === 1).length;
  const off = Math.min(ones, hit + ten);
  return { hit, ten, off, net: hit + ten - off + sure, botch: hit + sure === 0 && ones > 0 && !safe };
}

/** What the dice say: { title, tone: good|bad|botch|plain, net, botch, gain, lines: [text for each throw], theirs }. */
export function settle(r, dice, vs = []) {
  if (r.init) return { title: `Initiative ${dice[0][0] + r.plus}`, tone: 'plain', net: dice[0][0] + r.plus, botch: false, gain: 0, broken: false, lines: [`Rolled ${dice[0][0]}, ${r.plus < 0 ? 'minus' : 'plus'} ${Math.abs(r.plus)}`] };
  if (!r.d) {
    const sums = dice.map(l => l.reduce((a, b) => a + b, 0));
    return { title: r.times > 1 ? `${r.times} times ${many(r.n, 'die', 'dice')}` : many(r.n, 'die', 'dice'), tone: 'plain', net: 0, botch: false, gain: 0, broken: false, lines: sums.map(s => `Total ${s}`) };
  }
  let total = 0, gain = 0, botches = 0;
  const lines = dice.map((l, i) => {
    const will = r.wp && i === 0 ? 1 : 0, j = judge(l, r.d, { spec: r.spec, sure: r.auto + will, safe: r.safe });
    if (j.botch) { botches++; if (r.need) total = 0; }
    total += j.net;
    if (r.nm) gain += l.slice(0, r.nm).filter(x => x === 10).length + (j.botch ? 1 : 0);
    const sum = [many(j.hit, 'hit'), j.ten ? `+${j.ten} for 10s` : '', j.off ? `−${j.off} for 1s` : '', r.auto ? `+${r.auto} automatic` : '', will ? '+1 Willpower' : ''].filter(Boolean).join(', ');
    return `${sum} = ${j.botch ? 'botch' : j.net}${r.times > 1 && r.need ? (j.botch && i ? ', and everything so far is lost' : `, ${total} in all`) : ''}`;
  });
  const botch = r.times === 1 && botches > 0;
  let title, theirs = null, good = total > 0 && total >= r.need && !botch;
  if (r.vs) {
    const j = judge(vs, r.vs[1]);
    theirs = j.botch ? 0 : j.net;
    lines.push(`Against ${many(r.vs[0], 'die', 'dice')}, difficulty ${r.vs[1]}: ${j.botch ? 'botch' : theirs}`);
    good = total > theirs && !botch;
    title = botch ? 'Botch' : (total > theirs ? `Wins by ${total - theirs}` : (total === theirs ? 'A tie' : `Loses by ${theirs - total}`));
    total = Math.max(0, total - theirs);
  } else if (botch) title = 'Botch';
  else if (r.need) title = good ? `Done: ${total} of ${r.need}` : `${total} of ${r.need}, ${r.need - total} short`;
  else if (r.times > 1) title = `${suc(total)} in ${r.times} rolls`;
  else title = total ? `${suc(total)}, ${GRADE[Math.min(total, 5)]}` : 'Failure';
  return { title, tone: botch ? 'botch' : (good ? 'good' : 'bad'), net: botch ? 0 : total, botch, gain, broken: botches > 0, lines, theirs };
}

/** Chances in percent for one roll: at least one success, and a botch. */
export function odds(n, d) {
  const hit = (11 - d) / 10, miss = 0.9 - hit;
  if (n < 1) return { win: 0, botch: 0 };
  let win = 0, ways = 1;
  for (let k = 1; k <= n; k++) {
    ways = ways * (n - k + 1) / k;
    let w2 = 1;
    for (let ones = 0; ones <= Math.min(k - 1, n - k); ones++) { win += ways * hit ** k * w2 * 0.1 ** ones * Math.max(0, miss) ** (n - k - ones); w2 = w2 * (n - k - ones) / (ones + 1); }
  }
  return { win: Math.round(100 * win), botch: Math.round(100 * ((1 - hit) ** n - Math.max(0, miss) ** n)) };
}
