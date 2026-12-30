/**
 * dice-designs.js: the seven dice designs and what this player chose: which design, whether dice are
 * thrown across the screen, roll in the box or stay off, how fast, and with sound or not.
 */
const KEY = 'wod_sheet_dice_v2';
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
let mine = read();

/** `body` (or `faces`, one colour for each side), `ink` and `edge` are for the dice in the box. */
export const DESIGNS = {
  mortal: { name: 'Human: city lights', kind: 6, font: 'system-ui, sans-serif', body: [30, 31, 37], ink: '#ffc05a', edge: '#5d554a' },
  vampire: { name: 'Vampire: blood in glass', kind: 1, font: 'Georgia, serif', body: [176, 24, 38], faces: [[186, 26, 40], [84, 12, 22], [150, 18, 30], [58, 8, 16], [120, 14, 25]], ink: '#ffe9e2', edge: '#6e6a70' },
  werewolf: { name: 'Werewolf: bone', kind: 2, font: 'Georgia, serif', body: [218, 199, 160], ink: '#3b230d', edge: '#7a5c33' },
  mage: { name: 'Mage: ink and brass', kind: 3, font: 'Georgia, serif', body: [66, 34, 98], ink: '#f3d896', edge: '#c79a4b' },
  changeling: { name: 'Changeling: stained glass', kind: 4, font: 'Georgia, serif', body: [31, 143, 128], faces: [[31, 143, 128], [196, 132, 34], [43, 111, 163], [176, 69, 95], [122, 85, 168]], ink: '#fffbe8', edge: '#0a1211' },
  wraith: { name: 'Wraith: fog and silver', kind: 5, font: 'Georgia, serif', body: [150, 166, 175], ink: '#141d23', edge: '#e6ecee' },
  neutral: { name: 'Neutral: plain black', kind: 0, font: 'system-ui, sans-serif', body: [38, 38, 42], ink: '#ffffff', edge: '#77777d' }
};
export const MATCH = 'match';

/** A phone: small on its short side. It starts with the dice in the box. */
export const isPhone = () => Math.min(innerWidth, innerHeight) < 600;
export function diceStyle() {
  if (['throw', 'box', 'off'].includes(mine.style)) return mine.style;
  try { if (localStorage.getItem('wod_sheet_dice3d_v1') === '0') return 'off'; } catch (e) { /* the usual start */ }
  return isPhone() ? 'box' : 'throw';
}
export const designChoice = () => (DESIGNS[mine.design] ? mine.design : MATCH);
export const designFor = (splat) => (DESIGNS[mine.design] ? mine.design : DESIGNS[splat] ? splat : 'neutral');
export const fastDice = () => Boolean(mine.fast);
export const diceSound = () => mine.sound !== false; // on until somebody turns it off
export function setDice(change) {
  mine = { ...mine, ...change };
  try { localStorage.setItem(KEY, JSON.stringify(mine)); } catch (e) { /* this visit only */ }
}
export function forgetDice() { mine = {}; try { localStorage.removeItem(KEY); } catch (e) { /* nothing kept */ } }
