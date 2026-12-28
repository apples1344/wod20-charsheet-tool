/**
 * addons.js: humans touched by the other games: ghouls, revenants, Kinfolk, fomori, kinain, the enchanted and the
 * people around mages. No DOM. Names, numbers and pages only, each kind by its own game's book; what a power does stays there.
 * Checked against V20 p.497-503, Ghouls & Revenants p.40-43, 55-140, W20 p.377-386, 428-437, C20 p.454-463 and
 * M20 Gods & Monsters p.33-34, 187-191.
 */
const GR = 'Ghouls & Revenants';

/** `power`: what the rows of the first column hold. `pools`: the extra pools this kind has. `kin`: the one question its powers depend on. */
export const ADDONS = {
  Ghoul: { rules: 'mortal_ghoul', from: 'Vampire', power: ['Disciplines', 'Discipline'], pools: ['blood'], kin: { label: 'Whose blood', ask: 'Whose blood do you drink?' }, blurb: 'Fed by a vampire: strong, ageless and hooked.', source: `${GR} p.115–141, V20 p.497` },
  Revenant: { rules: 'mortal_revenant', from: 'Vampire', power: ['Disciplines', 'Discipline'], pools: ['blood'], kin: { label: 'Family', ask: 'Which family are you from?' }, blurb: 'Born half ghoul, into a family that serves.', source: `${GR} p.89–141, V20 p.497` },
  Kinfolk: { rules: 'mortal_kinfolk', from: 'Werewolf', power: ['Gifts', 'Gift'], pools: ['gnosis'], kin: { label: 'Tribe', ask: 'Which tribe is your family?' }, blurb: 'Werewolf family who never change shape.', source: 'W20 p.380–386' },
  Fomor: { rules: 'mortal_fomor', from: 'Werewolf', power: ['Powers', 'power'], pools: ['rage', 'gnosis'], blurb: 'A foul spirit moved in and changed the body.', source: 'W20 p.428–437' },
  Kinain: { rules: 'mortal_kinain', from: 'Changeling', power: ['Arts', 'Art'], pools: ['glamour', 'banality'], kin: { label: 'Heritage', ask: 'Which kith is your fairy parent?' }, blurb: 'Child of a changeling, with a little magic.', source: 'C20 p.459–461' },
  Enchanted: { rules: 'mortal_enchanted', from: 'Changeling', power: ['Bestowments', 'Bestowment'], pools: ['glamour', 'banality'], blurb: 'Let into the fairy world, for as long as it lasts.', source: 'C20 p.460–463' },
  Consor: { rules: 'mortal_consor', from: 'Mage', power: null, pools: [], blurb: 'A skilled ally of mages who knows the truth.', source: 'M20 Gods & Monsters p.187–191' },
  Acolyte: { rules: 'mortal_acolyte', from: 'Mage', power: null, pools: [], blurb: 'Helps mages, and may not know what they are.', source: 'M20 Gods & Monsters p.187–191' }
};
export const addonOf = (state) => (state?.splat === 'mortal' ? ADDONS[state.inputs?.mortal_char_type] || null : null);
export const typeOf = (state) => (state?.splat === 'mortal' ? String(state.inputs?.mortal_char_type || '') : '');
/** Ghoul and revenant: the two that carry vampire blood. */
export const hasVitae = (state) => ['Ghoul', 'Revenant'].includes(typeOf(state));
export const POOL_NAMES = { blood: 'Blood', glamour: 'Glamour', gnosis: 'Gnosis', rage: 'Rage', banality: 'Banality' };

/* ---------- ghouls ---------- */

/** Disciplines any ghoul can learn, whoever feeds them (V20 p.500). */
export const PHYSICAL = ['Celerity', 'Fortitude', 'Potence'];
export const INDEPENDENT = 'Independent';
/** What a clan's blood does to a ghoul in time (Ghouls & Revenants p.55-79). Our own words. */
export const GHOUL_CLANS = {
  Assamite: ['Your blood slowly turns black, and worse follows', 55], Brujah: ['Your temper runs short', 57], 'Followers of Set': ['Daylight starts to hurt', 59], Gangrel: ['The moon pulls at your temper', 61], Giovanni: ['A wrong done to the family has to be avenged', 63],
  Lasombra: ['Shadows lean toward you, and people may notice', 65], Malkavian: ['Nightmares or a phobia, and in time worse', 67], Nosferatu: ['Your looks fade: 1 or 2 Appearance in time', 69], Ravnos: ['One vice you find hard to resist', 71],
  Toreador: ['You see threats to your master everywhere', 73], Tremere: ['A blood bond is twice as hard to break', 75], Tzimisce: ['Ordinary people feel uneasy near you', 77], Ventrue: ['You find it hard to refuse a Ventrue', 79]
};

/** [Disciplines, what their blood does, page]. The Obertus of the Narov line learn Dominate, not Obfuscate. */
export const FAMILIES = {
  Bratovich: [['Animalism', 'Fortitude', 'Vicissitude'], 'Frenzy is harder to hold back', 90, 'Hunters and hound breeders, poor and savage.'], 'D’Habi': [['Presence', 'Obfuscate', 'Daimonion'], 'Your will breaks easily', 92, 'Servants of a dark cult, born to obey.'],
  Ducheski: [['Auspex', 'Dominate', 'Thaumaturgy'], 'No Talent of yours goes above 2', 94, 'Clever makers of machines, bad with people.'], Enrathi: [['Dominate', 'Obfuscate', 'Potence'], 'Conscience stops at 2 and Humanity at 3', 96, 'Traders in people. Not a gentle start.'],
  Grimaldi: [['Celerity', 'Dominate', 'Fortitude'], 'You can hardly stop praising your family', 98, 'Rich and polished, and proud of it.'], 'Kairouan Brotherhood': [['Auspex', 'Celerity', 'Obfuscate'], 'You heal slowly', 100, 'Trained in secret, loyal to each other.'],
  Obertus: [['Auspex', 'Obfuscate', 'Vicissitude'], 'An obsession that never lets go', 102, 'Scholars who read until it hurts.'], Oprichniki: [['Animalism', 'Obfuscate', 'Potence'], 'At least one ghost follows you', 104, 'Old Russian enforcers with many ghosts.'],
  Rafastio: [['Animalism', 'Auspex', 'Thaumaturgy'], 'Your powers rise and fall with the moon', 106, 'A family of witches who bow to nobody.'], Rossellini: [['Dominate', 'Fortitude', 'Necromancy'], 'Everyone looks like a corpse to you', 108, 'Helpers of a clan that deals with the dead.'],
  'Servants of Anushin-Rawan': [['Auspex', 'Obfuscate', 'Presence'], 'You must serve her descendants when you meet them', 110, 'Perfect hosts from a hidden island.'], Zantosa: [['Auspex', 'Presence', 'Vicissitude'], 'Every new pleasure can become a habit', 112, 'Lovers of luxury who never have enough.']
};
/** The highest Discipline a ghoul reaches, by the Generation of the donor (V20 p.499). The Domitor Background says who that is (Ghouls & Revenants p.122). */
export const donorCap = (domitor) => ({ 4: 2, 5: 3 }[domitor] || 1);
/** Vampire blood a body holds: 2, and more with age (V20 p.501). */
export const bloodCap = (type, years) => Math.min(10, 2 + Math.floor(Math.min(3000, Math.max(0, Number.parseInt(years, 10) || 0)) / (type === 'Revenant' ? 100 : 200)));

/* ---------- Kinfolk ---------- */

/** W20 p.381. `most`: the highest rating allowed. */
export const KIN_TRIBES = {
  'Bone Gnawers': { never: ['Pure Breed'], most: ['Resources', 3] }, 'Glass Walkers': { never: ['Pure Breed', 'Mentor'] }, 'Red Talons': { never: ['Resources'], rarely: ['Allies', 'Contacts'], note: 'human Allies or Contacts' }, 'Shadow Lords': { never: ['Mentor'] },
  'Silent Striders': { most: ['Resources', 3] }, 'Silver Fangs': { needs: ['Pure Breed', 1] }, Stargazers: { most: ['Resources', 3] }, Wendigo: { most: ['Resources', 3] }
};
/** Gifts made for Kinfolk (W20 p.383-384). They are learned in play, never at creation. */
export const KIN_GIFTS = [['Eve’s Touch', 383], ['Dona Nobis Pacem', 383], ['Echoes', 384]];

/* ---------- fomori ---------- */

const F = 'Animal Control|430|Call sick animals and send them; Armored Hide|430|Thick skin that takes the blow; Armored Skin|430|Cuts and bullets hurt you less; Berserker|430|Rage like a werewolf’s, and the frenzy too; Bestial Mutation|430|Turn into something nobody should see; Body-Barbs|431|Bone blades on your arms and legs; Body Expansion|431|Stretch up to a giant’s size; Brain Eating|431|Gnaw at somebody’s mind; Cancerous Carapace|431|Growths harden into armor; Cause Insanity|431|Push a mind over the edge; Chameleon Coloration|431|Blend in with what is behind you; Claws and Fangs|431|Natural weapons you can’t hide; Darksight|432|See in complete darkness; Deception|432|Hide the taint, or fake it; Dentata Orifice|432|A second mouth, well hidden; Echoes of Wrath|432|Bring out the worst in someone; Ectoplasmic Extrusion|432|Grow tentacles of slime; Exoskeleton|432|A bone shell with great strength; Extra Limbs|432|More arms, or something like them; Extra Speed|432|One more action every turn; Eyes of the Wyrm|432|A look that freezes people; Fiery Discharge|433|Spit burning fluid; Footpads|433|Walk without a sound; Frog Tongue|433|A long, sticky tongue; Fungal Touch|433|Infect with a touch; Fungal Udder|433|Feed others of your kind; Gaseous Form|434|Turn into foul gas; Gifted Fomor|434|Learn a twisted werewolf Gift; Hazardous Breath|434|Breath that harms; Hazardous Heave|434|Spew something that burns; Hell’s Hide|434|Fire hardly hurts you; Homogeneity|434|Dampen other creatures’ powers; Immunity to the Delirium|434|See werewolves and keep your head; Infectious Touch|434|Pass on a terrible sickness; Invisibility|434|Unseen while you concentrate; Lashing Tail|435|A tail that hits hard; Malleate|435|Venom that melts flesh; Maw of the Wyrm|435|Swallow things whole; Mega-Attribute|435|One Physical Attribute far beyond human; Mind Blast|435|Cripple with mental pain; Molecular Weakening|435|Make solid things fall apart; Nimbleness|435|Balance no human has; Noxious Breath|435|Fumes that stir ugly cravings; Noxious Miasma|435|A cloud of spores around you; Numbing|436|Feel no pain at all; Phoenix Form|436|Become a walking fire; Poison Tumors|436|Whoever hits you gets poisoned; Rat Head|436|Squeeze through tiny holes; Regeneration|436|Wounds close before their eyes; Roar of the Wyrm|436|A scream that breaks courage; Sense Gaia|436|Smell werewolves and their friends; Sense the Unnatural|436|Notice other creatures nearby; Shadowplay|436|Wrap yourself in shadow; Size Shift|437|Grow as big as a horse or a rhino; Skittersight|437|Send your eyes out to look; Slither Skin|437|Shed a skin that obeys you; Slobbersnot|437|Slime that lets you slip free; Spirit Ties|437|A link to spirits: 1 Gnosis a dot; Stomach Pumper|437|Vomit acid at a distance; Tar Skin|437|Weapons stick to you; Toxic Secretions|437|Your blood and sweat burn; Triatic Sense|437|Smell of something other than the Wyrm';
/** [name, page, our own line] */
export const FOMOR_POWERS = F.split('; ').map(s => { const [name, page, line] = s.split('|'); return [name, Number(page), `${line}.`]; });
/** Every fomor has one of these (W20 p.429). */
export const FOMOR_COMMON = ['Armored Skin', 'Berserker', 'Gifted Fomor'];
export const DELIRIUM = 'Immunity to the Delirium';
/** Powers that can be taken more than once, and how often. Every other one is there or not. */
export const FOMOR_TIMES = { 'Body-Barbs': 3, 'Mega-Attribute': 3, 'Size Shift': 3, 'Spirit Ties': 5, 'Toxic Secretions': 5, 'Gifted Fomor': 3 };

/* ---------- kinain and the enchanted ---------- */

export const REALM_NAMES = ['Actor', 'Fae', 'Nature', 'Prop', 'Scene', 'Time'];
export const isRealm = (name) => REALM_NAMES.some(r => new RegExp(`^\\s*${r}\\s*$`, 'i').test(name || ''));
/** The Realm each kith is best with, and the page (C20 p.89-113). */
export const KITH_REALM = { Boggan: ['Actor', 89], Clurichaun: ['Actor', 91], Eshu: ['Scene', 93], Nocker: ['Prop', 95], Piskie: ['Actor', 97], Pooka: ['Nature', 99], Redcap: ['Nature', 101], Satyr: ['Fae', 103], Selkie: ['Nature', 105], 'Arcadian Sidhe': ['Time', 107], 'Autumn Sidhe': ['Fae', 109], Sluagh: ['Prop', 111], Troll: ['Fae', 113] };
/** The two Birthrights of each kith; a kinain has one, and rarely the magical kind (C20 p.460). */
export const KITH_BIRTHRIGHTS = {
  Boggan: ['Craftwork', 'Social Dynamics'], Clurichaun: ['Twinkling of an Eye', 'Fighting Words'], Eshu: ['Serendipity', 'Talecraft'], Nocker: ['Make It Work', 'Fix-It'], Piskie: ['Nimble', 'Blending In'], Pooka: ['Confidante', 'Shapechanging'], Redcap: ['Dark Appetite', 'Bully Browbeat'],
  Satyr: ['Physical Prowess', 'Gift of Pan'], Selkie: ['Ocean’s Grace', 'Seal Form'], 'Arcadian Sidhe': ['Unearthly Beauty', 'Noble Bearing'], 'Autumn Sidhe': ['Unearthly Beauty', 'Noble Bearing'], Sluagh: ['Squirm', 'Sharpened Senses'], Troll: ['Strong of Will and Body', 'Titan’s Power']
};
/** [name, page, our own line] (C20 p.462-463) */
export const BESTOWMENTS = [['Cry For Aid', 462, 'Say a name, and your fairy friend knows you need help.'], ['Just In Time', 462, 'You always arrive at the right moment.'], ['Tinker', 462, 'Machines and crafts come easily to you.'], ['Heart of Fear', 462, 'You can frighten anyone.'], ['Animal Speech', 462, 'Animals talk to you, and you understand.'],
  ['Incredible Might', 462, 'Stronger than you look, and sometimes much stronger.'], ['Courtly Grace', 462, 'Charm that few can resist.'], ['This Is True', 463, 'People believe you when you tell the truth.'], ['Soothing Aura', 463, 'Fights stop for a moment when you speak.']];

/* ---------- what a name belongs to ---------- */

const norm = (s) => String(s || '').toLowerCase().replace(/\s*\([^()]*\)\s*$/, '').replace(/[^a-z]/g, '');
const POWER_NAMES = { Powers: FOMOR_POWERS.map(p => p[0]), Bestowments: BESTOWMENTS.map(b => b[0]), Gifts: KIN_GIFTS.map(g => g[0]), Realms: REALM_NAMES };
export const isPower = (kind, name) => (POWER_NAMES[kind] || []).some(n => norm(n) === norm(name));
export const familyOf = (state) => { const t = norm(state?.inputs?.mortal_char_kin); return typeOf(state) === 'Revenant' && t ? Object.keys(FAMILIES).find(k => t.includes(norm(k))) || '' : ''; };
export const donorClan = (state) => { const t = norm(state?.inputs?.mortal_char_kin); return typeOf(state) === 'Ghoul' && t ? Object.keys(GHOUL_CLANS).find(k => t.includes(norm(k))) || '' : ''; };
export const kinTribe = (state) => { const t = norm(state?.inputs?.mortal_char_kin); return typeOf(state) === 'Kinfolk' && t ? Object.keys(KIN_TRIBES).find(k => t.includes(norm(k).replace(/s$/, ''))) || '' : ''; };
export const heritageOf = (state) => { const t = norm(state?.inputs?.mortal_char_kin); return typeOf(state) === 'Kinain' && t ? Object.keys(KITH_REALM).find(k => t.includes(norm(k))) || '' : ''; };

/** The line that comes with a family, a clan's blood or a fairy parent, or ''. */
export function kinText(state) {
  const f = familyOf(state), c = donorClan(state), h = heritageOf(state);
  if (f) return `Family weakness: ${FAMILIES[f][1]} (${GR} p.${FAMILIES[f][2]}).`;
  if (c) return `In time, their blood shows: ${GHOUL_CLANS[c][0].replace(/^./, x => x.toLowerCase())} (${GR} p.${GHOUL_CLANS[c][1]}).`;
  if (h) return `Birthright (choose one): ${KITH_BIRTHRIGHTS[h].join(' or ')} (C20 p.${KITH_REALM[h][1]}).`;
  return '';
}
export const birthrightLine = (heritage, one) => `Birthright: ${one} (C20 p.${KITH_REALM[heritage][1]}).`;
export const isOurKinText = (text) => { const t = String(text || '').trim(); return !t || /^(Family weakness: |In time, their blood shows: |Birthright( \(choose one\))?: )/.test(t); };

/** A family's own limit on one trait, or 0. (Ducheski and Enrathi) */
export function familyCap(state, id) {
  const f = familyOf(state);
  if (f === 'Ducheski' && /_(custom_)?abi_0_/.test(id)) return 2;
  if (f === 'Enrathi' && id === 'mortal_adv_2_conscience') return 2;
  if (f === 'Enrathi' && id === 'mortal_adv_2_self-control') return Math.max(1, 3 - (Number(state.dots?.mortal_adv_2_conscience) || 1));
  if (f === 'Enrathi' && id === 'mortal_humanity_dots') return 3;
  return 0;
}

/** Gnosis that comes from the Merit: 5 points give 1, 6 give 2, 7 give 3 (W20 p.383). */
export function meritGnosis(state) {
  const k = Object.keys(state.inputs || {}).find(x => /^mortal_merit_\d+_name$/.test(x) && /^\s*gnosis\b/i.test(state.inputs[x]));
  return k ? Math.min(3, Math.max(0, (Number.parseInt(state.inputs[k.replace(/_name$/, '_cost')], 10) || 0) - 4)) : 0;
}
/** Rows of the first column with dots: [{ name, dots, id }]. */
export const powerRows = (state) => Object.keys(state.dots || {}).filter(k => /^mortal_adv_0_\d+_dots$/.test(k) && Number(state.dots[k]) > 0).map(k => ({ id: k, name: String(state.inputs?.[k.replace(/_dots$/, '_name')] || '').trim(), dots: Number(state.dots[k]) }));
export const hasPower = (state, name) => powerRows(state).find(r => norm(r.name) === norm(name))?.dots || 0;
/** Starting points of the extra pools: { id: dots }. */
export function addonPools(state) {
  const t = typeOf(state), out = {};
  if (hasVitae(state)) out.mortal_blood_dots = bloodCap(t, state.inputs?.mortal_years);
  if (t === 'Kinain') Object.assign(out, { mortal_glamour_dots: 2, mortal_banality_dots: 3 });
  if (t === 'Enchanted') Object.assign(out, { mortal_glamour_dots: 6 });
  if (t === 'Kinfolk') out.mortal_gnosis_dots = meritGnosis(state);
  if (t === 'Fomor') Object.assign(out, { mortal_rage_dots: hasPower(state, 'Berserker') ? 5 : 0, mortal_gnosis_dots: Math.min(5, hasPower(state, 'Spirit Ties')) });
  return out;
}
export { norm as plainName };
