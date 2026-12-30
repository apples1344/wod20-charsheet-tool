/**
 * starters.js: what a new player can pick from where the sheet has an empty line. No DOM.
 * Names and pages come from the books; every description is this project's own short wording, and what a thing does in
 * full stays in the book. Pages: W20 p.152-200, M20 Sorcerer p.12-14, 18-52, 80-95, 104, M20 p.566-586, V20 p.49-73,
 * C20 p.89-113. Wraith: that book was not opened, so it has names of powers everyone knows, and no pages.
 */

import { pathFacts } from './paths.js';
import { mixed } from './quickstart.js';

/* ---------- level 1 Gifts ---------- */

export const GIFTS = {
  'Apecraft’s Blessings': [152, 'Your tools seem to help you.'], 'City Running': [152, 'Climb and cross a city like a jungle.'], 'Master of Fire': [152, 'Fire hurts you far less.'], Persuasion: [153, 'People find you easy to believe.'], 'Smell of Man': [153, 'Wild animals fear your scent.'],
  'Create Element': [155, 'Call up a little fire, water, air or earth.'], 'Primal Anger': [156, 'Hurt yourself to gain Rage.'], 'Rat Head': [156, 'Squeeze through tiny gaps.'], 'Sense Wyrm': [156, 'Notice when something is corrupted.'], Shed: [156, 'Slip out of grips and ropes.'],
  'Hare’s Leap': [158, 'Jump much farther than you should.'], 'Heightened Senses': [158, 'Smell, hear and see like a wolf.'], 'Sense Prey': [159, 'Find food for your pack anywhere.'], 'Predator’s Arsenal': [159, 'Claws and teeth while you look human.'], 'Prey Mind': [159, 'Think like the hunted, to get away or hide.'],
  'Blur of the Milky Eye': [161, 'Turn into a shape people overlook.'], 'Infectious Laughter': [161, 'Your laugh makes others drop their anger.'], 'Liar’s Face': [161, 'Say the truth and nobody believes it.'], 'Open Seal': [161, 'Open almost any lock.'], 'Scent of Running Water': [161, 'Leave no smell to follow.'],
  'Mother’s Touch': [164, 'Heal others with your hands.'], 'Spirit Snare': [164, 'Tangle an unfriendly spirit.'], 'Spirit Speech': [164, 'Talk with any spirit.'], 'Umbral Tether': [164, 'Always find your way out of the spirit world.'],
  'Fangs of Judgment': [166, 'Bite harder against those who broke faith.'], 'Resist Pain': [166, 'Ignore your wounds for a while.'], 'Scent of the True Form': [166, 'Smell what somebody really is.'], 'Truth of Gaia': [166, 'Hear whether someone is lying.'],
  'Beast Speech': [169, 'Talk with animals.'], 'Call of the Wyld': [169, 'A howl that carries for miles and moves hearts.'], Mindspeak: [169, 'Link minds and talk without a sound.'], 'Perfect Recall': [169, 'Remember any moment exactly.'],
  'Falling Touch': [170, 'Knock somebody down with a touch.'], Inspiration: [171, 'Steady your friends in a fight.'], 'Pack Tactics': [171, 'Your pack fights better as a team.'], 'Razor Claws': [171, 'Sharpen your claws to cut deeper.'], 'Spur Claws': [171, 'Leave a claw behind in the wound.'],
  'Breath of the Wyld': [173, 'Fill someone with energy and a clear head.'], 'Man’s Skin': [173, 'Pass as a man for a while.'], 'Wyld Resurgence': [173, 'Your wounds close faster.'],
  Cooking: [174, 'Make a meal out of any trash.'], 'Desperate Strength': [174, 'Trade bruises for sudden strength.'], 'Resist Toxin': [174, 'Poison and drink barely touch you.'], 'Scent of Sweet Honey': [174, 'Make somebody a magnet for bugs.'], 'Trash is Treasure': [175, 'Broken things work again for a time.'],
  'Brother’s Scent': [177, 'Fit in so well that nobody looks twice.'], 'Jam Weapon': [177, 'Guns nearby stop working.'], Mercy: [177, 'Fight hard and kill nobody.'],
  'Faerie Light': [178, 'A floating light to guide or to mislead.'], 'Two Tongues': [179, 'Tell two people two things at once.'],
  'Lightning Reflexes': [180, 'Go on the defensive without effort.'], 'Visage of Fenris': [180, 'Look bigger and scarier than you are.'],
  'Control Simple Machine': [182, 'Doors, levers and bolts obey you.'], Diagnostics: [182, 'See at once what is broken.'], 'Plug and Play': [183, 'Make devices work together that should not.'], 'Trick Shot': [183, 'Shoot like a circus star, not to wound.'],
  'Eye of the Hunter': [185, 'Spot the strongest and weakest in a group.'], 'Hidden Killer': [185, 'Leave no trace on a body.'], 'Wolf at the Door': [185, 'Make a human dread the wilds.'],
  'Aura of Confidence': [188, 'Nobody can read a weakness in you.'], 'Fatal Flaw': [188, 'See where to strike an enemy.'], 'Seizing the Edge': [188, 'You win every tie.'], 'Shadow Weaving': [188, 'Stretch and shape shadows.'], 'Whisper Catching': [189, 'Overhear what is whispered.'],
  'Heavens’ Guidance': [191, 'You never get lost.'], Silence: [191, 'Move without a sound.'], 'Speed of Thought': [191, 'Run twice as fast.'], 'Visions of Duat': [191, 'See and hear the dead.'],
  'Eye of the Falcon': [193, 'See far and aim well.'], 'Falcon’s Grasp': [193, 'A grip nobody breaks.'], 'Lambent Flame': [193, 'Shine with silver light that dazzles foes.'],
  Balance: [195, 'Walk any ledge or rope.'], Channeling: [195, 'Put all your anger into one act.'], 'Iron Resolve': [195, 'Your Willpower counts for more.'],
  'Sense Magic': [196, 'Feel when magic is near.'], Shroud: [197, 'Darkness only you see through.'], 'Spirit of the Lizard': [197, 'Climb walls and ceilings.'],
  'Beat of the Heart-Drum': [199, 'Always know where your prey is.'], 'Call the Breeze': [199, 'Send a cold wind where you want it.'], Camouflage: [199, 'Blend into the wild.'], 'Ice Echo': [200, 'Make a mirror copy of yourself.']
};
const same = (s) => s.split(', ');
export const GIFT_SOURCES = {
  Homid: same('Apecraft’s Blessings, City Running, Master of Fire, Persuasion, Smell of Man'), Metis: same('Create Element, Primal Anger, Rat Head, Sense Wyrm, Shed'), Lupus: same('Hare’s Leap, Heightened Senses, Sense Prey, Predator’s Arsenal, Prey Mind'),
  Ragabash: same('Blur of the Milky Eye, Infectious Laughter, Liar’s Face, Open Seal, Scent of Running Water'), Theurge: same('Mother’s Touch, Sense Wyrm, Spirit Snare, Spirit Speech, Umbral Tether'),
  Philodox: same('Fangs of Judgment, Persuasion, Resist Pain, Scent of the True Form, Truth of Gaia'), Galliard: same('Beast Speech, Call of the Wyld, Heightened Senses, Mindspeak, Perfect Recall'), Ahroun: same('Falling Touch, Inspiration, Pack Tactics, Razor Claws, Spur Claws'),
  'Black Fur': same('Breath of the Wyld, Man’s Skin, Heightened Senses, Sense Wyrm, Wyld Resurgence'), 'Bone Gnawer': same('Cooking, Desperate Strength, Resist Toxin, Scent of Sweet Honey, Trash is Treasure'),
  'Children of Gaia': same('Brother’s Scent, Jam Weapon, Mercy, Mother’s Touch, Resist Pain'), Fianna: same('Faerie Light, Hare’s Leap, Persuasion, Resist Toxin, Two Tongues'), Fenris: same('Lightning Reflexes, Master of Fire, Razor Claws, Resist Pain, Visage of Fenris'),
  'Glass Walker': same('Control Simple Machine, Diagnostics, Persuasion, Plug and Play, Trick Shot'), 'Red Talon': same('Beast Speech, Eye of the Hunter, Hidden Killer, Scent of Running Water, Wolf at the Door'),
  'Shadow Lord': same('Aura of Confidence, Fatal Flaw, Seizing the Edge, Shadow Weaving, Whisper Catching'), 'Silent Strider': same('Heavens’ Guidance, Sense Wyrm, Silence, Speed of Thought, Visions of Duat'),
  'Silver Fang': same('Eye of the Falcon, Falcon’s Grasp, Inspiration, Lambent Flame, Sense Wyrm'), Stargazer: same('Balance, Channeling, Falling Touch, Iron Resolve, Sense Wyrm'), Uktena: same('Sense Magic, Sense Wyrm, Shroud, Spirit of the Lizard, Spirit Speech'),
  Wendigo: same('Beat of the Heart-Drum, Call the Breeze, Camouflage, Ice Echo, Resist Pain')
};

/* ---------- Sorcerers ---------- */

/** { Path: [[name, level, line]] }: the sample rituals of M20 Sorcerer. Paths without any use the two general ones below. */
export const RITUALS = {
  Conjuration: [['Object Permanence', 2, 'Bind a thing so it comes when called.'], ['Always Armed', 3, 'Pull a weapon out of nowhere.'], ['Shitstorm', 3, 'A whirl of junk shields you from shots.'], ['Extraction', 4, 'Yank a friend out of danger.']],
  Conveyance: [['Sprint', 1, 'Run far faster for a short while.'], ['Teleport Ward', 2, 'Nobody can teleport in.'], ['Get Me the Heck Outta Here!', 3, 'Jump back home at once.'], ['Information Superhighway', 4, 'Travel along the network.'], ['Teleportal', 5, 'A lasting door between two places.']],
  Alchemy: [ // the book leaves its recipes without names, so these names are ours (p.19-20)
    ['Sleeping powder', 1, 'Mixed in a drink, it knocks someone out.'], ['Painkiller', 1, 'Keep going with a small wound.'], ['Sobering tonic', 1, 'Clear a drunk head at once.'],
    ['Runner’s draught', 2, 'Run much faster, and pay for it later.'], ['Vision drug', 2, 'See strange, symbolic things.'], ['Night-shift tonic', 2, 'A week with hardly any sleep.'],
    ['Wonder metal', 3, 'Light, strong and forever sharp.'], ['Revealing dust', 3, 'Show what is hidden or false.'],
    ['Fire bullet', 4, 'A shot that bursts into flame.'], ['Ghost-sight salve', 4, 'See the dead for a night.'], ['Slow-aging cure', 4, 'Hold back the years while you take it.'],
    ['Beast repellent', 5, 'Shapeshifters can’t stand near you.'], ['Vampire’s vigor', 5, 'A monster’s strength, and its temper.'], ['Powder of mending', 5, 'Wounds close while you watch.']
  ],
  Enchantment: [ // likewise, apart from the one the book names (p.27-29)
    ['Candle of favor', 1, 'Opens a door while it burns.'], ['Restful toy', 1, 'Whoever sleeps beside it sleeps well.'], ['Keeping frame', 1, 'A paper inside never ages.'],
    ['Enhance Craftsmanship', 2, 'Make an ordinary thing perfect.'], ['Lucky flask', 2, 'Stops one bullet.'], ['Warning charm', 2, 'Tells you when a friend is in danger.'],
    ['Running shoes', 3, 'Nobody catches you.'], ['Ghost sword', 3, 'A blade that cuts the dead.'], ['Healing salve', 3, 'Closes ordinary wounds.'],
    ['Ward amulet', 4, 'Weakens spells aimed at you.'], ['Silver torc', 4, 'Inhuman strength while you wear it.'], ['Reading book', 4, 'Turns any language into yours.'],
    ['Bottomless purse', 5, 'There is always a little money in it.'], ['Silent cloak', 5, 'Not one sound while you move.'], ['Life amulet', 5, 'Takes the blow, and years of your life.']
  ],
  Fascination: [['Eldritch Mark', 1, 'Break someone’s will until they adore you.'], ['Belle/Beau/Bright of the Ball', 3, 'All eyes on you at the party.'], ['Love Potion Number 9', 4, 'A potion that plants affection.']],
  Fortune: [['Death Curse', 1, 'A last curse, paid with your life.'], ['Step on a Crack', 2, 'Cracks in the ground bring them bad luck.'], ['Bashert', 3, 'Two people keep running into each other.'], ['Freudian Slip', 4, 'They blurt out what they think.'], ['Generational Wealth', 5, 'A family fortune, at a terrible price.']],
  Healing: [['Healing Slumber', 1, 'Sleep heals bruises overnight.'], ['Jolt', 2, 'Wake someone who is out cold.'], ['Mike’s Cure-All', 3, 'Flush out poison and drugs.'], ['Humor Alignment', 4, 'Cure a lasting illness.']],
  Hellfire: [['Fire’s Weal', 2, 'Protect somebody from flames.'], ['Hellblade', 2, 'Set your blade on fire.'], ['Purification of the Inferno', 3, 'Burn everything around you.'], ['Smoldering Ruin', 5, 'Bring down a whole building.']],
  Illusion: [['Cruel Whispers', 2, 'Voices that wear someone down.'], ['Hard-Light Constructs', 3, 'Fake scenery you can touch.'], ['Instant Feast', 4, 'A meal that is not really there.'], ['Oubliette', 5, 'Lock a mind in a false place.']],
  Maelstroms: [['Rest in Peace', 2, 'Put ghosts nearby to sleep.'], ['Calm Above, Hell Below', 3, 'Send a storm down to the dead.'], ['Shelter for the Dead', 5, 'Keep ghosts safe in the worst storm.']],
  'Mortal Necromancy': [['Deathsight', 1, 'See the world ghosts live in.'], ['Wrapped in a Shroud', 3, 'Thicken the wall between living and dead.'], ['Forced Medium', 4, 'Open somebody up to ghosts.'], ['Steal Life', 5, 'Take the life out of a person.']],
  Necronics: [['Shroud Bubble', 3, 'A safe circle no ghost can enter.'], ['Shut It Down', 3, 'Quiet a haunted building.'], ['Doxxing', 4, 'Read who a ghost was.'], ['Overwrite', 5, 'Rewrite a ghost like a file.']],
  Oneiromancy: [['Symbol Interpretation', 1, 'Read what a dream means.'], ['Bedtime Story', 2, 'Enter a dream on your own terms.'], ['Invade Demesne', 3, 'Break into a private dream realm.'], ['Dream Scream', 4, 'One message in many dreams.']],
  'Quintessence Manipulation': [['Quintessence Infusion', 2, 'Store raw magic for later.'], ['Shape Quintessence', 3, 'Change the mood of a place.']],
  Shadows: [['Lifting Shadows', 1, 'See what the dark hides.'], ['Grip of Shades', 3, 'Shadows grab your enemy.']],
  'Summoning, Binding, and Warding': [ // no sample rituals in the book: one is needed for each kind of being (p.49)
    ['Call a small creature', 1, 'A bird, a rat, a minor spirit.'], ['Ward off small creatures', 1, 'They leave you alone.'], ['Bind a small creature', 1, 'It can’t act against you.'],
    ['Call a beast or lost ghost', 2, 'A wolf, a bear, somebody newly dead.'], ['Ward off beasts and ghosts', 2, 'A line they don’t like to cross.'],
    ['Call a spirit or person', 3, 'Something as clever as you.'], ['Ward off spirits', 3, 'Protection from things that think.'], ['Bind a spirit', 3, 'It answers, and serves once.'],
    ['Call a strong spirit', 4, 'More than human. Ward yourself first.'], ['Bind a strong spirit', 4, 'It does one task as told.'],
    ['Call a great power', 5, 'It comes, and it remembers you.'], ['Bind a great power', 5, 'The kind of ritual legends are about.']
  ],
  Shapeshifting: [['Face Theft', 1, 'Wear somebody else’s face.'], ['Fix the True Form', 4, 'Force a shapeshifter to stay put.'], ['Megafauna Transformation', 5, 'Become a giant beast.']]
};
export const LEVELS = [1, 2, 3, 4, 5];
/** Every ritual on offer for one Path at one level (M20 Sorcerer p.14: a ritual can make a spell stronger or wider, or do something new). Paths without spells have nothing to make stronger. */
export function ritualsFor(path, level) {
  const own = (RITUALS[path] || []).filter(r => r[1] === level), facts = pathFacts(path);
  const store = level === 5 && facts.spells ? [['Store Spell', 5, 'Keep one spell in an object.']] : [];
  if (!facts.spells || !facts.rituals) return [...own, ...store];
  const general = [['Stronger spell', level, 'Your usual spell, one step stronger.'], ['Wider spell', level, 'Your usual spell, on more people or farther away.']];
  return [...own, ...store, ...(level % 2 ? general : general.reverse())];
}

/** [name, page, casting Attributes, Paths they favor, line]. */
export const FELLOWSHIPS = [
  ['Ancient Order of the Aeon Rites', 80, ['Intelligence', 'Wits'], ['Conjuration', 'Divination', 'Enchantment', 'Summoning, Binding, and Warding'], 'A lodge of robes, old books and secrets.'],
  ['The Arcanum', 80, ['Intelligence', 'Wits'], ['Alchemy', 'Conveyance', 'Enchantment', 'Summoning, Binding, and Warding'], 'Gentleman scholars who study the strange.'],
  ['Balamo’ob', 81, ['Stamina', 'Wits'], ['Alchemy', 'Healing', 'Shapeshifting', 'Summoning, Binding, and Warding'], 'Maya warrior priests who still guard their people.'],
  ['Children of Osiris', 82, ['Intelligence', 'Wits'], ['Ephemera', 'Healing', 'Alchemy', 'Oneiromancy'], 'Quiet keepers of an old Egyptian faith.'],
  ['Cult of Isis', 83, ['Charisma', 'Manipulation'], ['Divination', 'Fascination', 'Fortune', 'Healing'], 'Followers of the goddess, spread across the world.'],
  ['Cult of Mercury', 83, ['Charisma', 'Stamina'], ['Conjuration', 'Conveyance', 'Divination', 'Fortune'], 'Roman travelers’ magic, still on the move.'],
  ['Dozen Priests of the Pythian Order', 84, ['Charisma', 'Intelligence'], ['Divination', 'Healing', 'Shapeshifting', 'Weather Control'], 'Seers from the line of the Greek oracles.'],
  ['The Fenian', 85, ['Manipulation', 'Appearance'], ['Fascination', 'Shapeshifting', 'Weather Control'], 'Celtic shapeshifters who claim fairy blood. Other Paths cost them more XP.'],
  ['Forn Jafnaðr', 85, ['Dexterity', 'Wits'], ['Divination', 'Enchantment', 'Hellfire', 'Summoning, Binding, and Warding'], 'Keepers of the old Norse ways.'],
  ['Maison Liban', 87, ['Intelligence', 'Manipulation'], ['Fortune', 'Shadows', 'Summoning, Binding, and Warding', 'Quintessence Manipulation'], 'A hidden house with a very old grudge.'],
  ['Mogen HaLev', 87, ['Intelligence', 'Perception'], ['Divination', 'Ephemera', 'Summoning, Binding, and Warding', 'Fortune', 'Healing', 'Weather Control'], 'Jewish mystics who protect their community.'],
  ['The Golden Fly', 88, ['Strength', 'Stamina'], ['Conjuration', 'Hellfire', 'Shadows', 'Shapeshifting'], 'Warrior magicians with an Egyptian past.'],
  ['The Nephite Priesthood', 89, ['Stamina', 'Wits'], ['Divination', 'Enchantment', 'Hellfire', 'Summoning, Binding, and Warding', 'Weather Control'], 'A small, closed circle of Latter-day Saint mystics.'],
  ['The Seven Thunders', 90, ['Charisma', 'Manipulation'], ['Divination', 'Fortune', 'Healing', 'Hellfire'], 'Preachers waiting for the last days.'],
  ['The Silver Portal', 90, ['Charisma', 'Perception'], ['Ephemera', 'Fascination', 'Oneiromancy', 'Shadows'], 'Dreamers who learned to stay awake inside.'],
  ['Society of Enlightened Altruistic Ideologies', 91, ['Intelligence', 'Manipulation'], ['Alchemy', 'Conjuration', 'Conveyance', 'Enchantment'], 'Helpful people with strange machines.'],
  ['The Star Council', 92, ['Perception', 'Intelligence'], ['Enchantment', 'Healing', 'Shadows', 'Quintessence Manipulation'], 'They are sure visitors came from the stars.'],
  ['Thal’hun', 92, ['Intelligence', 'Wits'], ['Conjuration', 'Fortune', 'Hellfire', 'Quintessence Manipulation'], 'Students of a science that is not from here.'],
  ['Project Twilight', 93, ['Dexterity', 'Wits'], ['Divination', 'Fortune', 'Hellfire'], 'Government agents with unusual talents.'],
  ['Uzoma', 95, ['Charisma', 'Wits'], ['Alchemy', 'Healing', 'Summoning, Binding, and Warding', 'Quintessence Manipulation'], 'Yoruba priests who speak between people and the orisha.']
];
export const ON_YOUR_OWN = 'Unaligned';
export const CAST_ATTRIBUTES = same('Strength, Dexterity, Stamina, Charisma, Manipulation, Appearance, Perception, Intelligence, Wits');
/** The society written on the sheet, or null for somebody on their own. */
export const fellowshipOf = (name) => FELLOWSHIPS.find(f => f[0].toLowerCase().replace(/^the /, '') === String(name || '').trim().toLowerCase().replace(/^the /, '')) || null;

/* ---------- Mage Focus ---------- */

export const PARADIGMS = {
  'A Mechanistic Cosmos': 'The universe is a machine. Learn how it runs.', 'A World of Gods and Monsters': 'Great powers are real, and you can deal with them.', 'Bring Back the Golden Age!': 'The past knew better. You mean to restore it.',
  'Creation’s Divine and Alive': 'Everything has a soul, and it listens.', 'Divine Order and Earthly Chaos': 'There is a perfect plan, and the world strays from it.', 'Everything is Chaos': 'Nothing is fixed, so anything can happen.',
  'Everything is Data': 'Reality is information. Edit it.', 'Everything’s an Illusion, Prison, or Mistake': 'This world is a trick. See through it.', 'It’s All Good – Have Faith!': 'Trust, and the world answers.',
  'Might is Right': 'Power belongs to whoever takes it.', 'One-Way Trip to Oblivion': 'It is all ending. Use that.', 'Tech Holds All Answers': 'Enough science can do anything.'
};
export const PRACTICES = {
  Alchemy: 'Mix, heat and change things, yourself too.', 'Art of Desire': 'Learn what people want, then use it.', 'Chaos Magick': 'Use whatever works today.', Craftwork: 'Make things with your hands.', 'Crazy Wisdom': 'Break every rule to shake people awake.', Cybernetics: 'Join flesh and machine.', Dominion: 'Command, and the world obeys.', Faith: 'Pray, and be answered.',
  'Gutter Magick': 'Street tricks, junk and nerve.', 'High Ritual Magick': 'Circles, candles and exact words.', Hypertech: 'Devices far beyond today.', Maleficia: 'Curses and cruelty, on purpose.', 'Martial Arts': 'Train body and mind until they are one.', 'Medicine-Work': 'Heal, by herbs or by hospital.', 'Reality Hacking': 'Find the loophole in the world.', Shamanism: 'Bargain with spirits.',
  Voudoun: 'Serve the spirits, and they ride with you.', 'Weird Science': 'Theories nobody else believes.', Witchcraft: 'Herbs, moon, cauldron and will.', Yoga: 'Breath, stillness and control.',
  Animalism: 'Wake the beast in you, and learn from it.', Bardism: 'Songs and stories that change things.', Elementalism: 'Be one with fire, water, earth or air.', 'God-Bonding': 'Let your god act through you.', Invigoration: 'Push the body’s own energy past its limits.', Mediumship: 'Open yourself, and others speak through you.', Psionics: 'The mind alone does it.'
};
export const INSTRUMENTS = same('Armor, Artwork, Blessings and curses, Blood, Bodywork, Bones, Books, Brews and potions, Cards and dice, Circles and designs, Computers, Crossroads, Cups and vessels, Dance, Devices and machines, Drugs, Elements, Energy, Eye contact, Fashion, Food and drink, Formulas and math, Gadgets, Gems and stones, Group rites, Herbs and plants, Household tools, Knots and ropes, Laboratory, Languages, Mass media, Meditation, Money, Music, Nanotech, Numbers, Offerings, Ordeals, Prayers, Sacred images, Social power, Stars and planets, Symbols, Thought forms, Toys, Tricks and illusions, True Names, Vehicles, Voice, Wands and staves, Weapons, Written runes');
/** [group, paradigm, practice, seven instruments that suit it]: a sensible first Focus, never the only one. */
export const GROUP_FOCUS = [
  [/akash/i, 'Everything’s an Illusion, Prison, or Mistake', 'Martial Arts', 'Bodywork, Meditation, Energy, Weapons, Ordeals, Voice, Herbs and plants'],
  [/celestial|chorus/i, 'Divine Order and Earthly Chaos', 'Faith', 'Prayers, Sacred images, Music, Voice, Books, Group rites, Offerings'],
  [/ecstasy|sahajiya/i, 'Everything’s an Illusion, Prison, or Mistake', 'Crazy Wisdom', 'Music, Dance, Drugs, Meditation, Ordeals, Eye contact, Food and drink'],
  [/dreamspeak|kha.?vadi/i, 'Creation’s Divine and Alive', 'Shamanism', 'Offerings, Dance, Bones, Herbs and plants, Voice, True Names, Music'],
  [/euthanat|chakravanti/i, 'Divine Order and Earthly Chaos', 'High Ritual Magick', 'Cards and dice, Weapons, Bones, Prayers, Meditation, Numbers, Sacred images'],
  [/hermes|hermetic/i, 'Divine Order and Earthly Chaos', 'High Ritual Magick', 'Books, Circles and designs, Wands and staves, Languages, Numbers, True Names, Stars and planets'],
  [/ether/i, 'Tech Holds All Answers', 'Weird Science', 'Gadgets, Laboratory, Formulas and math, Devices and machines, Books, Vehicles, Energy'],
  [/verbena/i, 'Creation’s Divine and Alive', 'Witchcraft', 'Herbs and plants, Blood, Cups and vessels, Brews and potions, Knots and ropes, Household tools, Written runes'],
  [/virtual|adept|mercurial/i, 'Everything is Data', 'Reality Hacking', 'Computers, Formulas and math, Gadgets, Mass media, Numbers, Music, Thought forms'],
  [/hollow/i, 'One-Way Trip to Oblivion', 'Gutter Magick', 'Fashion, Cards and dice, Books, Music, Herbs and plants, Symbols, Blood'],
  [/iteration/i, 'A Mechanistic Cosmos', 'Cybernetics', 'Devices and machines, Computers, Laboratory, Formulas and math, Weapons, Gadgets, Nanotech'],
  [/new world/i, 'Everything is Data', 'Dominion', 'Eye contact, Mass media, Social power, Fashion, Computers, Books, Voice'],
  [/progenitor/i, 'Tech Holds All Answers', 'Medicine-Work', 'Laboratory, Drugs, Blood, Brews and potions, Computers, Books, Gadgets'],
  [/syndicate/i, 'Might is Right', 'Art of Desire', 'Money, Social power, Fashion, Mass media, Eye contact, Numbers, Voice'],
  [/void/i, 'Tech Holds All Answers', 'Hypertech', 'Vehicles, Devices and machines, Computers, Weapons, Gadgets, Armor, Stars and planets'],
  [/./, 'Everything is Chaos', 'Gutter Magick', 'Household tools, Symbols, Cards and dice, Music, Artwork, Voice, Toys']
];

/* ---------- who somebody is ---------- */

/** One line for each name a Nature or Demeanor can have. */
export const ARCHETYPES = {
  Activist: 'You fight for a cause.', Architect: 'You want to build something that lasts.', Autocrat: 'You need to be in charge.', Benefactor: 'You look after people.', 'Bon Vivant': 'Life is a party.', Bravo: 'You push others around.', Capitalist: 'Everything has a price.', Caregiver: 'You put others first.', Celebrant: 'You live for one great love.', Chameleon: 'You become whoever fits in.', Child: 'You want to be looked after.', Competitor: 'You have to win.', Conformist: 'You go along with the group.', Conniver: 'You get others to do the work.', Contrary: 'You say no first.', 'Creep Show': 'You love to disgust and scare.', Crusader: 'You fight what is wrong.', Curmudgeon: 'You complain about everything.',
  Dabbler: 'You try it all and finish nothing.', Deviant: 'You don’t care for their rules.', Director: 'You bring order.', Enigma: 'You keep them guessing.', 'Eye of the Storm': 'Trouble happens around you, not to you.', Fanatic: 'One cause, no doubts.', Gallant: 'You live to be admired.', Guru: 'You show others the way.', Hacker: 'You take things apart to see how they work.', Idealist: 'You believe it can be better.', Innovator: 'There must be a new way.', Judge: 'You want what is fair.', Kid: 'You never stopped playing.', Loner: 'You are best alone.', Machine: 'Feelings get in the way.', 'Mad Scientist': 'You have to know, whatever it costs.', Martyr: 'You suffer so others don’t have to.', Masochist: 'You test how much you can take.', Monster: 'You know you are the villain.',
  Pedagogue: 'You teach, asked or not.', Penitent: 'You have something to make up for.', Perfectionist: 'Good is not good enough.', Prophet: 'You have a message.', Protector: 'Nobody hurts your people.', Rebel: 'You fight whoever gives the orders.', Rogue: 'You look after yourself.', Sadist: 'You enjoy the pain of others.', Scientist: 'There is a pattern, and you will find it.', Sensualist: 'You live through your senses.', Sociopath: 'You feel no guilt at all.', Soldier: 'You follow orders, your own way.', Survivor: 'You always get through.', 'Thrill-Seeker': 'You need the rush.', Traditionalist: 'What worked before still works.', Trickster: 'You laugh so you don’t cry.', Visionary: 'You see something others can’t.'
};
const PLAYABLE = { // the ones a new player can bring to any table: what "Suggest one" draws from
  bruiser: ['Survivor', 'Rebel', 'Soldier'], face: ['Chameleon', 'Bon Vivant', 'Rogue'], sneak: ['Loner', 'Rogue', 'Survivor'], scholar: ['Perfectionist', 'Visionary', 'Idealist'], investigator: ['Judge', 'Idealist', 'Loner'], survivor: ['Survivor', 'Loner', 'Traditionalist'],
  soldier: ['Soldier', 'Survivor', 'Idealist'], mystic: ['Visionary', 'Idealist', 'Survivor'], artist: ['Visionary', 'Bon Vivant', 'Rebel'], leader: ['Architect', 'Autocrat', 'Judge'], healer: ['Caregiver', 'Idealist', 'Martyr'], tech: ['Perfectionist', 'Rebel', 'Visionary']
};
const M20_SAME = { Soldier: 'Crusader', Perfectionist: 'Innovator', Chameleon: 'Rogue', 'Bon Vivant': 'Sensualist', Judge: 'Crusader', Architect: 'Innovator', Autocrat: 'Traditionalist', Caregiver: 'Benefactor', Rebel: 'Contrary' };
export const natureFor = (role, splat) => (mixed(PLAYABLE, role).length ? mixed(PLAYABLE, role) : PLAYABLE.survivor).map(n => (splat === 'mage' ? M20_SAME[n] || n : n));
export const ESSENCES = { Dynamic: 'You need change and can’t sit still.', Static: 'You hold on and keep things steady.', Primordial: 'Something old and dark moves in you.', Questing: 'You are always looking for something.' };
export const COURTS = { Seelie: 'Honor, love and tradition.', Unseelie: 'Freedom, change and no masters.' };
export const LEGACIES = {
  Bumpkin: 'Simple, practical and kind.', Courtier: 'Smooths over every quarrel.', Crafter: 'Happiest when making something.', Dandy: 'Climbs with charm and good clothes.', Hermit: 'Needs quiet to think.', Orchid: 'Fragile and sheltered.', Paladin: 'Loves a challenge and fair play.', Panderer: 'Wants to see everyone happy.', Regent: 'Leads, and carries the weight.', Sage: 'Gives good advice.', Saint: 'Can’t stand to see others suffer.', Squire: 'Loyal helper of someone great.', Troubadour: 'Lives for romance.', Wayfarer: 'Always on the road.',
  Beast: 'Strength is all that counts.', Fatalist: 'It will end badly.', Fool: 'Nothing matters, so laugh.', Grotesque: 'Loves to shock.', Knave: 'Wants it, takes it.', Outlaw: 'Breaks rules for gain.', Pandora: 'Can’t leave a box closed.', Peacock: 'Look at me.', Rake: 'Pleasure first, always.', Riddler: 'Never gives a straight answer.', Ringleader: 'Runs the gang.', Rogue: 'Lives off other people.', Savage: 'Trusts instinct, not manners.', Wretch: 'Expects to lose.'
};
export const GOOD_LEGACIES = Object.keys(LEGACIES).slice(0, 14), DARK_LEGACIES = Object.keys(LEGACIES).slice(14);

/** A concept is a title of one to three words, as the books' own lists have it (V20 p.80, M20 p.250, W20 p.110 and 380). */
const IDEAS = {
  bruiser: same('Nightclub Bouncer, Retired Boxer, Dock Worker, Cage Fighter, Outlaw Biker, Disgraced Bodyguard, Small-Time Thug, Masked Vigilante'),
  face: same('Radio Host, Smooth Con Artist, Used Car Salesman, Celebrity Publicist, High-Stakes Gambler, Club Promoter, Fallen Socialite, Defense Lawyer'),
  sneak: same('Cat Burglar, Night Courier, Teenage Runaway, Crooked Locksmith, Art Smuggler, Subway Pickpocket, Retired Spy, Getaway Driver'),
  scholar: same('Rare Book Librarian, Substitute Teacher, Museum Curator, Graduate Student, Disgraced Professor, Local Historian, Folklore Scholar, Field Archaeologist'),
  investigator: same('Retired Cop, Private Eye, Tabloid Reporter, Insurance Investigator, Homicide Detective, True-Crime Blogger, Crime Scene Photographer, County Sheriff'),
  survivor: same('Park Ranger, Storm Chaser, Deep-Sea Fisherman, Lone Drifter, Backwoods Trapper, Doomsday Prepper, Stranded Sailor, Cross-Country Hitchhiker'),
  soldier: same('War Veteran, Discharged Marine, Night Security Guard, Army Reservist, Retired Soldier, Army Sniper, Freelance Mercenary, Prison Guard'),
  mystic: same('Street Fortune Teller, Defrocked Priest, Tarot Reader, Hospice Chaplain, Carnival Medium, Street Prophet, Backwoods Witch, Storefront Psychic'),
  artist: same('Tattoo Artist, Street Painter, Struggling Actor, Concert Pianist, Punk Guitarist, Failed Novelist, Wedding Singer, Ballet Dancer'),
  leader: same('Union Organizer, Youth Coach, Restaurant Owner, Labor Activist, Small-Town Mayor, Gang Boss, Startup CEO, Ship Captain'),
  healer: same('Late-Shift Nurse, Country Vet, Burned-Out Paramedic, Back-Alley Surgeon, Family Doctor, Rural Midwife, Night Pharmacist, Crisis Counselor'),
  tech: same('Freelance Hacker, Elevator Mechanic, Sound Engineer, Phone Repairman, Basement Inventor, Lab Technician, Game Developer, Robotics Engineer')
};
const DEATHS = same('House Fire, River Drowning, Hit-and-Run, Heart Attack, Mugging Gone Wrong, Plane Crash');
export const ideasFor = (role) => { const l = mixed(IDEAS, role); return (l.length ? l : Object.values(IDEAS).map(x => x[0])).slice(0, 8); };
export const deathIdeas = () => DEATHS;
const FIRST_NAMES = same('Maya, Tomas, Ines, Bram, Sari, Declan, Noor, Viktor, Lucia, Omar, Hana, Felix, Dewi, Callum, Rosa, Idris, Greta, Mateo, Ayu, Silas, Nadia, Kofi, Elsa, Rafi, Marta, Joon, Tessa, Bagas, Vera, Emil');
const LAST_NAMES = same('Halloran, Santoso, Okafor, Vance, Lindqvist, Moreau, Pratama, Reyes, Kessler, Whitlock, Nakano, Bellamy, Duarte, Farrow, Hidayat, Novak, Mercer, Osei, Castellan, Thorne, Wijaya, Harker, Sokolov, Adeyemi, Quill, Marsh, Delgado, Voss, Lestari, Crane');
export const nameIdea = (rng = Math.random) => `${FIRST_NAMES[Math.floor(rng() * FIRST_NAMES.length)]} ${LAST_NAMES[Math.floor(rng() * LAST_NAMES.length)]}`;

/* ---------- what follows from a clan or a kith, written for the player ---------- */

export const WEAKNESS = { // the idea and the page; the rule itself is in the book
  'Assamite Sorcerer': ['Anyone searching with powers finds you more easily.', 434], Assamite: ['Other vampires’ blood hurts you.', 49], Brujah: ['Quick to rage, slow to calm down.', 51], 'Followers of Set': ['Light harms you more than it harms others.', 53],
  Gangrel: ['Each frenzy leaves something of the animal on you.', 55], Giovanni: ['Your bite is agony.', 57], Lasombra: ['You have no reflection.', 59], Malkavian: ['One derangement that never heals. Which one?', 61], Nosferatu: ['Hideous. You have no Appearance.', 63],
  Ravnos: ['One vice that is hard to resist. Which one?', 65], Toreador: ['Beauty can hold you spellbound.', 67], Tremere: ['You are bound by another’s blood sooner than most.', 69], Tzimisce: ['You must rest near the soil of home.', 71], Ventrue: ['You can feed on only one kind of person. Which kind?', 73],
  Caitiff: ['No clan weakness, but other vampires look down on you.', 0]
};
/** How these lines began before version 1.29, so that an old character's still changes with its clan. */
const OLD_WEAKNESS = same('Other vampires’ blood hurts, Quick to rage: frenzy, Sunlight does 2 more, Each frenzy leaves an ani, The bite is agony, No reflection, One vice that is very, Real beauty can hold, Two drinks from another, Needs two handfuls, Can feed on only one, Appearance is 0');
const WEAK_PICKS = { Malkavian: ['Hears a voice that is not there', 'Never trusts a closed door', 'Counts everything'], Ravnos: ['Lying', 'Theft', 'Gambling'], Ventrue: ['Night-shift workers', 'People who just lied', 'The very rich'] };
export const weakPicks = (clan) => WEAK_PICKS[clan] || [];
export function weaknessText(clan, pick = '') {
  const w = WEAKNESS[clan];
  if (!w) return '';
  const text = w[0].replace(/\. Which (one|kind)\?$/, pick ? `: ${pick.toLowerCase()}` : ' (choose which)').replace(/\.$/, '');
  return `${text}${w[1] ? ` (V20 p.${w[1]})` : ''}.`;
}
export const isOurWeakness = (text) => { const t = String(text || '').trim(); return !t || OLD_WEAKNESS.some(o => t.startsWith(o)) || Object.keys(WEAKNESS).some(c => t.startsWith(weaknessText(c).slice(0, 20))); };

const KITH_GIFTS = {
  Boggan: ['Craftwork, Social Dynamics', 'Call of the Needy: you can hardly refuse someone who needs help', 89], Clurichaun: ['Twinkling of an Eye, Fighting Words', 'Hoard: a week away from your collection hurts', 91], Eshu: ['Serendipity, Talecraft', 'Recklessness: you can’t turn down a dare', 93],
  Nocker: ['Make It Work, Fix-It', 'Perfect is the Enemy of Done: all you make has a small flaw', 95], Piskie: ['Nimble (+1 Dexterity), Blending In', 'Light-Fingers: pretty things end up in your pocket', 97], Pooka: ['Shapechanging (choose your animal), Confidante', 'Untruths: a direct question gets a lie', 99],
  Redcap: ['Dark Appetite, and the bite to go with it', 'Bad Attitude: people blame you first', 101], Satyr: ['Gift of Pan, Physical Prowess (+1 Stamina)', 'Passion’s Curse: strong moods, weak self-control', 103], Selkie: ['Seal Form, Ocean’s Grace', 'Seal Coat: lose it and you lose yourself', 105],
  'Arcadian Sidhe': ['Unearthly Beauty (+2 Appearance), Noble Bearing', 'Curse of Banality: Banality you gain is doubled', 107], 'Autumn Sidhe': ['Unearthly Beauty (+2 Appearance), Noble Bearing', 'Adoration: mortals grow too attached to you', 109],
  Sluagh: ['Squirm, and senses sharper than most', 'Curse of Silence: you only ever whisper', 111], Troll: ['Titan’s Power, Strong of Will and Body', 'Bond of Duty: a broken oath robs your strength', 113]
};
export const birthrightText = (kith) => { const k = KITH_GIFTS[kith]; return k ? `Birthrights: ${k[0]}. Frailty: ${k[1]} (C20 p.${k[2]}).` : ''; };
export const isOurBirthright = (text) => { const t = String(text || '').trim().replace(/Shapechanging \([^)]*\)/, 'Shapechanging (choose your animal)'); return !t || Object.keys(KITH_GIFTS).some(k => t === birthrightText(k)); };
export const ANIMALS = ['fox', 'rabbit', 'raven', 'cat', 'otter', 'mouse', 'goat', 'wolf'];
export const ANTITHESES = ['Paperwork and waiting rooms', 'People who explain every joke', 'Empty shopping malls', 'Being told to grow up', 'Alarm clocks and schedules', 'Rooms without windows'];

/* ---------- Wraith: names only, that book was not opened ---------- */

export const ARCANOI = {
  Argos: 'Travel through the storm between places.', Castigate: 'Calm the dark voice in other ghosts.', Embody: 'Let the living see or hear you.', Fatalism: 'Read what is coming.', Inhabit: 'Ride inside machines and objects.', Keening: 'Stir feelings with song.', Lifeweb: 'Work with what ties ghosts to life.',
  Moliate: 'Reshape a ghostly body.', Outrage: 'Move and break things by force.', Pandemonium: 'Make a place go strange.', Phantasm: 'Visit and shape dreams.', Puppetry: 'Take over a living body.', Usury: 'Trade in the energy of ghosts.'
};
export const WRAITH_BACKGROUNDS = { Allies: 'Friends among the living or the dead.', Artifact: 'An object that came with you.', Contacts: 'People and ghosts who tell you things.', Eidolon: 'The good in you, stronger than the dark.', Haunt: 'A place that is yours to rest in.', Memoriam: 'The living still remember you.', Mentor: 'An older ghost who helps.', Status: 'Your standing among the dead.' };
export const FEELINGS = same('Love, Hate, Fear, Anger, Guilt, Pride, Hope, Greed, Curiosity, Grief');
export const PASSION_IDEAS = ['Keep my sister safe (Love)', 'Find out who did it (Anger)', 'Finish what I started (Pride)', 'Be forgiven (Guilt)'];
export const FETTER_IDEAS = ['My old house', 'My brother', 'My wedding ring', 'The place where I died'];

/* ---------- specialties ---------- */

/**
 * The rule for a specialty on this site: one or two words, and anybody at the table can say yes or no to
 * "does it count here?". Not a mood, not another word for the trait itself. Five examples for every trait.
 */
export const SPECIALTIES = {
  'Strength': ['Lifting', 'Grappling', 'Climbing Grip', 'Breaking Doors', 'Throwing'],
  'Dexterity': ['Balance', 'Fast Draw', 'Card Tricks', 'Dodging', 'Steady Hands'],
  'Stamina': ['Pain', 'Long Runs', 'Cold', 'Drinking', 'Staying Awake'],
  'Charisma': ['Speeches', 'First Meetings', 'Storytelling', 'Strangers', 'Calming People'],
  'Manipulation': ['Bargains', 'Flattery', 'Blackmail', 'Guilt Trips', 'Interrogation'],
  'Appearance': ['Photographs', 'Formal Wear', 'Smile', 'Seduction', 'On Stage'],
  'Perception': ['Hearing', 'Eyesight', 'Smells', 'Tracks', 'Small Details'],
  'Intelligence': ['Memory', 'Codes', 'Tactics', 'Languages', 'Diagnosis'],
  'Wits': ['Ambushes', 'Comebacks', 'Emergencies', 'Escapes', 'Bluffing'],
  'Alertness': ['Ambushes', 'Night Watch', 'Crowds', 'Traps', 'Strange Noises'],
  'Art': ['Painting', 'Photography', 'Sculpture', 'Dance', 'Theater'],
  'Athletics': ['Climbing', 'Swimming', 'Sprinting', 'Jumping', 'Throwing'],
  'Awareness': ['Auras', 'Ghosts', 'Spirits', 'Omens', 'Haunted Places'],
  'Brawl': ['Kicks', 'Headlocks', 'Throws', 'Bar Fights', 'Dirty Tricks'],
  'Empathy': ['Lies', 'Children', 'Grief', 'Motives', 'Fear'],
  'Expression': ['Poetry', 'Letters', 'Speeches', 'Songwriting', 'News Articles'],
  'Intimidation': ['Staring', 'Threats', 'Loud Voice', 'Weapons Drawn', 'Interrogation'],
  'Kenning': ['Glamour', 'Treasures', 'Chimera', 'Dreamers', 'Hidden Trods'],
  'Leadership': ['Giving Orders', 'Pep Talks', 'Small Teams', 'Emergencies', 'Strangers'],
  'Persuasion': ['Deals', 'Apologies', 'Favors', 'Giving Advice', 'Sermons'],
  'Primal-Urge': ['Shifting', 'Hunting', 'Tracking', 'Pack Signals', 'Smelling Fear'],
  'Streetwise': ['Drugs', 'Gangs', 'Black Market', 'Fences', 'Safe Houses'],
  'Subterfuge': ['Disguise', 'Excuses', 'Poker Face', 'Half-Truths', 'Fast Talk'],
  'Animal Ken': ['Dogs', 'Horses', 'Birds', 'Wolves', 'Attack Training'],
  'Crafts': ['Carpentry', 'Sewing', 'Blacksmithing', 'Car Repair', 'Cooking'],
  'Drive': ['Motorcycles', 'Car Chases', 'Trucks', 'Bad Roads', 'Boats'],
  'Etiquette': ['Dinner Parties', 'Funerals', 'Courts', 'Business Meetings', 'Gangsters'],
  'Firearms': ['Pistols', 'Rifles', 'Shotguns', 'Quick Draw', 'Sniping'],
  'Larceny': ['Lockpicking', 'Pickpocketing', 'Safes', 'Alarms', 'Car Theft'],
  'Martial Arts': ['Throws', 'Karate', 'Judo', 'Kicks', 'Boxing'],
  'Meditation': ['Breathing', 'Trance', 'Pain', 'Noisy Places', 'Before Sleep'],
  'Melee': ['Knives', 'Swords', 'Clubs', 'Axes', 'Improvised Weapons'],
  'Performance': ['Singing', 'Dancing', 'Acting', 'Guitar', 'Comedy'],
  'Research': ['Libraries', 'Online', 'Old Newspapers', 'Interviews', 'Court Records'],
  'Stealth': ['Crowds', 'Darkness', 'Shadowing', 'Silent Steps', 'Forests'],
  'Survival': ['Forests', 'Deserts', 'Winter', 'Foraging', 'City Streets'],
  'Technology': ['Alarms', 'Radios', 'Cameras', 'Drones', 'Wiring'],
  'Academics': ['History', 'Latin', 'Literature', 'Religion', 'Philosophy'],
  'Bureaucracy': ['Permits', 'Archives', 'Loopholes', 'Forgery', 'Stygian Law'],
  'Computer': ['Hacking', 'Networks', 'Programming', 'Data Recovery', 'Games'],
  'Cosmology': ['Near Umbra', 'Spirit Realms', 'Horizon Realms', 'Dreamlands', 'Paradox Realms'],
  'Enigmas': ['Riddles', 'Mazes', 'Ciphers', 'Omens', 'Puzzle Locks'],
  'Esoterica': ['Tarot', 'Astrology', 'Numerology', 'Yoga', 'Demonology'],
  'Finance': ['Banking', 'Tax Fraud', 'Stock Market', 'Bookkeeping', 'Money Laundering'],
  'Gremayre': ['Fae Nobles', 'Chimera', 'Oaths', 'Arcadia', 'Freeholds'],
  'Investigation': ['Crime Scenes', 'Fingerprints', 'Interviews', 'Missing People', 'Autopsies'],
  'Law': ['Contracts', 'Murder Trials', 'Police Procedure', 'Immigration', 'Loopholes'],
  'Medicine': ['Surgery', 'Poisons', 'First Aid', 'Diseases', 'Childbirth'],
  'Occult': ['Ghosts', 'Vampires', 'Werewolves', 'Witchcraft', 'Cults'],
  'Politics': ['City Hall', 'Elections', 'Lobbying', 'Scandals', 'Vampire Courts'],
  'Rituals': ['Moot Rites', 'Death Rites', 'Caern Rites', 'Seasonal Rites', 'Fetishes'],
  'Science': ['Chemistry', 'Biology', 'Physics', 'Forensics', 'Explosives'],
  'Lucid Dreaming': ['Nightmares', 'Waking Up', 'Flying', 'Shared Dreams', 'Remembering'],
  'Seduction': ['Bars', 'Letters', 'Dancing', 'Blackmail', 'Strangers'],
  'Hypertech': ['Robots', 'Lasers', 'Power Armor', 'Teleporters', 'Repairs'],
  'Biotech': ['Implants', 'Cloning', 'Viruses', 'Organ Growth', 'Gene Therapy'],
  'Belief Systems': ['Buddhism', 'Cults', 'Christianity', 'Islam', 'Folk Magic'],
  'Pharmacopeia': ['Herbs', 'Venoms', 'Painkillers', 'Sedatives', 'Antidotes'],
  'Correspondence': ['Teleporting', 'Spying', 'Wards', 'Finding People', 'Portals'],
  'Entropy': ['Luck', 'Decay', 'Fate', 'Curses', 'Weak Points'],
  'Forces': ['Fire', 'Lightning', 'Weather', 'Light', 'Telekinesis'],
  'Life': ['Healing', 'Animals', 'Shapeshifting', 'Plants', 'Own Body'],
  'Matter': ['Metal', 'Glass', 'Wood', 'Transmutation', 'Machines'],
  'Mind': ['Telepathy', 'Dreams', 'Emotions', 'Illusions', 'Mind Shields'],
  'Prime': ['Tass', 'Wards', 'Nodes', 'Enchanting', 'Dispelling'],
  'Spirit': ['Summoning', 'Ghosts', 'Bargains', 'Umbral Travel', 'Fetishes'],
  'Time': ['Visions', 'Speeding Up', 'Slowing Down', 'Hindsight', 'Perfect Timing']
};
const bareName = (s) => String(s || '').toLowerCase().replace(/\(.*$/, '').replace(/[^a-z]/g, '');
const BY_NAME = Object.fromEntries(Object.entries(SPECIALTIES).map(([k, v]) => [bareName(k), v]));
export const specialtyIdeas = (trait) => BY_NAME[bareName(trait)] || (bareName(trait) === 'animalkinship' ? SPECIALTIES['Animal Ken'] : []);
/** Whether a specialty is short enough and not the trait's own name again. */
export const goodSpecialty = (trait, text) => { const w = String(text || '').trim().split(/\s+/).filter(Boolean); return w.length >= 1 && w.length <= 2 && bareName(text) !== bareName(trait); };
