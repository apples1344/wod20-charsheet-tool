/**
 * words.js: one plain line for every choice a new player has to make, so a name is never all they get. No DOM.
 * These are this project's own short descriptions, not text from the books. They say what a choice feels like at the
 * table; what it does in full stays in the book, on the page the list shows.
 */
import { GIFTS, ARCANOI, WRAITH_BACKGROUNDS, FELLOWSHIPS } from './starters.js';
import { ADDONS, FAMILIES, FOMOR_POWERS, BESTOWMENTS, INDEPENDENT } from './addons.js';
const norm = (s) => String(s || '').toLowerCase().replace(/\s*\([^()]*\)\s*$/, '').replace(/[^a-z]/g, '');

const KIND = {
  Ordinary: 'No powers. Wits, nerve and whatever you carry.',
  Sorcerer: 'Learned magic the hard way, one Path at a time.',
  Psychic: 'Born with a strange gift that runs on willpower.',
  'True Faith': 'Believes so strongly that monsters feel it.', ...Object.fromEntries(Object.entries(ADDONS).map(([k, a]) => [k, a.blurb]))
};
const CLAN = {
  Assamite: 'Silent killers with a strict code.', 'Assamite Sorcerer': 'Blood wizards of the same clan. Ask your Storyteller.', Brujah: 'Rebels with a cause and a short temper.', 'Followers of Set': 'Tempters who find what you want and use it.',
  Gangrel: 'Loners, half wild, at home outdoors.', Giovanni: 'A rich family that does business with the dead.', Lasombra: 'Proud leaders who command the dark itself.',
  Malkavian: 'Broken minds that see what others miss.', Nosferatu: 'Hideous, hidden, and they know your secrets.', Ravnos: 'Wandering tricksters who make you see things.',
  Toreador: 'Artists and beauties in love with the living.', Tremere: 'Blood wizards who answer to a strict order.', Tzimisce: 'Cruel hosts who sculpt flesh like clay.',
  Ventrue: 'Born to rule, and they expect you to agree.', Caitiff: 'No clan, no family, no one to answer to.'
};
const BREED = { Homid: 'Raised human. You found out when you changed.', Metis: 'Child of two werewolves. Raised in the pack, and marked for it.', Lupus: 'Born a wolf. People still make little sense.' };
const AUSPICE = {
  Ragabash: 'New moon: the trickster who asks why.', Theurge: 'Crescent moon: the one who talks with spirits.', Philodox: 'Half moon: the judge who keeps the peace.',
  Galliard: 'Gibbous moon: the storyteller who stirs hearts.', Ahroun: 'Full moon: the warrior, first in and furious.'
};
const TRIBE = {
  'Black Furies': 'Fierce defenders of women and wild places.', 'Bone Gnawers': 'Street survivors nobody notices.', 'Children of Gaia': 'Peacemakers who still know how to fight.',
  Fianna: 'Passion, songs, grudges and a good party.', 'Get of Fenris': 'Strength first. They never back down.', 'Glass Walkers': 'City wolves at ease with money and machines.',
  'Red Talons': 'Wolves who hate what humans have done.', 'Shadow Lords': 'Schemers who mean to be in charge.', 'Silent Striders': 'Travelers and messengers, never home for long.',
  'Silver Fangs': 'Old royalty, noble and a little mad.', Stargazers: 'Calm seekers who master their own anger.', Uktena: 'Keepers of dark secrets better left buried.', Wendigo: 'Proud guardians of the northern wilds.'
};
const GROUP = {
  Akashayana: 'Body and mind trained as one.', 'Celestial Chorus': 'Faith, song and the light behind all things.', 'Cult of Ecstasy': 'Break your limits to see further.', Dreamspeakers: 'Shamans who speak for the spirits.',
  Euthanatoi: 'They bring endings, gently or not.', 'Order of Hermes': 'Classic wizards: study, symbols and pride.', 'Society of Ether': 'Wild science that should not work, and does.', Verbena: 'Old witchcraft of blood, herbs and seasons.',
  'Virtual Adepts': 'Hackers who treat reality as code.', 'Hollow Ones': 'Outsiders in black who learned it all alone.', Orphan: 'No teacher. It just happened to you.',
  'Iteration X': 'Man and machine, made perfect.', 'New World Order': 'They watch, and they decide what is true.', Progenitors: 'Doctors who redesign life.', Syndicate: 'Money moves the world, and they move the money.', 'Void Engineers': 'Explorers of space and stranger places.'
};
const SEEMING = { Childling: 'Full of wonder. The world is one big game.', Wilder: 'Young, bold and looking for trouble.', Grump: 'Older and steadier. Somebody has to be.' };
const KITH = {
  Boggan: 'Homely helpers who hear all the gossip.', Clurichaun: 'Loud drinkers, loyal friends, great brawlers.', Eshu: 'Wanderers who arrive just in time, with a story.', Nocker: 'Foul-mouthed geniuses who build anything.',
  Piskie: 'Small, quick, charming, and your wallet is gone.', Pooka: 'Animal shapechangers who cannot tell you the plain truth.', Redcap: 'Nasty, fearless, and can eat anything.', Satyr: 'Lovers of music, wine and trouble.', Selkie: 'Seal folk, always missing the sea.',
  'Arcadian Sidhe': 'Beautiful nobles, newly come from the fairy lands.', 'Autumn Sidhe': 'Beautiful nobles who have lived among humans.', Sluagh: 'Pale whisperers who collect secrets.', Troll: 'Big, strong, and their word is iron.'
};
const DISCIPLINE = {
  Animalism: 'Talk to beasts and command them.', 'Assamite Sorcery': 'Blood magic of the desert, older than the Tremere.', Auspex: 'Sharper senses, auras, thoughts.', Celerity: 'Move faster than anyone can follow.', Daimonion: 'Dark gifts from below. Ask your Storyteller.', Chimerstry: 'Make people see what is not there.', Dementation: 'Stir up madness and strong feelings.',
  Dominate: 'Give orders that must be obeyed.', Fortitude: 'Shrug off wounds, even some fire.', Necromancy: 'Call the dead and make them answer.', Obfuscate: 'Go unseen, or wear another face.', Obtenebration: 'Shape shadows as tools and weapons.',
  Potence: 'Hit harder than any human could.', Presence: 'Be loved, feared or impossible to ignore.', Protean: 'Claws, wolf shape, sleeping in the earth.', Quietus: 'Silent killing and poisonous blood.', Serpentis: 'The gifts of the snake.', Thaumaturgy: 'Blood magic, learned like a craft.', Vicissitude: 'Reshape flesh and bone, yours or theirs.'
};
const KIN = { ...CLAN, ...TRIBE, ...KITH, ...Object.fromEntries(Object.entries(FAMILIES).map(([k, f]) => [k, f[3]])), [INDEPENDENT]: 'You belong to nobody, and find your own supply.' };
const KIN_GIFT = { 'Eve’s Touch': 'Close somebody’s wounds with your hands.', 'Dona Nobis Pacem': 'Nobody near you wants to fight.', Echoes: 'Hear what was said in an empty room.' };
const REALM = { Actor: 'Reach ordinary people.', Fae: 'Reach changelings and things of dream.', Nature: 'Reach animals, plants and weather.', Prop: 'Reach things people made.', Scene: 'Reach a whole place at once.', Time: 'Let it wait, or last longer.' };
const BACKGROUND = {
  Allies: 'People who will help you out of friendship.', 'Alternate Identity': 'A second name with papers to prove it.', 'Black Hand Membership': 'A place in a feared army of vampires.', Contacts: 'People who know things and will tell you.', Domain: 'Hunting ground that others accept as yours.',
  Fame: 'Strangers know your face, for good or ill.', Generation: 'Closer to the first vampire: stronger blood, more of it.', Herd: 'People you can feed on safely.', Influence: 'Pull in city hall, the press, the police.', Mentor: 'Someone older who teaches and shields you.', Resources: 'Money, a home, things to sell.',
  Retainers: 'Loyal servants or guards.', Rituals: 'Knowledge of a vampire sect’s rites.', Status: 'Your standing among your own kind.', Domitor: 'The vampire who feeds you, and how strong that one is.', 'Double Life': 'Your old job, friends and home are still yours.', 'Family Elder': 'You have a say among your relatives.', Majordomo: 'You run your master’s house, staff and all.', Equipment: 'Gear that the family trusts you with.', 'Faerie Blood': 'How strong your fairy side is.', Armory: 'Weapons, and the tools to keep them working.', 'Base of Operations': 'A safe place to plan and rest.', Guide: 'A spirit that looks out for you.',
  Ancestors: 'The dead of your line lend you their skill.', Fate: 'A prophecy has your name in it.', Fetish: 'A thing that a spirit lives in.', Kinfolk: 'Family who know your secret.', 'Pure Breed': 'Famous blood that others can sense.', Rites: 'Ceremonies you know by heart.', 'Spirit Heritage': 'One kind of spirit treats you as family.', Totem: 'A powerful spirit watches over you.',
  Arcane: 'People forget you, and records go missing.', Avatar: 'Your inner self is strong, and full of raw magic.', Backup: 'People who come when you call for help.', Blessing: 'A strange gift that you never asked for.', Certification: 'Permits for things most people may not do.', Chantry: 'A stronghold shared with other mages.', Cult: 'Followers who believe in you.', Demesne: 'A dream place that is yours.', Destiny: 'You are meant for something, and it shows.',
  Dream: 'Borrow a skill you never learned.', Enhancement: 'Implants or changes to your body.', Familiar: 'An unusual companion that is more than a pet.', Legend: 'You echo a famous myth or story.', Library: 'Books and files that hold real answers.', Node: 'A place where raw magic wells up.', 'Past Lives': 'Memories that are not from this life.', Patron: 'A powerful helper who stays out of sight.', Rank: 'A title ordinary people respect.',
  Requisitions: 'Borrow gear from your superiors.', Sanctum: 'A workshop where your magic comes easier.', 'Secret Weapons': 'You get to test their experiments.', Spies: 'Eyes and ears in useful places.', Wonder: 'An object with magic of its own.', Artifact: 'An old object with a power of its own.',
  Chimera: 'A dream made real, a thing or a friend.', Dreamers: 'Creative people who feed your magic.', Holdings: 'A fairy place that you look after.', Remembrance: 'Flashes of your earlier fairy lives.', Retinue: 'Enchanted humans who serve you.', Title: 'A rank among the fairy nobles.', Treasures: 'An object with fairy magic in it.'
};
const ART = {
  Autumn: 'Fear, gloom and things falling apart.', Chicanery: 'Fool the eye, the memory and the heart.', Chronos: 'Play with time.', Contract: 'Make promises that bind.', 'Dragon’s Ire': 'Fight like a legend.', Legerdemain: 'Move, hide and copy things from afar.', Metamorphosis: 'Change size and shape.', Naming: 'Power over a thing through its true name.', Oneiromancy: 'Walk into dreams and change them.',
  Primal: 'Speak with nature, heal, grow tough.', Pyretics: 'Fire that burns, lights and cleans.', Skycraft: 'Wind, rain and lightning.', Soothsay: 'Read fate, and nudge it.', Sovereign: 'Command, and be obeyed.', Spring: 'New life and healing growth.', Summer: 'Heat, passion and daylight.', Wayfare: 'Leap, run and vanish.', Winter: 'Cold, ice and a frozen heart.'
};
const NUMINA = {
  'Path of Curses': 'Bring bad luck down on somebody.', 'Path of Divination': 'Read signs of what is coming.', 'Path of Healing': 'Close wounds with a prayer or a charm.', Telekinesis: 'Push, pull and throw with a thought.',
  Alchemy: 'Brew potions and change what things are made of.', Conjuration: 'Make objects appear, vanish and move.', Conveyance: 'Get anywhere fast, or fly there.', Divination: 'Read cards, bones or stars for answers.', Ephemera: 'Befriend spirits instead of commanding them.', Enchantment: 'Craft lasting magical objects. Rituals only.', Fascination: 'Charm people and bend their will.', Fortune: 'Bless friends and curse enemies.', Healing: 'Close wounds and cure the sick.', Hellfire: 'Throw fire and other raw force.', Illusion: 'Fool the senses.',
  Maelstroms: 'Raise storms in the land of the dead.', 'Mortal Necromancy': 'Deal with ghosts and corpses.', Necronics: 'Reach the dead through electronics.', Oneiromancy: 'Enter dreams and shape them.', 'Quintessence Manipulation': 'Move the raw energy behind magic.', Shadows: 'Bend darkness to hide or to hurt.', Shapeshifting: 'Take the shape of animals or people.', Starlight: 'Use the night sky to find and see the dead.', 'Summoning, Binding, and Warding': 'Call beings, hold them, keep them out.', 'Weather Control': 'Call rain, wind and clear skies.',
  'Animal Psychics': 'Calm animals, speak with them, lead them.', 'Anti-Psychic': 'Other psychics fail around you.', 'Astral Projection': 'Leave your body and travel as a spirit.', Biocontrol: 'Master your own body: pain, pulse, senses.', Channeling: 'Let the dead speak through you.', Clairvoyance: 'See places that are far away.', Cyberkinesis: 'Control machines by thought.', Cyberpathy: 'Read computers like minds.', 'Ectoplasmic Generation': 'Draw ghostly matter from your body.', 'Mind Shields': 'Keep others out of your head.', Precognition: 'Catch glimpses of what may come.',
  'Psychic Healing': 'Heal with a touch.', 'Psychic Hypnosis': 'Put suggestions into minds.', 'Psychic Invisibility': 'Make people overlook you.', 'Psychic Vampirism': 'Drain the strength of others.', Psychokinesis: 'Move things with your mind.', Psychometry: 'Touch a thing and see its past.', Psychoportation: 'Vanish here, appear there.', Pyrokinesis: 'Start fires with your mind.', Shadow: 'Shape light’s darker twin.', Synergy: 'Make people around you work better together.', Telepathy: 'Hear thoughts, and answer them.'
};

const index = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [norm(k), v]));
const WORDS = Object.fromEntries(Object.entries({
  char_type: KIND, char_clan: CLAN, char_breed: BREED, char_auspice: AUSPICE, char_tribe: TRIBE, char_affiliation: { ...GROUP, ...Object.fromEntries(FELLOWSHIPS.map(f => [f[0], f[4]])) }, char_seeming: SEEMING, char_kith: KITH, char_kin: KIN, Powers: Object.fromEntries(FOMOR_POWERS.map(p => [p[0], p[2]])), Bestowments: Object.fromEntries(BESTOWMENTS.map(b => [b[0], b[2]])),
  Disciplines: DISCIPLINE, Backgrounds: { ...WRAITH_BACKGROUNDS, ...BACKGROUND }, Arts: { ...ART, ...REALM }, Numina: NUMINA, Arcanoi: ARCANOI, Gifts: { ...Object.fromEntries(Object.entries(GIFTS).map(([k, v]) => [k, v[1]])), ...KIN_GIFT }
}).map(([k, v]) => [k, index(v)]));

/** The line for `name`, or ''. `kind`: an identity field or a list ('char_clan', 'Backgrounds'). */
export const wordsFor = (kind, name) => WORDS[kind]?.[norm(name)] || '';

/* ---------- names to pick from while typing: names only ---------- */

const same = (s) => s.split(', ');
const V20_ARCHETYPES = same('Architect, Autocrat, Bon Vivant, Bravo, Capitalist, Caregiver, Celebrant, Chameleon, Child, Competitor, Conformist, Conniver, Creep Show, Curmudgeon, Dabbler, Deviant, Director, Enigma, Eye of the Storm, Fanatic, Gallant, Guru, Idealist, Judge, Loner, Martyr, Masochist, Monster, Pedagogue, Penitent, Perfectionist, Rebel, Rogue, Sadist, Scientist, Sociopath, Soldier, Survivor, Thrill-Seeker, Traditionalist, Trickster, Visionary');
const M20_ARCHETYPES = same('Activist, Benefactor, Contrary, Crusader, Hacker, Idealist, Innovator, Kid, Loner, Machine, Mad Scientist, Martyr, Monster, Prophet, Rogue, Sensualist, Survivor, Traditionalist, Trickster, Visionary');
/** { field: [names] } for the fields a new player rarely knows what to write in. */
export const TYPE_AHEAD = {
  mortal: { char_nature: V20_ARCHETYPES, char_demeanor: V20_ARCHETYPES },
  vampire: { char_nature: V20_ARCHETYPES, char_demeanor: V20_ARCHETYPES },
  mage: { char_nature: M20_ARCHETYPES, char_demeanor: M20_ARCHETYPES, char_essence: same('Dynamic, Static, Primordial, Questing') },
  changeling: {
    char_court: same('Seelie, Unseelie'),
    char_legacies: [...same('Bumpkin, Courtier, Crafter, Dandy, Hermit, Orchid, Paladin, Panderer, Regent, Sage, Saint, Squire, Troubadour, Wayfarer'), ...same('Beast, Fatalist, Fool, Grotesque, Knave, Outlaw, Pandora, Peacock, Rake, Riddler, Ringleader, Rogue, Savage, Wretch')]
  }
};

/* ---------- what each step asks ---------- */

const FIRST = {
  mortal: ['Who are you?', 'night nurse who saw too much'], vampire: ['Who were you before you died?', 'debt collector with a soft heart'],
  werewolf: ['Who were you before you changed?', 'runaway farm girl'], mage: ['Who were you before you woke up?', 'physics teacher who hears music in numbers'],
  changeling: ['Who do people think you are?', 'bored bus driver who tells great stories'], wraith: ['Who were you when you were alive?', 'pianist who never finished her last piece']
};
const ASK = {
  who: { mortal: 'What kind of human are you?', vampire: 'Whose blood do you carry?', werewolf: 'What were you born into?', mage: 'Who taught you?', changeling: 'What are you underneath?' },
  attributes: 'What were you born with?', abilities: 'What have you learned?', disciplines: 'What can your blood do?', backgrounds: 'What do you have?', virtues: 'What keeps you human?',
  blood: 'How hungry are you?', focus: 'How does your magic work?', willpower: 'How strong is your will?', renown: 'What do other werewolves say about you?', birthright: 'What does your kind do to you?', passions: 'What still holds you here?',
  powers: { psychic: 'What can your mind do?', mortal: 'What magic have you learned?', werewolf: 'What did the spirits teach you?', mage: 'What can you change?', changeling: 'What is your magic?', wraith: 'What can a ghost like you do?' },
  freebies: 'What is still missing?', xp: 'What have you learned since?', review: 'Meet your character'
};
export const example = (splat) => FIRST[splat][1];
const ADDON_ASK = { Ghoul: 'What does the blood give you?', Revenant: 'What runs in your blood?', Fomor: 'What did it do to you?', Kinain: 'What magic did you inherit?', Enchanted: 'What did the fairies give you?' };
/** `kind`: the type of human, for the step where they differ. */
export function askFor(step, splat, kind = '') {
  const psychic = kind === true || kind === 'Psychic';
  if (step === 'concept') return FIRST[splat][0];
  if (step === 'powers' && kind in ADDON_ASK) return ADDON_ASK[kind];
  const a = ASK[step];
  return typeof a === 'object' ? a[psychic && step === 'powers' ? 'psychic' : splat] || '' : a || '';
}
export const __test = { WORDS, norm };
