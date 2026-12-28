import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { attackKind, guessAbility, resolveAttack, NO_ROLL, PICK_EACH_TIME, CAST } from '../assets/js/combat.js';
import { SAMPLE_CHARACTERS as S } from '../assets/js/sampleCharacters.js';

const list = ['Alertness', 'Athletics', 'Brawl', 'Drive', 'Firearms', 'Melee', 'Law', 'Art', 'Science', 'Stealth', 'Subterfuge', 'Survival', 'Crafts'].map(name => ({ id: name, name, val: 1 }));
const guess = (name, range = '', clip = '') => guessAbility({ name, range, clip }, list)?.name || '';

test('the suggestion reads real weapon names, English and Indonesian', () => {
  const want = {
    Firearms: ['Glock 19', 'Beretta 92', 'AK-47', 'Desert Eagle', 'M16A1', 'AR-15', 'SS2', '9mm', '.44 Magnum', '.38 Special', 'Smith & Wesson', 'Drive-by', 'Senapan', 'Pistol rakitan', 'Pump Shotgun', 'Shotgn', 'Uzi', 'Webley Revolver (heavy)', 'Pepper Spray'],
    Melee: ['Katana', 'Pistol whip', 'Gun butt', 'Claw hammer', 'Baseball Bat', 'Knives', 'Celurit', 'Golok', 'Keris pusaka', 'Tire Iron', 'Oath-Axe (chimerical)', 'Stun gun', 'Bayonet', 'Machette', 'Ash Stake', 'Chainsaw'],
    Brawl: ['Brass Knuckles', 'Headbutt', 'Tackle', 'Tinju', 'Tendangan', 'Crinos Claws & Bite', 'Kicks', 'Brawl (Claws / Bite)', 'Bare hands'],
    Athletics: ['Throwing knife', 'Molotov', 'Grenade', 'Longbow', 'Pisau lempar', 'Panah', 'Sword (thrown)']
  };
  for (const [ability, names] of Object.entries(want)) for (const n of names) assert.equal(guess(n), ability, n);
  assert.equal(guess('Knife', '10'), 'Athletics');
  assert.equal(guess('Old Faithful', '20 yds', '6'), 'Firearms');
  assert.equal(guess('Old Faithful (Firearms)'), 'Firearms');
  assert.equal(guess('Ram them (Drive)'), 'Drive');
});
test('names that say nothing are left to the player', () => {
  for (const n of ['"Are you sure?"', 'Rocks fall', 'He puts down his cup', 'He writes it down', 'The Law', 'Art of War', 'Silence', 'Danger', 'Combat', 'Bullet points']) assert.equal(guess(n), '', n);
  assert.equal(attackKind({ name: 'Rocks fall' }, 'mortal', list).kind, 'unknown');
});
test('the choice always wins', () => {
  const r = (name, choice, sp = 'mortal') => { const x = resolveAttack({ name }, choice, sp, list); return [x.kind, x.attr, x.ability?.name, x.chosen]; };
  assert.deepEqual(r('Glock 19', ''), ['weapon', 'dex', 'Firearms', false]);
  assert.deepEqual(r('Glock 19', 'str+Melee'), ['weapon', 'str', 'Melee', true]);
  assert.deepEqual(r('"Are you sure?"', 'man+Subterfuge'), ['weapon', 'man', 'Subterfuge', true]);
  assert.equal(r('Rocks fall', NO_ROLL)[0], 'none');
  assert.equal(r('Rocks fall', PICK_EACH_TIME)[0], 'power');
  assert.equal(r('Fireball', CAST, 'mage')[0], 'magick');
  assert.equal(r('Fireball', CAST)[3], false); // only mages cast with Arete
  assert.deepEqual(r('Glock 19', 'dex+Gone'), ['unknown', 'dex', undefined, false]);
  assert.equal(r('Glock 19', 'nonsense')[2], 'Firearms');
});
test('no sample attack is left without a roll', () => {
  const all = [...list, ...['Martial Arts', 'Enigmas'].map(name => ({ id: name, name, val: 0 }))];
  for (const [key, c] of Object.entries(S)) for (const [id, name] of Object.entries(c.inputs)) {
    const m = id.match(/_combat_(\d+)_0$/);
    if (!m || !name) continue;
    const at = (n) => c.inputs[id.replace(/_0$/, `_${n}`)] || '';
    assert.notEqual(attackKind({ name, range: at(3), rate: at(4), clip: at(5) }, c.splat || key.split('_')[0], all).kind, 'unknown', `${key}: ${name}`);
  }
});
test('every row in the page has its hidden choice field, added last for share links', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.equal((html.match(/_combat_\d+_0"/g) || []).length, (html.match(/id="\w+_combat_\d+_roll" data-late="4" hidden/g) || []).length);
});
