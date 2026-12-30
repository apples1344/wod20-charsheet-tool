/**
 * concept.js: what somebody wrote about who they are, read as a job or a way of life. English and Indonesian. No DOM.
 * A list of words, not real understanding: what is not here gives null, and the page then says so instead of guessing.
 * This project's own words and choices.
 */
const split = (s) => s.split(',').map(x => x.trim()).filter(Boolean);
/** [type, Abilities, Backgrounds, Attributes, most Resources, English words, Indonesian words, what the type has and this work does not]. The first Ability and Attribute matter most. */
const ROWS = [
  ['investigator', 'Investigation, Firearms, Law', 'Contacts, Backup, Allies', 'Perception, Wits', 2, 'detective, police, police officer, policeman, policewoman, cop, sheriff, inspector, investigator, private eye, bounty hunter', 'polisi, polwan, detektif, reserse, intel, penyelidik, penyidik, satpol pp'],
  ['investigator', 'Investigation, Subterfuge, Expression', 'Contacts, Fame', 'Perception, Manipulation', 2, 'journalist, reporter, blogger, photographer, podcaster, paparazzi, news anchor', 'wartawan, wartawati, jurnalis, fotografer, tukang foto'],
  ['healer', 'Medicine, Science, Empathy', 'Resources, Contacts', 'Intelligence, Dexterity', 3, 'doctor, surgeon, dentist, psychiatrist, physician', 'dokter, dokter gigi, dokter hewan, psikiater'],
  ['healer', 'Medicine, Science, Empathy', 'Contacts, Resources', 'Intelligence, Dexterity', 2, 'nurse, medic, paramedic, vet, veterinarian, midwife, healer, pharmacist, mortician, coroner', 'perawat, suster, bidan, apoteker, tabib, mantri, paramedis, tukang pijat'],
  ['healer', 'Empathy, Medicine, Expression', 'Contacts, Allies', 'Perception, Charisma', 2, 'counselor, counsellor, therapist, psychologist, social worker, caregiver', 'psikolog, konselor, terapis, pekerja sosial, relawan'],
  ['healer', 'Empathy, Crafts, Medicine', 'Allies, Contacts, Resources', 'Charisma, Stamina', 2, 'housewife, stay at home dad, stay at home mom, mother, father, grandmother, grandfather, grandma, grandpa, widow, widower, nanny, babysitter, maid', 'ibu rumah tangga, bapak rumah tangga, nenek, kakek, janda, duda, pengasuh, pembantu, asisten rumah tangga'],
  ['soldier', 'Firearms, Alertness, Melee', 'Allies, Backup, Contacts', 'Stamina, Dexterity', 2, 'soldier, marine, veteran, mercenary, sniper, reservist, army officer, commando, hunter', 'tentara, prajurit, tni, marinir, kopassus, brimob, penembak jitu, pemburu, tentara bayaran'],
  ['soldier', 'Alertness, Firearms, Intimidation', 'Allies, Backup, Contacts', 'Stamina, Perception', 2, 'guard, prison guard, security guard, night watchman, watchman', 'satpam, sipir, penjaga malam, penjaga sekolah, hansip'],
  ['survivor', 'Athletics, Medicine, Alertness', 'Allies, Contacts', 'Stamina, Strength', 2, 'firefighter, fireman, rescue worker, lifeguard', 'pemadam kebakaran, petugas damkar, damkar, tim sar'],
  ['sneak', 'Stealth, Larceny, Alertness', 'Contacts, Alternate Identity', 'Dexterity, Wits', 1, 'thief, burglar, pickpocket, runaway, street kid, orphan', 'maling, pencuri, copet, pencopet, anak jalanan, buronan, anak yatim'],
  ['sneak', 'Stealth, Larceny, Alertness', 'Contacts, Alternate Identity', 'Dexterity, Wits', 2, 'smuggler, spy, assassin, locksmith, hitman, secret agent', 'penyelundup, mata mata, agen rahasia, pembunuh bayaran, tukang kunci'],
  ['sneak', 'Drive, Streetwise, Alertness', 'Contacts, Resources', 'Dexterity, Wits', 2, 'driver, trucker, courier, pilot, racer, mail carrier, mailman', 'sopir, supir, tukang ojek, ojek, ojol, kurir, tukang pos, pembalap, kernet, masinis'],
  ['tech', 'Computer, Technology, Science', 'Resources, Contacts', 'Intelligence, Wits', 2, 'hacker, programmer, developer, software engineer, sysadmin, web developer, gamer', 'programer, pemrogram, peretas, pengembang web'],
  ['tech', 'Crafts, Technology, Science', 'Resources, Contacts', 'Intelligence, Dexterity', 2, 'engineer, mechanic, technician, inventor, repairer, repairman, electrician, plumber, welder', 'insinyur, montir, mekanik, teknisi, tukang listrik, tukang servis, tukang las, tukang ledeng, penemu'],
  ['scholar', 'Science, Computer, Investigation', 'Contacts, Library, Resources', 'Intelligence, Perception', 2, 'meteorologist, weather forecaster, scientist, astronomer, biologist, chemist, geologist, physicist', 'prakirawan, pengamat cuaca, ahli cuaca, ilmuwan, astronom, ahli kimia, ahli geologi'],
  ['scholar', 'Academics, Computer, Science', 'Contacts, Allies, Library', 'Intelligence, Wits', 1, 'student, undergraduate, schoolgirl, schoolboy, teenager, dropout, intern', 'mahasiswa, mahasiswi, pelajar, siswa, siswi, murid, santri, anak kos, anak kuliahan, anak sma, remaja, anak magang'],
  ['scholar', 'Academics, Occult, Science', 'Library, Mentor, Contacts', 'Intelligence, Perception', 2, 'professor, scholar, librarian, historian, researcher, archaeologist, curator, linguist, anthropologist, philosopher, translator', 'dosen, profesor, guru besar, peneliti, sejarawan, arkeolog, pustakawan, penerjemah, budayawan'],
  ['scholar', 'Academics, Empathy, Expression', 'Contacts, Allies, Library', 'Intelligence, Charisma', 2, 'teacher, tutor, lecturer, headmaster, principal', 'guru, kepala sekolah, pengajar, guru ngaji'],
  ['scholar', 'Finance, Computer, Law', 'Resources, Contacts', 'Intelligence, Perception', 2, 'accountant, auditor, clerk, civil servant, bureaucrat, office worker, secretary, tax collector', 'akuntan, pns, asn, pegawai negeri, pegawai, karyawan, karyawati, sekretaris, juru tulis, pegawai pajak'],
  ['artist', 'Expression, Crafts, Art', 'Fame, Contacts, Dreamers', 'Perception, Dexterity', 2, 'painter, sculptor, illustrator, designer, tattoo artist, potter, artist, tailor, animator, architect', 'pelukis, seniman, seniwati, desainer, pematung, ilustrator, perajin, pengrajin, pembatik, penjahit, tukang tato, komikus, arsitek'],
  ['artist', 'Expression, Academics, Empathy', 'Fame, Contacts, Dreamers', 'Intelligence, Perception', 2, 'poet, writer, novelist, author, playwright, screenwriter', 'penulis, penyair, sastrawan, novelis, pujangga'],
  ['artist', 'Performance, Athletics, Expression', 'Fame, Contacts, Dreamers', 'Dexterity, Stamina', 2, 'dancer, acrobat', 'penari, pemain sirkus'],
  ['artist', 'Performance, Expression, Art', 'Fame, Contacts, Dreamers', 'Charisma, Manipulation', 2, 'singer, musician, pianist, guitarist, drummer, violinist, trumpeter, actor, actress, bard, comedian, dj, performer, clown, magician, model, busker', 'penyanyi, musisi, gitaris, pemain musik, aktor, aktris, pemain film, pelawak, komika, dalang, sinden, anak band, pesulap, pengamen, badut'],
  ['artist', 'Crafts, Alertness, Empathy', 'Contacts, Resources', 'Perception, Dexterity', 2, 'chef, cook, baker, barista, florist, hairdresser, barber, makeup artist, stylist', 'koki, juru masak, tukang masak, tukang roti, tukang cukur, penata rias, perias'],
  ['face', 'Expression, Computer, Performance', 'Fame, Contacts, Resources', 'Charisma, Appearance', 2, 'streamer, youtuber, influencer, content creator, celebrity, idol, beauty queen', 'selebgram, selebriti, konten kreator, artis, idola, putri kecantikan'],
  ['face', 'Law, Subterfuge, Etiquette', 'Influence, Resources, Contacts', 'Manipulation, Wits', 3, 'lawyer, judge, prosecutor, diplomat, politician, socialite, publicist, attorney', 'pengacara, jaksa, hakim, politisi, politikus, anggota dewan, sosialita, notaris'],
  ['face', 'Subterfuge, Etiquette, Finance', 'Contacts, Resources, Allies', 'Manipulation, Wits', 2, 'con artist, conman, gambler, salesman, saleswoman, salesperson, dealer, bartender, radio host, promoter, flight attendant, receptionist, waiter, waitress, cashier, shopkeeper, vendor, merchant, trader, real estate agent, tour guide', 'penipu, penjudi, sales, pedagang, penjual, tukang bakso, tukang sayur, penyiar, pramugari, pramugara, pelayan, kasir, pemandu wisata, makelar, calo, penjaga toko, penjaga warung, pemilik warung, resepsionis'],
  ['leader', 'Leadership, Politics, Finance', 'Resources, Influence, Retainers', 'Charisma, Manipulation', 3, 'ceo, banker, mayor, noble, boss, executive, landlord, heir, heiress, entrepreneur, owner, businessman, businesswoman, prince, princess', 'direktur, pengusaha, juragan, bos, bos geng, bangsawan, bupati, walikota, wali kota, gubernur, bankir, saudagar, pewaris, pangeran, putri keraton'],
  ['leader', 'Leadership, Politics, Empathy', 'Influence, Allies, Contacts', 'Charisma, Manipulation', 2, 'manager, captain, organizer, coach, activist, foreman, chief, supervisor', 'manajer, kepala desa, kades, lurah, camat, ketua rt, pak rt, ketua rw, ketua, kapten, nakhoda, mandor, pelatih, aktivis, komandan, kepala suku'],
  ['bruiser', 'Brawl, Intimidation, Streetwise', 'Contacts, Allies', 'Strength, Stamina', 2, 'boxer, bouncer, thug, brawler, gangster, fighter, wrestler, biker, dock worker, bodyguard, vigilante, martial artist, debt collector, hooligan, gang member', 'preman, petinju, tukang pukul, centeng, begal, jagoan, pesilat, pendekar, anak geng, geng motor, pegulat, pengawal, penagih utang, jawara'],
  ['bruiser', 'Crafts, Athletics, Alertness', 'Allies, Contacts', 'Strength, Stamina', 1, 'construction worker, factory worker, laborer, labourer, builder, lumberjack, janitor, cleaner, warehouse worker, porter, butcher, worker, blacksmith, carpenter', 'buruh, buruh pabrik, kuli, kuli bangunan, tukang bangunan, tukang batu, tukang kayu, tukang becak, tukang parkir, tukang sapu, tukang jagal, jagal, petugas kebersihan, penebang kayu, pandai besi, pekerja pabrik, pekerja, tukang', 'brawl, intimidation, martialarts, primalurge, melee'],
  ['bruiser', 'Athletics, Brawl, Performance', 'Fame, Contacts, Allies', 'Dexterity, Stamina', 2, 'athlete, football player, footballer, basketball player, swimmer, runner, cyclist, gymnast, surfer, skater', 'atlet, pemain bola, pesepak bola, pemain basket, perenang, pelari, pebulu tangkis, pesepeda', 'intimidation, martialarts'],
  ['mystic', 'Occult, Empathy, Expression', 'Allies, Mentor', 'Charisma, Wits', 2, 'priest, nun, monk, pastor, preacher, cultist, prophet, chaplain, imam, exorcist, missionary, rabbi', 'ustadz, ustaz, ustad, ustadzah, kiai, kyai, pendeta, romo, biksu, biarawati, pendakwah, marbot, pemangku'],
  ['mystic', 'Occult, Awareness, Empathy', 'Mentor, Contacts', 'Perception, Manipulation', 2, 'fortune teller, medium, witch, occultist, mystic, shaman, tarot reader, psychic, ghost hunter, astrologer, sorcerer, warlock, palm reader', 'dukun, paranormal, cenayang, peramal, pawang hujan, pawang, orang pintar, penyihir, anak indigo, indigo, juru kunci'],
  ['survivor', 'Survival, Animal Ken, Alertness', 'Allies, Contacts', 'Stamina, Perception', 2, 'farmer, ranger, trapper, sailor, fisherman, storm chaser, prepper, hiker, mountaineer, gardener, miner, rancher, zookeeper, diver, beekeeper', 'petani, nelayan, pelaut, penjaga hutan, pendaki, pendaki gunung, peternak, pekebun, tukang kebun, penambang, penyelam, penggembala, abk'],
  ['survivor', 'Streetwise, Survival, Alertness', 'Contacts, Allies', 'Stamina, Wits', 1, 'homeless, beggar, refugee, vagrant, drifter, scavenger, hitchhiker, unemployed, squatter', 'gelandangan, pengemis, tunawisma, pemulung, pengungsi, pengangguran, perantau']
];
/** Words that say what kind of student, teacher or writer somebody is. They add to a job, and stand for one when there is none. */
const FIELDS = [
  ['healer', 'Medicine', 'Intelligence', 'medical, medicine, nursing, kedokteran, keperawatan, farmasi, kesehatan'], ['face', 'Law', 'Manipulation', 'law, hukum'], ['artist', 'Expression', 'Perception', 'art, arts, fine art, design, seni, seni rupa, desain, sastra'],
  ['artist', 'Performance', 'Charisma', 'music, theater, theatre, drama, musik, teater'], ['tech', 'Technology', 'Intelligence', 'engineering, robotics, teknik, mesin, elektro, listrik'], ['tech', 'Computer', 'Intelligence', 'computer, software, informatika, komputer, ilmu komputer'],
  ['scholar', 'Science', 'Intelligence', 'science, physics, chemistry, biology, sains, fisika, kimia, biologi, cuaca'], ['bruiser', 'Athletics', 'Stamina', 'sports, olahraga'], ['bruiser', 'Brawl', 'Strength', 'martial arts, silat, pencak silat, karate, bela diri'],
  ['mystic', 'Occult', 'Perception', 'occult, folklore, theology, gaib, mistis, teologi'], ['leader', 'Politics', 'Charisma', 'politics, politik'], ['scholar', 'Finance', 'Intelligence', 'accounting, economics, finance, akuntansi, ekonomi'], ['soldier', 'Firearms', 'Stamina', 'military, army, militer']
];
const WORDS = [];
ROWS.forEach(([role, abis, backs, attrs, means, en, id, less = '']) => [[en, false], [id, true]].forEach(([list, indo]) => split(list).forEach(word => WORDS.push({ word, indo, role, means, less: split(less), abis: split(abis), backs: split(backs), attrs: split(attrs) }))));
FIELDS.forEach(([role, abi, attr, list]) => split(list).forEach(word => WORDS.push({ word, indo: false, field: true, role, means: 0, less: [], abis: [abi], backs: [], attrs: [attr] })));
const POOR = split('runaway, drifter, homeless, scavenger, hitchhiker, street, struggling, starving, broke, squatter, refugee, fallen, crooked, monk, nun, poor, jobless, miskin, bangkrut, jalanan, gelandangan, melarat, kere, biksu, biarawati');

/** The text as ` plain words `, so a word is found whole and never inside another ("factory" holds no actor). */
const words = (s) => ` ${String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()} `;
function hits(line) {
  const text = words(line), found = [];
  for (const w of WORDS) for (const [form, extra] of w.indo || w.word.endsWith('s') ? [[w.word, 0]] : [[w.word, 0], [`${w.word}s`, 1]]) {
    const at = text.indexOf(` ${form} `);
    if (at >= 0) { found.push({ ...w, at, end: at + form.length, extra }); break; }
  }
  const whole = found.filter(a => !found.some(b => b !== a && b.at <= a.at && b.end >= a.end && b.end - b.at > a.end - a.at)); // "con artist" is no artist
  // English puts the job last ("police photographer"), Indonesian puts it first ("guru olahraga")
  return whole.sort((a, b) => Number(Boolean(a.field)) - Number(Boolean(b.field)) || Number(b.indo) - Number(a.indo) || (a.indo ? a.at - b.at : b.at - a.at));
}
/** What the lines say, the first line first: { word, said, role, more, abis, backs, attrs, means }, or null when none is known. */
export function readConcept(...lines) {
  const all = lines.flatMap(hits), [one] = all;
  if (!one) return null;
  const two = all.find(x => x.role !== one.role || (x.field && x.abis[0] !== one.abis[0]));
  const abis = [one.abis[0], ...(two ? [two.abis[0]] : []), ...one.abis.slice(1)].filter((x, i, l) => l.indexOf(x) === i);
  const word = one.word.replace(/^ceo$/, 'CEO').replace(/^dj$/, 'DJ');
  return { word, said: one.indo ? `\u201c${word}\u201d` : `${/^[aeiou]/i.test(word) ? 'an' : 'a'} ${word}`, role: one.role, more: two && two.role !== one.role ? [two.role] : [], abis, backs: one.backs, attrs: one.attrs, less: one.less, means: isPoor(...lines) ? 1 : one.means || 2 };
}
/** Whether the words speak of somebody with next to nothing. */
export const isPoor = (...lines) => lines.some(l => POOR.some(p => words(l).includes(` ${p} `)));
export const __test = { WORDS };
