import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dotMeaning, FIVE_DOT_NAMES } from '../assets/js/dot-scale.js';

test('dots read in plain words, with a name only at 5', () => {
  assert.equal(dotMeaning('mortal_abi_1_drive', 'Drive', 5), 'Drive 5: Legend, among the best in history, like Max Verstappen or Ayrton Senna.');
  assert.equal(dotMeaning('mortal_attr_str', 'Strength', 2), 'Strength 2: Average, like most people you know.');
  assert.equal(dotMeaning('mortal_attr_cha', 'Charisma', 5).endsWith('Jr.'), true);
  assert.equal(dotMeaning('werewolf_abi_0_animal-ken', 'Animal-Ken', 5).includes('Jane Goodall'), true);
  assert.equal(dotMeaning('mage_custom_abi_1_0_dots', '', 3), 'This trait 3: Expert, people come to them for help.');
  assert.match(dotMeaning('vampire_attr_str', 'Strength', 7), /beyond human/);
});
test('powers, Virtues and pools say nothing', () => {
  for (const id of ['vampire_adv_0_1_dots', 'mage_arete_dots', 'werewolf_gnosis_dots', 'changeling_adv_2_actor', 'vampire_wp_dots']) assert.equal(dotMeaning(id, 'X', 5), '');
});
test('every name belongs to a trait on a sheet, and sensitive traits have none', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  for (const t of Object.keys(FIVE_DOT_NAMES)) assert.ok(html.includes(`<span class="trait-label">${t}</span>`), t);
  for (const t of ['Appearance', 'Manipulation', 'Subterfuge', 'Intimidation']) assert.equal(FIVE_DOT_NAMES[t], undefined);
});
