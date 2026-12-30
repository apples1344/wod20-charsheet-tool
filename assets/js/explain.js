/**
 * explain.js: says in plain words how a roll works, reads a finished roll back, and writes the
 * same roll for other dice tools. Pure (no DOM). Original wording; V20 page numbers for reference.
 *
 * A roll is { parts:[[name, dots]], pool, difficulty, specialty, willpower, wound, applyWound,
 *             noWounds, first, why } where `first` is something to do before rolling.
 */
import { DICE_RULES } from './rules.js';
import { resolveRoll, rollD10 } from './dice.js';

const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, Math.trunc(Number(n)) || 0));
const dice = (n) => `${n} ${n === 1 ? 'die' : 'dice'}`;
const wins = (n) => `${n} ${n === 1 ? 'success' : 'successes'}`;
const minus = (n) => `−${Math.abs(n)}`;

/** Pool and difficulty as the roller itself will use them. */
export function finalRoll(r) {
  const pool = clamp(r.pool, 0, DICE_RULES.maxPool);
  const difficulty = clamp(r.difficulty || DICE_RULES.defaultDifficulty, DICE_RULES.minDifficulty, DICE_RULES.maxDifficulty);
  const hurt = Boolean(r.applyWound && !r.noWounds && r.wound && r.wound.penalty < 0);
  const count = hurt ? (r.wound.incapacitated ? 0 : Math.max(0, pool + r.wound.penalty)) : pool;
  return { pool, difficulty, hurt, count };
}

/** The steps of a roll before it happens. */
export function explainRoll(r) {
  const { pool, difficulty, hurt, count } = finalRoll(r);
  const out = [];
  if (r.first) out.push(r.first);
  const parts = (r.parts || []).filter(([name]) => name);
  if (parts.length) {
    const sum = parts.reduce((s, [, n]) => s + n, 0);
    const list = parts.map(([name, n]) => `${name} ${n}`).join(' + ');
    out.push(sum === pool ? `${list} = ${dice(pool)}.` : `${list} = ${sum}, changed by hand to ${dice(pool)}.`);
  } else {
    out.push(`${dice(pool)}, set by hand. Most rolls are an Attribute plus an Ability.`);
  }
  if (hurt) out.push(r.wound.incapacitated ? 'Incapacitated: you can\'t roll this.' : `Your wounds take ${minus(r.wound.penalty)}, so roll ${dice(count)}.`);
  else if (r.noWounds) out.push('Wound penalties don\'t apply to this roll.');
  else if (r.wound && r.wound.penalty < 0) out.push('Your wound penalty is switched off for this roll.');
  out.push(`Difficulty ${difficulty}: each die showing ${difficulty === 10 ? '10' : `${difficulty} or more`} is a success.${r.why ? ` ${r.why}` : ''}`);
  if (r.specialty) out.push('Specialty: each 10 counts as 2 successes.');
  out.push('Each 1 cancels one success.');
  if (r.noBotch) { out.push('This kind of roll can fail but never botch.'); return out; }
  out.push(r.willpower
    ? 'Willpower: add 1 success at the end. Nothing cancels it, so you can\'t botch.'
    : 'No die reached the difficulty and a 1 is showing? That is a botch.');
  return out;
}

/** Reads a finished roll back, step by step. `result` comes from resolveRoll. */
export function explainResult(result, { specialty = false, willpower = false } = {}) {
  const { dice: rolled, difficulty, rawSuccesses, ones, isBotch } = result;
  if (!rolled.length) return ['No dice to roll.'];
  const hits = rolled.filter(d => d.val !== 1 && d.val >= difficulty).length;
  const tens = specialty ? rolled.filter(d => d.val === 10).length : 0;
  const out = [`${dice(hits)} reached ${difficulty}${tens ? `, and ${tens === 1 ? 'the 10 counts' : `${tens} tens count`} twice` : ''}: ${wins(rawSuccesses)}.`];
  if (isBotch) {
    out.push(`Nothing reached ${difficulty} and ${ones === 1 ? 'a 1 is' : `${ones} ones are`} showing: a botch.`);
    return out;
  }
  const cancelled = Math.min(ones, rawSuccesses);
  if (cancelled) out.push(`The ${ones === 1 ? '1 cancels one' : `${ones} dice showing 1 cancel ${cancelled}`}: ${wins(rawSuccesses - cancelled)} left.`);
  if (willpower) out.push('Willpower adds 1 at the end.');
  const net = Math.max(0, result.netSuccesses);
  if (!net) out.push(rawSuccesses ? 'Every success was cancelled. That is a failure, not a botch.' : 'Nothing gained, but no 1s either: a plain failure.');
  else out.push(`Final: ${wins(net)}.`);
  return out;
}

/* ---------- the same roll somewhere else ---------- */

/**
 * One-time setup for Avrae: a custom command that counts successes the Storyteller way, and says what was
 * rolled, with what, and how it got to the total. No indented lines: Discord loses them.
 */
export const AVRAE_SETUP = `!servalias wod echo <drac2>
a = &ARGS&
n = min(max(int(a[0]), 1), 50)
d = min(max(int(a[1]), 2), 10) if len(a) > 1 else 6
spec = "spec" in a[2:]
wp = "wp" in a[2:]
name = " ".join([x for x in a[2:] if x != "spec" and x != "wp"])
r = [randint(1, 11) for i in range(n)]
ones = len([x for x in r if x == 1])
hits = len([x for x in r if x >= d])
tens = len([x for x in r if x == 10]) if spec else 0
lost = min(ones, hits + tens)
net = hits + tens - lost + (1 if wp else 0)
botch = hits == 0 and ones > 0 and not wp
top = ("**" + name + "**\\n" if name else "") + str(n) + (" die" if n == 1 else " dice") + ", difficulty " + str(d)
top = top + (", **Specialty** (10s count twice)" if spec else "") + (", **Willpower** (+1 success)" if wp else "")
show = ", ".join(["**" + str(x) + "**" if x >= d else ("~~1~~" if x == 1 else str(x)) for x in r])
how = str(hits) + " reached " + str(d)
how = how + (", +" + str(tens) + " for 10s" if tens else "") + (", -" + str(lost) + " for 1s" if lost else "") + (", +1 Willpower" if wp else "")
out = "BOTCH" if botch else ("Failure" if net == 0 else str(net) + (" success" if net == 1 else " successes"))
return top + "\\n" + show + "\\n" + how + " = **" + out + "**"
</drac2>`;

/** What the roll is for, in words that no chat program reads as a command: "Amos: Dance (Dexterity + Performance)". */
export function rollLabel(r) {
  const parts = (r.parts || []).map(([n]) => n).filter(n => n !== 'Situation').join(' + '), title = r.title || r.label || '';
  const what = title && parts && title !== parts ? `${title} (${parts})` : title || parts;
  return [r.who, what].filter(Boolean).join(': ').replace(/[^\p{L}\p{N} .,:;'\u2019()+\/&!?-]/gu, '').replace(/&/g, 'and').replace(/\s+/g, ' ').trim().slice(0, 120);
}

export const ROLL_SITES = {
  plain: { label: 'Plain words' },
  roll20: { label: 'Roll20' },
  avrae: { label: 'Avrae' }
};

/**
 * @param {'plain'|'roll20'|'avrae'} site
 * @param {object} r  the roll
 * @param {{avraeCommand?:boolean}} [opt]  true when the server has the !wod command
 * @returns {{text:string, check:string}} what to paste, and what to do by hand afterwards
 */
export function rollFor(site, r, { avraeCommand = false } = {}) {
  const { difficulty, count } = finalRoll(r);
  if (!count) return { text: '', check: 'There are no dice to roll.' };
  const need = difficulty === 10 ? '10' : `${difficulty} or more`;
  if (site === 'plain') {
    const bits = [`Roll ${count}d10.`, `Each ${need} is a success${r.specialty ? ', and each 10 counts as two' : ''}.`, 'Each 1 cancels a success.'];
    bits.push(r.willpower ? 'Then add 1 success for Willpower.' : 'No successes rolled and a 1 showing is a botch.');
    return { text: bits.join(' '), check: 'Works with real dice or any site that rolls d10s.' };
  }
  const byHand = [];
  if (site === 'roll20') {
    if (r.specialty) byHand.push('add 1 for each 10');
    if (r.willpower) byHand.push(`count 0 or less as 0, then add 1 for Willpower`);
    else byHand.push(`if the total is 0 or less, look at the dice: it is a botch only when none shows ${need} and a 1 does`);
    return { text: `/roll ${count}d10>${difficulty}f1`, check: `Roll20 counts successes and takes off the 1s. By hand: ${byHand.join('; ')}.` };
  }
  const label = rollLabel(r);
  if (avraeCommand) {
    return { text: `!wod ${count} ${difficulty}${r.specialty ? ' spec' : ''}${r.willpower ? ' wp' : ''}${label ? ` "${label}"` : ''}`, check: 'Counts everything for you, botches included, and says what was rolled.' };
  }
  return {
    text: `!r ${count}d10${label ? ` ${label}, difficulty ${difficulty}${r.specialty ? ', Specialty' : ''}${r.willpower ? ', Willpower' : ''}` : ''}`,
    check: `Ignore the total Avrae shows and read the dice: count each ${need}${r.specialty ? ' (a 10 counts as two)' : ''}, take off one for each 1${r.willpower ? ', then add 1 for Willpower.' : `. A 1 showing and no die at ${need} is a botch.`}`
  };
}

/* ---------- practice ---------- */

export const PRACTICE_ANSWERS = ['Botch', 'Failure', '1', '2', '3', '4', '5+'];

/** A random roll to read, and its right answer. */
export function makePractice(rng = rollD10) {
  const pool = 3 + (rng() % 4);          // 3 to 6 dice
  const difficulty = 5 + (rng() % 4);    // 5 to 8
  const specialty = rng() <= 3;
  const result = resolveRoll({ pool, difficulty, specialty, rng });
  const answer = result.isBotch ? 'Botch' : (result.netSuccesses <= 0 ? 'Failure' : (result.netSuccesses >= 5 ? '5+' : String(result.netSuccesses)));
  return { result, difficulty, specialty, answer, steps: explainResult(result, { specialty }) };
}

/* ---------- the lesson ---------- */

const badge = (n, cls) => `<span class="die-badge ${cls}">${n}</span>`;

export const ROLLING_GUIDE_HTML = `
  <h4>A roll in four steps</h4>
  <ol class="rolling-steps">
    <li><strong>Build the pool.</strong> Add the dots of one Attribute and one Ability. That many ten-sided dice.</li>
    <li><strong>Get a difficulty.</strong> The Storyteller names a number from 2 to 10. With nothing said, it is 6.</li>
    <li><strong>Count successes.</strong> Every die at or above the difficulty is one.</li>
    <li><strong>Take off the 1s.</strong> Each 1 cancels one success.</li>
  </ol>
  <h4>Try it with me</h4>
  <p>Nadia slips past a guard: Dexterity 3 + Stealth 2, difficulty 7. Five dice land:</p>
  <p class="rolling-dice">${badge(8, 'die-success')}${badge(3, 'die-miss')}${badge(10, 'die-ten')}${badge(1, 'die-one')}${badge(7, 'die-success')}</p>
  <p>The 8, 10 and 7 reach the difficulty: 3 successes. The 1 cancels one. She has <strong>2 successes</strong>, and the guard sees nothing.</p>
  <h4>What the result means</h4>
  <table class="guide-cost-grid">
    <thead><tr><th>You have</th><th>It is</th></tr></thead>
    <tbody>
      <tr><td>1 or more left</td><td>A success. More is better; 3 is a clean job.</td></tr>
      <tr><td>None left</td><td>A failure. It didn't work.</td></tr>
      <tr><td>No die reached the difficulty, and a 1 shows</td><td>A botch. Something goes wrong.</td></tr>
    </tbody>
  </table>
  <span class="guide-note">If even one die reached the difficulty, it can't be a botch, however many 1s there are.</span>
  <h4>What changes a roll</h4>
  <ul>
    <li><strong>Specialty:</strong> when yours fits the task, each 10 counts as two.</li>
    <li><strong>Willpower:</strong> spend a point for one extra success that nothing cancels. Once a turn.</li>
    <li><strong>Wounds:</strong> being hurt removes dice, except from rolls like soak.</li>
    <li><strong>Sure things:</strong> if your pool is at least as big as the difficulty and nobody is under pressure, the Storyteller may skip the roll.</li>
  </ul>
  <h4>Other kinds of roll</h4>
  <ul>
    <li><strong>Extended:</strong> keep rolling and add up successes until you reach a target.</li>
    <li><strong>Resisted:</strong> both sides roll, and the smaller result is taken off the larger.</li>
    <li><strong>Initiative:</strong> one die + Dexterity + Wits. Highest goes first.</li>
  </ul>
  <h4>Practice reading dice</h4>
  <div id="rollPractice" class="roll-practice"></div>
  <h4>Rolling on another site</h4>
  <p>Open the Dice Roller and use <strong>Roll it elsewhere</strong>. Whatever the site, check three things yourself: does it take off the 1s, does it double 10s for a Specialty, and does it tell a botch from a failure? Many only show a total.</p>
  <span class="guide-note">Page references: V20 p.246–253 (rolling), p.96 (Specialties), p.267 (Willpower), p.271 (initiative). This is a summary in our own words; your book has the full rules and your Storyteller has the last word.</span>
`;
