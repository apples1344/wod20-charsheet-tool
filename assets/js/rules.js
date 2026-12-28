/**
 * rules.js: single source of truth for every game-rule number used by the sheet.
 *
 * Scope: World of Darkness 20th Anniversary Edition lines (V20, W20, M20, C20, Wr20)
 * plus the V20 supplement Hunters Hunted II for the Human sheet.
 *
 * Each splat carries a `book` field. Page references are intentionally not invented:
 * add them to the entries you confirm against your own copies. Anything not yet
 * confirmed against a book is listed in UNVERIFIED at the bottom of this file.
 *
 * Text values are HTML-escaped strings because they are rendered into the guide drawer.
 */

import { faithDots } from './human.js';

export const SPLAT_RULES = {
  "mortal": {
    "book": "Hunters Hunted II, with M20 Sorcerer for Numina",
    "creationTitle": "Creation Process (Hunters Hunted II)",
    "creation": [
      [
        "Attributes",
        "+6 / +4 / +3 priority dots",
        "Starts with 1 dot each (9 / 7 / 6 category totals; 22 total)"
      ],
      [
        "Abilities",
        "13 / 9 / 5 (max 3 before Freebies)"
      ],
      [
        "Backgrounds",
        "5"
      ],
      [
        "Virtues",
        "+7 dots",
        "Starts with 1 dot each (10 total across 3 Virtues)"
      ],
      [
        "Freebie Points",
        "21"
      ]
    ],
    "keyTraits": [
      [
        "Humanity",
        "Conscience + Self-Control"
      ],
      [
        "Willpower",
        "Equal to Courage, +1 per dot of True Faith"
      ],
      [
        "True Faith",
        "At most 1 dot at the start. Later dots are granted by the Storyteller."
      ]
    ],
    "freebieTitle": "Freebie Point Costs (21 pts)",
    "freebie": [
      [
        "Attribute",
        "5 / dot"
      ],
      [
        "Ability",
        "2 / dot"
      ],
      [
        "Numina",
        "7 / dot"
      ],
      [
        "True Faith",
        "7 (first dot only)"
      ],
      [
        "Ritual",
        "3 each"
      ],
      [
        "Background",
        "1 / dot"
      ],
      [
        "Virtue / Humanity",
        "2 / dot"
      ],
      [
        "Willpower",
        "1 / dot"
      ],
      [
        "Merits / Flaws",
        "Rating (Flaws max +7)"
      ]
    ],
    "xp": [
      [
        "New Ability",
        "3"
      ],
      [
        "Attribute",
        "current &times; 4"
      ],
      [
        "Ability",
        "current &times; 2"
      ],
      [
        "Numina Path",
        "new rating &times; 7 (New: 7)"
      ],
      [
        "New Ritual",
        "rating of the ritual"
      ],
      [
        "Secondary Numina",
        "21"
      ],
      [
        "Virtue / Humanity",
        "current &times; 2"
      ],
      [
        "Willpower",
        "current"
      ]
    ],
    "xpNote": "True Faith has no XP price: the Storyteller awards it (Hunters Hunted II p.83). Numina and ritual prices follow M20 Sorcerer p.105. For a Sorcerer or Psychic, pick that Human type to see their own creation rules. Sources for the Human sheet: the 20th Anniversary core rulebooks, Hunters Hunted II and M20 Sorcerer.",
    "specialties": "Attributes and Abilities rated 4+ gain a Specialty."
  },
"mortal_numina": {
    "book": "M20 Sorcerer",
    "creationTitle": "Creation Process (M20 Sorcerer)",
    "creation": [
      ["Attributes", "+6 / +4 / +3 priority dots", "Starts with 1 dot each (9 / 7 / 6 category totals; 22 total)"],
      ["Abilities", "11 / 7 / 4 (max 3 before Freebies)"],
      ["Numina", "5 dots, all Paths or all Phenomena"],
      ["Backgrounds", "5"],
      ["Freebie Points", "21"]
    ],
    "keyTraits": [
      ["Willpower", "Starts at 5"],
      ["Path limit", "No higher than the Ability it is based on"],
      ["Phenomenon limit", "Half of Willpower, rounded down"],
      ["Rituals", "One for each Path dot bought at creation, no higher than the Path. Take each lower level first."]
    ],
    "freebieTitle": "Freebie Point Costs (21 pts)",
    "freebie": [
      ["Attribute", "5 / dot"], ["Ability", "2 / dot"], ["Path / Phenomenon", "7 / dot"], ["Ritual", "3 each"],
      ["Background", "1 / dot"], ["Willpower", "1 / dot"], ["Merits / Flaws", "Rating (Flaws max +7)"]
    ],
    "xp": [
      ["New Ability", "3"], ["New Path / Phenomenon", "7"], ["Attribute", "new rating &times; 4"], ["Ability", "new rating &times; 2"],
      ["Path / Phenomenon", "new rating &times; 7"], ["New Ritual", "rating of the ritual"], ["Second kind of Numina", "21"],
      ["Background", "new rating &times; 3"], ["Willpower", "new rating"]
    ],
    "xpNote": "This book prices XP on the new rating, not the current one (M20 Sorcerer p.105).",
    "specialties": "Attributes, Abilities and Paths rated 4+ gain a Specialty."
  },
  "vampire": {
    "book": "Vampire: The Masquerade 20th Anniversary Edition (V20)",
    "creationTitle": "Creation Process (V20)",
    "creation": [
      [
        "Attributes",
        "+7 / +5 / +3 priority dots",
        "Starts with 1 dot each (10 / 8 / 6 category totals; 24 total)"
      ],
      [
        "Abilities",
        "13 / 9 / 5 (max 3 before Freebies)"
      ],
      [
        "Disciplines",
        "3"
      ],
      [
        "Backgrounds",
        "5"
      ],
      [
        "Virtues",
        "+7 dots",
        "Starts with 1 dot each (10 total across 3 Virtues)"
      ],
      [
        "Freebie Points",
        "15"
      ]
    ],
    "keyTraits": [
      [
        "Humanity / Path",
        "Conscience + Self-Control"
      ],
      [
        "Willpower",
        "Equal to Courage rating"
      ],
      [
        "Blood Pool",
        "13th Gen starts with Max 10, Spend 1/turn (adjusted by Generation Background)."
      ],
      [
        "Highest rating",
        "5 dots down to 8th Generation, then 6 (7th), 7 (6th), 8 (5th) and 9 (4th). Willpower and Humanity / Path go to 10 for everyone."
      ]
    ],
    "freebieTitle": "Freebie Point Costs (15 pts)",
    "freebie": [
      [
        "Attribute",
        "5 / dot"
      ],
      [
        "Ability",
        "2 / dot"
      ],
      [
        "Discipline",
        "7 / dot"
      ],
      [
        "Background",
        "1 / dot"
      ],
      [
        "Virtue",
        "2 / dot"
      ],
      [
        "Humanity / Path",
        "2 / dot"
      ],
      [
        "Willpower",
        "1 / dot"
      ],
      [
        "Merits / Flaws",
        "Rating (Flaws max +7)"
      ]
    ],
    "xp": [
      [
        "New Ability",
        "3"
      ],
      [
        "New Discipline / Path",
        "10 / 7"
      ],
      [
        "Attribute",
        "current &times; 4"
      ],
      [
        "Ability",
        "current &times; 2"
      ],
      [
        "Clan Discipline",
        "current &times; 5"
      ],
      [
        "Other Discipline",
        "current &times; 7"
      ],
      [
        "Secondary Path",
        "current &times; 4"
      ],
      [
        "Virtue / Humanity / Path",
        "current &times; 2"
      ],
      [
        "Willpower",
        "current"
      ]
    ],
    "xpNote": "Caitiff have no Clan Disciplines and pay current &times; 6 for any Discipline. Raising a Virtue with XP does not raise Humanity, Path or Willpower (V20 p.124).",
    "specialties": "Attributes and Abilities rated 4+ gain a Specialty."
  },
  "werewolf": {
    "book": "Werewolf: The Apocalypse 20th Anniversary Edition (W20)",
    "creationTitle": "Creation Process (W20)",
    "creation": [
      [
        "Attributes",
        "+7 / +5 / +3 priority dots",
        "Starts with 1 dot each (10 / 8 / 6 category totals; 24 total)"
      ],
      [
        "Abilities",
        "13 / 9 / 5 (max 3 before Freebies)"
      ],
      [
        "Gifts",
        "3 (1 Breed, 1 Auspice, 1 Tribe)"
      ],
      [
        "Backgrounds",
        "5"
      ],
      [
        "Freebie Points",
        "15"
      ]
    ],
    "keyTraits": [
      [
        "Rage",
        "By Auspice (Ragabash 1 to Ahroun 5)"
      ],
      [
        "Gnosis",
        "By Breed (Homid 1, Metis 3, Lupus 5)"
      ],
      [
        "Willpower &amp; Renown",
        "Determined by Tribe &amp; Auspice."
      ]
    ],
    "freebieTitle": "Freebie Point Costs (15 pts)",
    "freebie": [
      [
        "Attribute",
        "5 / dot"
      ],
      [
        "Ability",
        "2 / dot"
      ],
      [
        "Gift (Level 1)",
        "7 / Gift"
      ],
      [
        "Background",
        "1 / dot"
      ],
      [
        "Rage",
        "1 / dot"
      ],
      [
        "Gnosis",
        "2 / dot"
      ],
      [
        "Willpower",
        "1 / dot"
      ],
      [
        "Merits / Flaws",
        "Rating (Flaws max +7)"
      ]
    ],
    "xp": [
      [
        "New Ability",
        "3"
      ],
      [
        "Attribute",
        "current &times; 4"
      ],
      [
        "Ability",
        "current &times; 2"
      ],
      [
        "In-Breed/Auspice/Tribe Gift",
        "level &times; 3"
      ],
      [
        "Outside Gift",
        "level &times; 5"
      ],
      [
        "Rage",
        "current"
      ],
      [
        "Gnosis",
        "current &times; 2"
      ],
      [
        "Willpower",
        "current"
      ],
      [
        "Totem Background",
        "2 per point"
      ]
    ],
    "specialties": "Attributes and Abilities rated 4+ gain a Specialty."
  },
  "mage": {
    "book": "Mage: The Ascension 20th Anniversary Edition (M20)",
    "creationTitle": "Creation Process (M20)",
    "creation": [
      [
        "Attributes",
        "+7 / +5 / +3 priority dots",
        "Starts with 1 dot each (10 / 8 / 6 category totals; 24 total)"
      ],
      [
        "Abilities",
        "13 / 9 / 5 (max 3 before Freebies)"
      ],
      [
        "Spheres",
        "6 (min 1 in Affinity Sphere)"
      ],
      [
        "Backgrounds",
        "7"
      ],
      [
        "Freebie Points",
        "15"
      ]
    ],
    "keyTraits": [
      [
        "Arete",
        "Starts at 1 (max 3 at creation; caps Spheres)"
      ],
      [
        "Willpower",
        "Starts at 5"
      ],
      [
        "Quintessence",
        "Starts equal to Avatar rating."
      ]
    ],
    "freebieTitle": "Freebie Point Costs (15 pts)",
    "freebie": [
      [
        "Attribute",
        "5 / dot"
      ],
      [
        "Ability",
        "2 / dot"
      ],
      [
        "Sphere",
        "7 / dot"
      ],
      [
        "Arete",
        "4 / dot (max 3)"
      ],
      [
        "Background",
        "1 / dot"
      ],
      [
        "Willpower",
        "1 / dot"
      ],
      [
        "Quintessence",
        "1 / 4 pts"
      ],
      [
        "Merits / Flaws",
        "Rating (Flaws max +7)"
      ]
    ],
    "xp": [
      [
        "New Ability",
        "3"
      ],
      [
        "New Sphere",
        "10"
      ],
      [
        "Attribute",
        "current &times; 4"
      ],
      [
        "Ability",
        "current &times; 2"
      ],
      [
        "Affinity Sphere",
        "current &times; 7"
      ],
      [
        "Other Sphere",
        "current &times; 8"
      ],
      [
        "Arete",
        "current &times; 8"
      ],
      [
        "Background (ST approval)",
        "current &times; 3 (&times; 6 for double-cost ones)"
      ],
      [
        "Willpower",
        "current"
      ]
    ],
    "specialties": "Attributes, Abilities, and Spheres rated 4+ gain a Specialty."
  },
  "changeling": {
    "book": "Changeling: The Dreaming 20th Anniversary Edition (C20)",
    "creationTitle": "Creation Process (C20)",
    "creation": [
      [
        "Attributes",
        "+7 / +5 / +3 priority dots",
        "Starts with 1 dot each (10 / 8 / 6 category totals; 24 total)"
      ],
      [
        "Abilities",
        "13 / 9 / 5 (max 3 before Freebies)"
      ],
      [
        "Arts",
        "3"
      ],
      [
        "Realms",
        "5"
      ],
      [
        "Backgrounds",
        "5"
      ],
      [
        "Freebie Points",
        "15"
      ]
    ],
    "keyTraits": [
      [
        "Base Pools",
        "Glamour 4, Willpower 4, Banality 3. Then add your Seeming: Childling +1 Glamour; Wilder +1 Glamour or +1 Willpower; Grump +1 Willpower."
      ],
      [
        "Health",
        "Chimerical damage knocks unconscious; Real damage can kill."
      ]
    ],
    "freebieTitle": "Freebie Point Costs (15 pts)",
    "freebie": [
      [
        "Attribute",
        "5 / dot"
      ],
      [
        "Ability",
        "2 / dot"
      ],
      [
        "Art",
        "5 / dot"
      ],
      [
        "Realm",
        "2 / dot"
      ],
      [
        "Background",
        "1 / dot"
      ],
      [
        "Glamour",
        "3 / dot"
      ],
      [
        "Willpower",
        "1 / dot"
      ],
      [
        "Merits / Flaws",
        "Rating (Flaws max +7)"
      ]
    ],
    "xp": [
      [
        "New Ability",
        "3"
      ],
      [
        "New Art / New Realm",
        "7 / 5"
      ],
      [
        "Attribute",
        "current &times; 4"
      ],
      [
        "Ability",
        "current &times; 2"
      ],
      [
        "Art",
        "current &times; 4"
      ],
      [
        "Realm",
        "current &times; 3"
      ],
      [
        "Glamour",
        "current &times; 3"
      ],
      [
        "Willpower",
        "current &times; 2"
      ]
    ],
    "specialties": "Attributes and Abilities rated 4+ gain a Specialty."
  },
  "wraith": {
    "book": "Wraith: The Oblivion 20th Anniversary Edition (Wr20)",
    "creationTitle": "Creation Process (Wr20)",
    "creation": [
      [
        "Attributes",
        "+7 / +5 / +3 priority dots",
        "Starts with 1 dot each (10 / 8 / 6 category totals; 24 total)"
      ],
      [
        "Abilities",
        "13 / 9 / 5 (max 3 before Freebies)"
      ],
      [
        "Arcanoi",
        "5 (min 1 in Guild Arcanos)"
      ],
      [
        "Backgrounds",
        "7"
      ],
      [
        "Passions / Fetters",
        "10 / 10 (max 5 each)"
      ],
      [
        "Freebie Points",
        "15"
      ]
    ],
    "keyTraits": [
      [
        "Corpus",
        "10 (Permanent)"
      ],
      [
        "Willpower",
        "Starts at 5"
      ],
      [
        "Pathos",
        "Starts at 5 + Memoriam rating (max 10)."
      ]
    ],
    "freebieTitle": "Freebie Point Costs (15 pts)",
    "freebie": [
      [
        "Attribute",
        "5 / dot"
      ],
      [
        "Ability",
        "2 / dot"
      ],
      [
        "Arcanos",
        "5 / dot"
      ],
      [
        "Background",
        "1 / dot"
      ],
      [
        "Passion",
        "2 / dot"
      ],
      [
        "Fetter / Pathos / Willpower",
        "1 / dot"
      ],
      [
        "Merits / Flaws",
        "Rating (Flaws max +7)"
      ]
    ],
    "xp": [
      [
        "New Ability",
        "3"
      ],
      [
        "New Arcanos (Guild)",
        "7 (5)"
      ],
      [
        "New Passion / Fetter / Background",
        "Special (Storyteller approval)"
      ],
      [
        "Attribute",
        "current &times; 4"
      ],
      [
        "Ability",
        "current &times; 2"
      ],
      [
        "Arcanos",
        "current &times; 3"
      ],
      [
        "Passion / Fetter / Background",
        "Special (Storyteller approval)"
      ],
      [
        "Pathos",
        "current &times; 2"
      ],
      [
        "Willpower",
        "current"
      ]
    ],
    "specialties": "Attributes and Abilities rated 4+ gain a Specialty."
  }
};

/** Werewolf form attribute modifiers (quoted from the W20 form tables by the maintainer). */
export const WEREWOLF_FORMS = {
  homid: {
    label: 'Homid', shift: 6,
    str: 0, dex: 0, sta: 0, man: 0, app: 0,
    summary: 'Base Form · No attribute modifiers'
  },
  glabro: {
    label: 'Glabro', shift: 7,
    str: 2, dex: 0, sta: 2, man: -2, app: -1,
    summary: 'Str +2 · Sta +2 · Man -2 · App -1 · Shift diff. 7'
  },
  crinos: {
    label: 'Crinos', shift: 6,
    str: 4, dex: 1, sta: 3, man: 'zero', app: 'zero',
    summary: 'Str +4 · Dex +1 · Sta +3 · Man 0 · App 0 · Claws, Bite Str+1 Agg · Shift diff. 6'
  },
  hispo: {
    label: 'Hispo', shift: 7,
    str: 3, dex: 2, sta: 3, man: 'zero', app: 0,
    summary: 'Str +3 · Dex +2 · Sta +3 · Man 0 · Bite Str+2, Claws Str+1 Agg · Perception diff. -1 · Shift diff. 7'
  },
  lupus: {
    label: 'Lupus', shift: 6,
    str: 1, dex: 2, sta: 2, man: 'zero', app: 0,
    summary: 'Str +1 · Dex +2 · Sta +2 · Man 0 · Bite Str+1 Agg · Perception diff. -2 · Shift diff. 6'
  }
};

/** Health track wound levels (Bruised → Incapacitated). Used by the sheet badge and the dice roller. */
export const WOUND_LEVELS = [
  { penalty: 0,   label: 'Healthy (0)',    short: '0',     incapacitated: false },
  { penalty: -1,  label: 'Hurt (-1)',      short: '-1',    incapacitated: false },
  { penalty: -1,  label: 'Injured (-1)',   short: '-1',    incapacitated: false },
  { penalty: -2,  label: 'Wounded (-2)',   short: '-2',    incapacitated: false },
  { penalty: -2,  label: 'Mauled (-2)',    short: '-2',    incapacitated: false },
  { penalty: -5,  label: 'Crippled (-5)',  short: '-5',    incapacitated: false },
  { penalty: -99, label: 'Incapacitated',  short: 'Incap', incapacitated: true }
];

/** Sheet badge text and CSS class per wound level index. */
export const HEALTH_PENALTIES = [
  { label: 'Healthy (0)', cls: '' },
  { label: '-1 Penalty', cls: 'penalty-low' },
  { label: '-1 Penalty', cls: 'penalty-low' },
  { label: '-2 Penalty', cls: 'penalty-low' },
  { label: '-2 Penalty', cls: 'penalty-low' },
  { label: '-5 Penalty', cls: 'penalty-high' },
  { label: 'Incapacitated', cls: 'penalty-high' }
];

/** V20 Blood Pool by Generation: maximum pool and blood spendable per turn. */
export const VAMPIRE_GENERATION = {
  15: { max: 10, perTurn: '1/turn' },
  14: { max: 10, perTurn: '1/turn' },
  13: { max: 10, perTurn: '1/turn' },
  12: { max: 11, perTurn: '1/turn' },
  11: { max: 12, perTurn: '1/turn' },
  10: { max: 13, perTurn: '1/turn' },
  9:  { max: 14, perTurn: '2/turn' },
  8:  { max: 15, perTurn: '3/turn' },
  7:  { max: 20, perTurn: '4/turn' },
  6:  { max: 30, perTurn: '6/turn' },
  5:  { max: 40, perTurn: '8/turn' },
  4:  { max: 50, perTurn: '10/turn' }
};

/** Storyteller system constants. */
export const DICE_RULES = {
  maxPool: 50,
  minDifficulty: 2,
  maxDifficulty: 10,
  defaultDifficulty: 6,
  specialtyTenCountsAs: 2,
  willpowerAutoSuccesses: 1,
  tiers: ['', 'Marginal', 'Moderate', 'Complete', 'Exceptional', 'Phenomenal'],
  /** Initiative = 1d10 + Dexterity + Wits (wound penalty optional, default on). */
  initiative: { die: 10 }
};

/**
 * Wraith Catharsis: the Shadow may attempt a Catharsis roll when temporary Angst
 * EXCEEDS permanent Willpower (strictly greater than).
 */
export const WRAITH_CATHARSIS = { comparison: 'exceeds' };

/**
 * Values checked only against secondary sources. Confirm in the books, then delete the entry.
 */
export const UNVERIFIED = [
  'wraith.xp Pathos x2: not yet confirmed against Wr20'
];

/**
 * Starting dots at character creation, used by the passive creation counter in the guide
 * drawer. Nothing is blocked: dots above these numbers are shown as "over" (paid with
 * Freebie Points or XP). Attribute numbers are the priority dots added on top of the free
 * first dot; the player chooses which category gets which priority. Virtues include the
 * free first dot in each (3 + 7 = 10). `cost` is the Freebie cost per dot above the limit
 * (from SPLAT_RULES[...].freebie). `rowName` splits one table by row name (Wraith Passions
 * and Fetters share a table: rows named "Fetter…" count as Fetters, the rest as Passions).
 */
export const CREATION_LIMITS = {
  mortal: { attributes: [6, 4, 3], abilities: [13, 9, 5], attrCost: 5, abilCost: 2, freebies: 21, traits: [
    { label: 'Numina', prefixes: ['mortal_adv_0_'], limit: 0, cost: 7 },
    { label: 'True Faith', ids: ['mortal_faith_dots'], limit: 0, cost: 7, freebieMax: 1 },
    { label: 'Backgrounds', prefixes: ['mortal_adv_1_'], limit: 5, cost: 1 },
    { label: 'Virtues', prefixes: ['mortal_adv_2_'], limit: 10, cost: 2 }
  ] },
  mortal_numina: { attributes: [6, 4, 3], abilities: [11, 7, 4], attrCost: 5, abilCost: 2, freebies: 21, traits: [
    { label: 'Numina', prefixes: ['mortal_adv_0_'], limit: 5, cost: 7 },
    { label: 'True Faith', ids: ['mortal_faith_dots'], limit: 0, cost: 7, freebieMax: 1 },
    { label: 'Backgrounds', prefixes: ['mortal_adv_1_'], limit: 5, cost: 1 }
  ] },
  vampire: { attributes: [7, 5, 3], abilities: [13, 9, 5], attrCost: 5, abilCost: 2, freebies: 15, traits: [
    { label: 'Disciplines', prefixes: ['vampire_adv_0_'], limit: 3, cost: 7 },
    { label: 'Backgrounds', prefixes: ['vampire_adv_1_'], limit: 5, cost: 1 },
    { label: 'Virtues', prefixes: ['vampire_adv_2_'], limit: 10, cost: 2 }
  ] },
  werewolf: { attributes: [7, 5, 3], abilities: [13, 9, 5], attrCost: 5, abilCost: 2, freebies: 15, traits: [
    { label: 'Backgrounds', prefixes: ['werewolf_adv_0_'], limit: 5, cost: 1 },
    { label: 'Gifts', prefixes: ['werewolf_adv_1_', 'werewolf_adv_2_'], limit: 3, cost: 7 }
  ] },
  mage: { attributes: [7, 5, 3], abilities: [13, 9, 5], attrCost: 5, abilCost: 2, freebies: 15, traits: [
    { label: 'Spheres', prefixes: ['mage_adv_0_'], limit: 6, cost: 7 },
    { label: 'Backgrounds', prefixes: ['mage_adv_1_'], limit: 7, cost: 1, double: /sanctum|laborator|enhancement|totem/i },
    { label: 'Arete', ids: ['mage_arete_dots'], limit: 1, cost: 4 }
  ] },
  changeling: { attributes: [7, 5, 3], abilities: [13, 9, 5], attrCost: 5, abilCost: 2, freebies: 15, traits: [
    { label: 'Backgrounds', prefixes: ['changeling_adv_0_'], limit: 5, cost: 1 },
    { label: 'Arts', prefixes: ['changeling_adv_1_'], limit: 3, cost: 5 },
    { label: 'Realms', prefixes: ['changeling_adv_2_'], limit: 5, cost: 2 }
  ] },
  wraith: { attributes: [7, 5, 3], abilities: [13, 9, 5], attrCost: 5, abilCost: 2, freebies: 15, traits: [
    { label: 'Backgrounds', prefixes: ['wraith_adv_0_'], limit: 7, cost: 1 },
    { label: 'Arcanoi', prefixes: ['wraith_adv_1_'], limit: 5, cost: 5 },
    { label: 'Passions', prefixes: ['wraith_adv_2_'], limit: 10, cost: 2, rowName: name => !/^\s*fetter/i.test(name) },
    { label: 'Fetters', prefixes: ['wraith_adv_2_'], limit: 10, cost: 1, rowName: name => /^\s*fetter/i.test(name) }
  ] }
};

/**
 * Starting value of each pool, for the Freebie estimate. `base(d, start, state)` returns the
 * number, or null while the choice it depends on (Breed, Auspice, Tribe, Seeming) is blank.
 */
export const POOL_BASES = {
  mortal: [
    { label: 'Humanity', id: 'mortal_humanity_dots', cost: 2, base: d => d('mortal_adv_2_conscience') + d('mortal_adv_2_self-control') },
    { label: 'Willpower', id: 'mortal_wp_dots', cost: 1, base: (d, start, state) => d('mortal_adv_2_courage') + faithDots(state) }
  ],
  mortal_numina: [
    { label: 'Willpower', id: 'mortal_wp_dots', cost: 1, base: () => 5 }
  ],
  vampire: [
    { label: 'Humanity / Path', id: 'vampire_path_dots', cost: 2, base: d => d('vampire_adv_2_conscience_/_conviction') + d('vampire_adv_2_self-control_/_instinct') },
    { label: 'Willpower', id: 'vampire_wp_dots', cost: 1, base: d => d('vampire_adv_2_courage') }
  ],
  werewolf: [
    { label: 'Rage', id: 'werewolf_rage_dots', cost: 1, base: (d, start) => start('werewolf_rage_dots') },
    { label: 'Gnosis', id: 'werewolf_gnosis_dots', cost: 2, base: (d, start) => start('werewolf_gnosis_dots') },
    { label: 'Willpower', id: 'werewolf_wp_dots', cost: 1, base: (d, start) => start('werewolf_wp_dots') }
  ],
  mage: [
    { label: 'Willpower', id: 'mage_wp_dots', cost: 1, base: () => 5 }
  ],
  changeling: [
    { label: 'Glamour', id: 'changeling_glamour_dots', cost: 3, base: (d, start) => start('changeling_glamour_dots') },
    { label: 'Willpower', id: 'changeling_wp_dots', cost: 1, base: (d, start) => start('changeling_wp_dots') }
  ],
  wraith: [
    { label: 'Willpower', id: 'wraith_wp_dots', cost: 1, base: () => 5 }
  ]
};

/**
 * XP cost of raising a trait past creation, for the "XP beyond creation" estimate in the
 * guide drawer. Same numbers as SPLAT_RULES[...].xp. `mult` is the multiplier on the current
 * rating; `new` is the price of the first dot; `perItem` prices a whole Gift by its level.
 * `xp: null` means the line sets no XP price (Storyteller's call). Where the sheet can't
 * tell which rate applies, the cheaper one is used and named in `assumed`.
 * `baseEach` is a free dot every trait in the group starts with (Virtues).
 */
export const XP_ESTIMATE = {
  mortal: {
    attr: { mult: 4 }, abil: { new: 3, mult: 2 },
    traits: {
      'Numina': { new: 7, mult: 7, byNew: true },
      'True Faith': { xp: null },
      'Backgrounds': { xp: null },
      'Virtues': { mult: 2, baseEach: 1 }
    },
    pools: { 'Humanity': { mult: 2 }, 'Willpower': { mult: 1 } },
    assumed: []
  },
  mortal_numina: {
    attr: { mult: 4, byNew: true }, abil: { new: 3, mult: 2, byNew: true },
    traits: {
      'Numina': { new: 7, mult: 7, byNew: true },
      'True Faith': { xp: null },
      'Backgrounds': { new: 3, mult: 3, byNew: true }
    },
    pools: { 'Willpower': { mult: 1, byNew: true } },
    assumed: []
  },
  vampire: {
    attr: { mult: 4 }, abil: { new: 3, mult: 2 },
    traits: {
      'Disciplines': { new: 10, mult: 5 },
      'Backgrounds': { xp: null },
      'Virtues': { mult: 2, baseEach: 1 }
    },
    pools: { 'Humanity / Path': { mult: 2 }, 'Willpower': { mult: 1 } },
    assumed: ['every Discipline priced as a Clan Discipline (×5)']
  },
  werewolf: {
    attr: { mult: 4 }, abil: { new: 3, mult: 2 },
    traits: {
      'Backgrounds': { xp: null },
      'Gifts': { perItem: 3, startLevel: 1 }
    },
    pools: { 'Rage': { mult: 1 }, 'Gnosis': { mult: 2 }, 'Willpower': { mult: 1 } },
    assumed: ['every Gift priced as in-Breed/Auspice/Tribe (level ×3)']
  },
  mage: {
    attr: { mult: 4 }, abil: { new: 3, mult: 2 },
    traits: {
      'Spheres': { new: 10, mult: 7 },
      'Backgrounds': { mult: 3, approval: true },
      'Arete': { mult: 8 }
    },
    pools: { 'Willpower': { mult: 1 } },
    assumed: ['every Sphere priced as the Affinity Sphere (×7)']
  },
  changeling: {
    attr: { mult: 4 }, abil: { new: 3, mult: 2 },
    traits: {
      'Backgrounds': { xp: null },
      'Arts': { new: 7, mult: 4 },
      'Realms': { new: 5, mult: 3 }
    },
    pools: { 'Glamour': { mult: 3 }, 'Willpower': { mult: 2 } },
    assumed: []
  },
  wraith: {
    attr: { mult: 4 }, abil: { new: 3, mult: 2 },
    traits: {
      'Backgrounds': { xp: null },
      'Arcanoi': { new: 7, mult: 3 },
      'Passions': { xp: null },
      'Fetters': { xp: null }
    },
    pools: { 'Willpower': { mult: 1 } },
    assumed: []
  }
};
