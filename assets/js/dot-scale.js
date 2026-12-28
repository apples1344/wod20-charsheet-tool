// What a number of dots means in everyday terms. Pure data and lookups.
// Names are text-only comparisons with people admired for that very skill, and imply no
// endorsement. Keep living people out of traits where a comparison could sting
// (Appearance, Manipulation, Subterfuge, Intimidation).

/** [word, plain description] for 0 to 5 dots. */
export const ATTRIBUTE_SCALE = [
  null,
  ['Weak', 'below most people'],
  ['Average', 'like most people you know'],
  ['Good', 'the best in a class or an office'],
  ['Exceptional', 'like a professional athlete or a top scholar'],
  ['Peak human', 'among the best in history']
];
export const ABILITY_SCALE = [
  ['Untrained', 'never learned it'],
  ['Beginner', 'a few lessons'],
  ['Trained', 'does it regularly, or as a job'],
  ['Expert', 'people come to them for help'],
  ['World class', 'a top professional, national team level'],
  ['Legend', 'among the best in history']
];

/** Who 5 dots looks like, by trait name. Traits without an obvious name are left out. */
export const FIVE_DOT_NAMES = {
  'Strength': 'Eddie Hall',
  'Dexterity': 'Simone Biles',
  'Stamina': 'Eliud Kipchoge',
  'Charisma': 'Martin Luther King Jr.',
  'Perception': 'Sherlock Holmes',
  'Intelligence': 'Albert Einstein',
  'Wits': 'Magnus Carlsen',
  'Athletics': 'Lionel Messi, Michael Jordan or Usain Bolt',
  'Brawl': 'Muhammad Ali',
  'Empathy': 'Fred Rogers',
  'Expression': 'William Shakespeare',
  'Leadership': 'Nelson Mandela',
  'Animal Ken': 'Jane Goodall',
  'Art': 'Leonardo da Vinci',
  'Crafts': 'Antonio Stradivari',
  'Drive': 'Max Verstappen or Ayrton Senna',
  'Larceny': 'Harry Houdini, with any lock',
  'Martial Arts': 'Bruce Lee',
  'Melee': 'Miyamoto Musashi',
  'Performance': 'Freddie Mercury',
  'Survival': 'Ernest Shackleton',
  'Academics': 'Aristotle',
  'Computer': 'Alan Turing',
  'Finance': 'Warren Buffett',
  'Investigation': 'Sherlock Holmes',
  'Law': 'Cicero',
  'Medicine': 'Hippocrates',
  'Politics': 'Abraham Lincoln',
  'Science': 'Marie Curie or Albert Einstein',
  'Technology': 'Nikola Tesla'
};

const key = (s) => String(s || '').toLowerCase().replace(/[^a-z]+/g, ' ').trim();
const BY_KEY = Object.fromEntries(Object.entries(FIVE_DOT_NAMES).map(([k, v]) => [key(k), v]));

/** 'attribute', 'ability' or '' for a dots id. Powers, Virtues and pools don't measure human skill. */
export function scaleFor(id) {
  if (/_attr_/.test(id || '')) return 'attribute';
  return /_(custom_)?abi_/.test(id || '') ? 'ability' : '';
}

/** "Drive 5: Legend, among the best in history, like Max Verstappen." or '' when there is nothing to say. */
export function dotMeaning(id, name, dots) {
  const kind = scaleFor(id);
  const n = Number(dots);
  if (!kind || !Number.isInteger(n) || n < 0) return '';
  const label = String(name || '').trim() || 'This trait';
  if (n > 5) return `${label} ${n}: beyond human limits.`;
  const step = (kind === 'attribute' ? ATTRIBUTE_SCALE : ABILITY_SCALE)[n];
  if (!step) return '';
  const who = n === 5 ? BY_KEY[key(name)] : '';
  const text = `${label} ${n}: ${step[0]}, ${step[1]}${who ? `, like ${who}` : ''}`;
  return text.endsWith('.') ? text : `${text}.`;
}
