/**
 * results.js: what a result means, in a sentence. Small on purpose: everyone in the room loads it, with or without
 * the panel open, so the rule tables stay out of it.
 */
import { many } from './dice-rules.js';

const FORM_NAMES = { homid: 'Homid', glabro: 'Glabro', crinos: 'Crinos', hispo: 'Hispo', lupus: 'Lupus' };
/** Text that is only ever shown as text, kept short. */
export const plain = (x, n = 40) => String(x ?? '').replace(/[\p{C}]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, n);

/* ---------- what a result means ---------- */

const KIND = /^(?:hit|frenzy|fear|hunt|wake|guilt|cross|meditate|unleash|banal|harm\|(?:bashing|lethal|aggravated)?|soak\|(?:bashing|lethal|aggravated)|rage\|[456]|shift\|(?:homid|glabro|crinos|hispo|lupus)\|[1-4]|cast\|[cvw]\|\d{1,2}\|\d{1,2}|backlash\|\d{1,2}|faith\|(?:repel|resist))$/;
export const cleanKind = (k) => (typeof k === 'string' && KIND.test(k) ? k : '');

/** One or two plain sentences, or nothing. `result` comes from settle(). */
export function meaning(kind, { net, botch, gain, tone }, r = {}) {
  const [a, b, c, d] = cleanKind(kind).split('|'), out = [];
  const yes = net > 0;
  if (a === 'hit') out.push(yes ? 'A hit.' : (botch ? 'Something goes wrong.' : 'A miss.'));
  if (a === 'harm') out.push(yes ? `${many(net, 'level')} of ${b ? `${b} ` : ''}damage. The target soaks next.` : 'Nothing gets through.');
  if (a === 'soak') out.push(yes ? `Take ${net} off the ${b} damage, then mark what is left.` : 'All of the damage goes through.');
  if (a === 'frenzy') out.push(yes ? `You hold on for ${many(net, 'turn')}. Five successes in all end it.` : 'The Beast takes over.');
  if (a === 'fear') out.push(yes ? `You stand your ground for ${many(net, 'turn')}. Five successes in all end it.` : 'You flee in blind panic.');
  if (a === 'wake') out.push(yes ? 'Something is wrong. Now roll Humanity or Path, difficulty 8, to wake.' : 'You sleep on.');
  if (a === 'hunt') out.push(yes ? 'You catch somebody.' : (botch ? 'The hunt goes wrong.' : 'An hour with nothing to show for it.'));
  if (a === 'guilt') out.push(yes ? 'You feel it, and lose nothing.' : (botch ? 'You lose 1 Humanity or Path and 1 Conscience or Conviction, and gain a derangement.' : 'You lose 1 Humanity or Path.'));
  if (a === 'rage') out.push(net >= +b ? (net >= 6 ? 'Berserk frenzy, in the Thrall of the Wyrm. Willpower can’t stop it (W20 p.262).' : 'You frenzy, unless you spend 1 Willpower at once.') : 'You keep your head.');
  if (a === 'shift') out.push(net >= +c ? `You are in ${FORM_NAMES[b]} form.` : (botch ? 'The change goes wrong.' : `Not enough: ${FORM_NAMES[b]} needs ${c}.`));
  if (a === 'cross') out.push(yes ? `You cross ${net === 1 ? 'in 5 minutes' : (net === 2 ? 'in 30 seconds' : 'at once')}.` : (botch ? 'Caught in the Gauntlet. Another Garou has to pull you free.' : 'You stay where you are. Wait an hour before you try again.'));
  if (a === 'meditate') out.push(yes ? 'You regain 1 Gnosis for the hour.' : 'Nothing comes today.');
  if (a === 'cast') {
    const ball = +c, past = +d, n = net - past;
    if (botch) out.push(`The Effect is wasted and you gain ${{ c: ball, v: 1 + ball, w: 2 + 2 * ball }[b]} Paradox.`);
    else {
      if (tone === 'bad' && r.need) out.push('Not finished. With about half of what you need, you may keep going at +1 difficulty (M20 p.503).');
      else if (yes && n < 1) out.push(`Not enough: past difficulty 10 you need more than ${past}.`);
      else if (n > 0) {
        const harm = n < 6 ? [0, 0, 2, 6, 8, 10][n] : 2 * n, long = n < 6 ? ['', 'one turn', 'one scene', 'one day', 'one story', 'six months'][n] : 'as long as your Storyteller allows';
        out.push(`${many(n, 'success', 'successes')} to use: ${harm ? `up to ${harm} levels of damage or healing` : 'no damage'}, or it lasts ${long}.`);
      }
      if (b !== 'c' && yes) out.push('You gain 1 Paradox for vulgar magick.');
    }
  }
  if (a === 'backlash') out.push(botch ? `All ${b} Paradox slips away harmlessly.` : (yes ? `${Math.min(net, +b)} Paradox bursts out. The table on M20 p.506 says what it does.` : 'Nothing happens, and no Paradox leaves.'));
  if (a === 'unleash') out.push(botch ? 'The Dreaming runs wild. You gain an Imbalance and a Banality trigger, and can’t use Glamour or Arts for the scene.' : (yes ? `More than the Art’s dots, and it runs wild: compare ${net}.` : 'The Dreaming does not answer.'));
  if (a === 'banal') out.push(yes ? 'You shrug it off.' : `Banality gets in: add 1${botch ? ', or one for each 1 you rolled' : ''}.`);
  if (a === 'faith') out.push(yes ? (b === 'repel' ? 'It is driven back.' : `Take ${net} off the power used on you.`) : 'Your faith does not hold it.');
  if (gain) out.push(`Add ${gain} Nightmare.`);
  return out.join(' ');
}
/** For most rolls successes are good news. For these the colour turns round. */
export const toneOf = (kind, res) => { const [a, b, c] = cleanKind(kind).split('|'); if (a === 'rage') return res.net >= +b ? 'botch' : 'good'; if (a === 'shift' && !res.botch) return res.net >= +c ? 'good' : 'bad'; return res.tone; };
