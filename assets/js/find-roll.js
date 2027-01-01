/** find-roll.js: finds a ready roll by what the player wants to do. No DOM. */

// Everyday words, in English and Indonesian, for the names on the cards
const WORDS = {
  Punch: 'attack serang hit strike fight fist pukul memukul tinju', Kick: 'attack hit strike fight tendang menendang', Haymaker: 'punch hard hit', Bite: 'fangs drink feed gigit menggigit', Claw: 'slash rip cakar mencakar', Grab: 'grapple hold wrestle pin catch pegang tangkap menangkap', Tackle: 'charge knock down', Trip: 'sweep knock down', Disarm: 'take weapon away',
  'Blind them': 'eyes sand throw', 'Swing a weapon': 'sword knife stab cut hit club melee attack serang pedang pisau', 'Pistol whip': 'gun hit', Throw: 'knife grenade rock lempar melempar', Shoot: 'attack serang menyerang gun fire pistol rifle bow aim tembak menembak', 'Fire a burst': 'automatic gun shoot spray', 'Martial arts strike': 'karate kung fu hit',
  Dodge: 'elak avoid evade duck cover hindar menghindar mengelak', Block: 'stop defend tangkis menangkis', Parry: 'deflect defend sword', Ambush: 'surprise attack sneak',
  'Spot trouble': 'see notice hear look watch listen danger alert lihat melihat dengar mendengar waspada', 'Read someone': 'feeling mood emotion empathy', 'Catch a lie': 'truth honest detect lying bohong jujur', 'Search a place': 'find look clue investigate room cari mencari geledah', Track: 'follow trail footprints hunt lacak melacak jejak', 'Read the room': 'crowd mood party', 'Sense the uncanny': 'magic supernatural feel spirit ghost',
  Lie: 'lying deceive bluff trick bohong berbohong tipu menipu', 'Fast-talk': 'lie bluff trick confuse', 'Be believed': 'truth honest lie', Charm: 'befriend like friendly', Flirt: 'seduce romance goda menggoda rayu merayu', Banter: 'joke chat talk', Persuade: 'convince argue ask bujuk membujuk yakinkan', 'Question gently': 'interview ask interrogate tanya bertanya', Threaten: 'intimidate scare interrogate ancam mengancam', 'Loom over someone': 'intimidate scare muscle', 'Stare down': 'intimidate glare',
  Inspire: 'lead speech command motivate', 'Give a speech': 'lead crowd inspire talk pidato', Perform: 'sing play music act dance nyanyi', 'Cutting remark': 'insult', Taunt: 'insult provoke ejek', 'Fit in': 'party manners etiquette blend', 'Work the street': 'rumors contacts buy illegal gossip black market',
  Sneak: 'hide stealth quiet follow shadow sembunyi bersembunyi menyelinap diam', Climb: 'wall scale fence panjat memanjat', Jump: 'leap lompat melompat', 'Chase or flee': 'run escape sprint catch lari kabur', 'Run for hours': 'marathon endurance', Swim: 'water dive renang berenang', Drive: 'car motorcycle chase vehicle mobil motor nyetir menyetir', 'Force a door': 'break open kick dobrak mendobrak pintu', 'Smash something': 'break destroy', 'Pick a lock': 'open break in burglary steal kunci gembok',
  Repair: 'fix mend car machine betul perbaiki memperbaiki', 'Quick fix': 'repair jury rig', 'Make something': 'craft build', 'Create art': 'paint draw write gambar', 'Fake papers': 'forge document id palsu', 'Treat a wound': 'heal first aid medicine bandage doctor obati mengobati rawat', 'Look it up': 'research library study investigate', 'Use a computer': 'internet online search komputer', Hack: 'computer break in system', 'Know the occult': 'magic lore ritual vampire', 'Solve a riddle': 'puzzle enigma teka', 'Read a dream or omen': 'prophecy sign', 'Read a dream': 'prophecy omen',
  'Wake by day': 'sleep morning sun', 'Hunt the streets': 'feed blood drink victim', 'Hunt by seduction': 'feed blood drink flirt', 'Hunt by chase': 'feed blood drink run', 'Change form': 'shift shapeshift wolf crinos', 'Step sideways': 'umbra spirit gauntlet', 'Meditate for Gnosis': 'regain gnosis rest', 'Cast an effect': 'magic magick spell sphere', 'Cast a cantrip': 'magic spell art', 'Banality trigger': 'mundane', 'Understand a Dreamer': 'reverie musing',
  // the names that only Botch, the roller for Owlbear Rodeo, has
  Initiative: 'inisiatif giliran urutan turn order first start fight combat', 'Soak damage': 'got hit hurt resist armor absorb tahan luka kena pukul', Soak: 'got hit hurt resist armor tahan', Damage: 'hurt harm luka',
  'Resist frenzy': 'rage beast anger control marah', 'Resist fear': 'rotschreck fire sun courage takut api', 'Hunt for blood': 'feed drink victim hungry darah lapar', 'Notice something by day': 'wake sleep daytime bangun', Degeneration: 'sin humanity conscience dosa', 'Check for frenzy': 'rage anger marah',
  'Cast an Effect': 'magic magick spell sphere arete sihir', 'Paradox backlash': 'magic mirror', 'Unleash an Art': 'magic wild glamour sihir', 'Resist Banality': 'mundane trigger', 'Use a sorcerer\u2019s Path': 'magic spell sihir', 'Use a psychic power': 'mind telepathy', 'True Faith': 'pray cross holy doa iman'
};
const plain = (s) => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const FILLER = new Set(['a', 'an', 'the', 'to', 'at', 'on', 'in', 'my', 'i', 'want', 'someone', 'somebody', 'something', 'past', 'with', 'of', 'for', 'it', 'him', 'her', 'them']);

/** How well a card fits: 0 is no fit. Every word asked for has to appear, whole or as a beginning; `loose` settles for one. */
export function fit(query, { name, text = '' }, loose = false) {
  const all = plain(query).split(' ').filter(Boolean);
  const asked = all.filter(w => !FILLER.has(w));
  if (!all.length) return 0;
  const inName = plain(name).split(' '), inWords = plain(WORDS[name] || '').split(' '), inText = plain(text).split(' ');
  let score = 0;
  for (const w of asked.length ? asked : all) {
    const stem = w.length > 5 ? w.replace(/(ing|ed|es|s)$/, '').replace(/([b-df-hj-np-tv-z])\1$/, '$1') : w;
    const hit = (list) => list.some(x => x && (x === w || (w.length > 1 && x.startsWith(w)) || (stem.length > 2 && x.startsWith(stem))));
    if (hit(inName)) score += 4; else if (hit(inWords)) score += 2; else if (w.length > 2 && hit(inText)) score += 1; else if (!loose) return 0;
  }
  return score && score + (plain(name).startsWith(plain(query)) ? 3 : 0);
}

/** The cards that fit, best first. When no card has every word, those with some of them. `entries`: [{ name, lines }]. */
export function findRolls(query, entries, most = 12) {
  for (const loose of [false, true]) {
    const found = entries.map(e => [fit(query, { name: e.name, text: (e.lines || []).join(' ') }, loose), e]).filter(([n]) => n).sort((a, b) => b[0] - a[0]);
    if (found.length) return found.slice(0, most).map(([, e]) => e);
  }
  return [];
}
