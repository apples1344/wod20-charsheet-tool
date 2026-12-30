/**
 * skills.js: what somebody is good at, in everyday words, English and Indonesian, and the traits each one uses. No DOM.
 * A pick is written as a key ("haggling"), as a player's own word with the Ability they chose ("juggling~athletics"),
 * or, on characters from before version 1.37, as one of the twelve types ("artist"). Several are joined with "+".
 * This project's own words and pairings: the Storyteller decides what is rolled.
 */
import { QUICK_ROLES } from './quickstart.js';

export const MOST = 5;
const split = (s) => String(s || '').split(',').map(x => x.trim()).filter(Boolean);
const plain = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const slug = (s) => plain(s).replace(/ /g, '-');
const bare = (s) => String(s || '').toLowerCase().replace(/[^a-z]/g, '');

/** Name | type | Attributes | Abilities, best first | other words for it, English and Indonesian. */
const LIST = `
Talking|face|Charisma,Manipulation|Expression,Empathy|chatting,conversation,small talk,charm,ngobrol,bicara,basa basi,pandai bicara
Negotiating|face|Manipulation,Wits|Etiquette,Subterfuge|negotiation,mediating,deals,diplomacy,negosiasi,nego,diplomasi,mediasi,berunding
Haggling|face|Manipulation,Wits|Finance,Streetwise|bargaining,trading,buying cheap,tawar menawar,menawar,berdagang,dagang
Selling|face|Charisma,Manipulation|Empathy,Finance|sales,marketing,promotion,pitching,jualan,berjualan,promosi,menjual
Acting|artist|Charisma,Manipulation|Performance,Expression|drama,theatre,theater,improv,akting,teater,sandiwara,seni peran
Lying|face|Manipulation,Wits|Subterfuge|bluffing,deceiving,poker face,scamming,conning,bohong,berbohong,menipu,ngibul,gertak
Flirting|face|Appearance,Charisma|Subterfuge,Empathy|seduction,seducing,dating,merayu,menggoda,ngegombal,gombal,pdkt
Comforting|healer|Charisma,Perception|Empathy|listening,caring,kindness,counseling,counselling,menghibur,mendengarkan,curhat,menenangkan
Reading people|investigator|Perception,Manipulation|Empathy|people watching,spotting lies,intuition,membaca orang,menilai orang,menebak pikiran
Persuading|face|Manipulation,Charisma|Persuasion,Expression|convincing,persuasion,debate,debating,arguing,membujuk,meyakinkan,debat,berdebat
Making friends|face|Charisma,Appearance|Empathy,Etiquette|socializing,networking,partying,bergaul,berteman,cari teman,nongkrong,relasi
Leading|leader|Charisma,Manipulation|Leadership|leadership,command,commanding,organizing people,motivating,memimpin,kepemimpinan,mengatur orang,memotivasi
Public speaking|leader|Charisma,Manipulation|Expression,Leadership|speeches,speech,preaching,presenting,mc,pidato,ceramah,berpidato,presentasi,dakwah,khotbah
Teaching|scholar|Charisma,Intelligence|Expression,Academics|explaining,tutoring,mentoring,mengajar,menjelaskan,membimbing
Threatening|bruiser|Manipulation,Strength|Intimidation|intimidating,intimidation,scaring people,bullying,interrogating,mengancam,menakuti,mengintimidasi,menggertak,interogasi
Good manners|face|Charisma,Wits|Etiquette|etiquette,politeness,court manners,sopan santun,tata krama,unggah ungguh,sopan
Hosting|face|Charisma,Perception|Etiquette,Empathy|serving,hospitality,waiting tables,customer service,melayani,menjamu,pelayanan
Gossip|face|Manipulation,Perception|Streetwise,Empathy|rumors,rumours,gathering news,gosip,ngerumpi,ghibah,cari info
Politics|leader|Manipulation,Charisma|Politics|campaigning,scheming,intrigue,politik,kampanye,lobi,melobi
Being famous|artist|Charisma,Appearance|Expression,Performance|influencing,streaming,content creation,social media,ngonten,bikin konten,medsos
Matchmaking|face|Perception,Charisma|Empathy|jodoh,mak comblang,menjodohkan
Parenting|healer|Charisma,Stamina|Empathy|babysitting,childcare,raising children,mengasuh,mengasuh anak,momong,jaga anak
Joking|artist|Charisma,Wits|Expression,Performance|comedy,humor,humour,stand up,melucu,melawak,komedi,bercanda
Fighting|bruiser|Strength,Dexterity|Brawl|brawling,fists,punching,street fighting,berkelahi,tawuran,gelut,baku hantam,pukul pukulan
Martial arts|bruiser|Dexterity,Strength|Martial Arts,Brawl|karate,judo,kung fu,mma,jujitsu,boxing,silat,pencak silat,taekwondo,bela diri,tinju,muay thai,gulat
Wrestling|bruiser|Strength,Stamina|Brawl,Athletics|grappling,pinning,bergulat
Weapons|soldier|Dexterity,Stamina|Firearms,Melee|arms,combat,senjata,perang
Guns|soldier|Dexterity,Perception|Firearms|shooting,firearms,sniping,pistols,rifles,marksmanship,menembak,pistol,senapan,tembak
Archery|soldier|Dexterity,Perception|Athletics,Firearms|bow,bows,crossbow,memanah,panahan,panah
Blades|soldier|Dexterity,Strength|Melee|swords,sword fighting,fencing,knives,knife fighting,pedang,pisau,golok,celurit,keris,anggar,main pisau
Throwing|soldier|Dexterity,Strength|Athletics|throwing knives,melempar,lempar,lempar pisau
Tactics|soldier|Wits,Intelligence|Leadership,Alertness|strategy,military,planning,chess,strategi,taktik,siasat,catur
Athletics|bruiser|Dexterity,Stamina|Athletics|sports,exercise,gym,working out,fitness,olahraga,atletik,nge gym,senam,badminton,bulu tangkis,sepak bola,futsal,basketball,football,basket
Running|survivor|Stamina,Dexterity|Athletics|outrunning trouble,sprinting,marathon,escaping,jogging,lari,berlari,kabur,maraton
Climbing|sneak|Dexterity,Strength|Athletics|parkour,scaling walls,memanjat,manjat,panjat tebing
Swimming|survivor|Stamina,Strength|Athletics|diving,surfing,berenang,renang,menyelam,selancar
Lifting|bruiser|Strength,Stamina|Athletics|strength,heavy lifting,bodybuilding,carrying,angkat beban,mengangkat,angkut barang,tenaga kuat
Enduring|survivor|Stamina,Wits|Survival,Athletics|toughness,endurance,taking a hit,staying awake,tahan banting,begadang,tahan sakit,daya tahan
Dancing|artist|Dexterity,Charisma|Performance,Athletics|ballet,choreography,menari,nari,joget,tari,balet
Acrobatics|sneak|Dexterity,Stamina|Athletics,Performance|gymnastics,juggling,balance,akrobat,akrobatik,salto,sulap bola
Driving|sneak|Dexterity,Wits|Drive|cars,racing,motorcycles,motorbikes,motorcycle,getaway driving,truck driving,menyetir,mengemudi,nyetir,naik motor,ngebut,balapan
Flying|sneak|Dexterity,Wits|Technology,Drive|piloting,planes,drones,helicopters,menerbangkan pesawat,drone
Boats|survivor|Wits,Strength|Survival,Drive|sailing,rowing,melaut,berlayar,mendayung,perahu,kapal
Riding|survivor|Dexterity,Charisma|Animal Ken,Athletics|horses,horse riding,berkuda,naik kuda
Dodging|sneak|Dexterity,Wits|Athletics|reflexes,evading,menghindar,mengelak,refleks
Surviving|survivor|Stamina,Perception|Survival|wilderness,camping,outdoors,bushcraft,foraging,bertahan hidup,berkemah,kemping,alam bebas,mendaki,hiking,naik gunung
Hunting|survivor|Perception,Dexterity|Survival,Stealth|trapping,berburu,memasang jebakan
Fishing|survivor|Wits,Stamina|Survival|memancing,mancing,menjala,cari ikan
Farming|survivor|Stamina,Intelligence|Survival,Crafts|gardening,plants,growing food,bertani,berkebun,menanam,bercocok tanam,tanaman
Tracking|survivor|Perception,Wits|Survival,Investigation|following tracks,melacak,mengikuti jejak,jejak
Finding the way|survivor|Perception,Intelligence|Survival,Streetwise|navigation,maps,directions,navigasi,baca peta,hafal jalan
Weather|scholar|Perception,Intelligence|Science,Survival|forecasting,weather forecasting,meteorology,cuaca,prakiraan cuaca,meteorologi,membaca cuaca
Animals|survivor|Charisma,Manipulation|Animal Ken|animal handling,dogs,cats,pets,training animals,hewan,binatang,kucing,anjing,burung,melatih hewan,ternak,beternak
Sneaking|sneak|Dexterity,Wits|Stealth|stealth,hiding,moving quietly,tailing,menyelinap,mengendap endap,bersembunyi,ngumpet,membuntuti
Lockpicking|sneak|Dexterity,Intelligence|Larceny,Technology|locks,breaking in,burglary,safecracking,membobol,bobol kunci,buka kunci,gembok
Pickpocketing|sneak|Dexterity,Wits|Larceny,Stealth|stealing,theft,shoplifting,mencopet,nyopet,mencuri,nyolong
Sleight of hand|sneak|Dexterity,Manipulation|Larceny,Performance|card tricks,stage magic,magic tricks,cheating at cards,sulap,trik kartu,main curang
Street smarts|sneak|Wits,Manipulation|Streetwise|streetwise,underworld,knowing the streets,black market,anak jalanan,jalanan,pasar gelap,tahu jalan,kenal preman
Disguise|sneak|Manipulation,Appearance|Subterfuge,Performance|impersonation,costumes,cosplay,menyamar,penyamaran,kostum
Spotting trouble|survivor|Perception,Wits|Alertness|alertness,noticing things,paying attention,danger sense,waspada,siaga,mengenali bahaya,teliti,awas
Remembering faces|investigator|Intelligence,Perception|Investigation,Alertness|memory,good memory,names,mengingat wajah,ingatan,hafalan,daya ingat,hafal wajah
Smuggling|sneak|Wits,Manipulation|Larceny,Streetwise|hiding things,contraband,menyelundupkan,selundup
Forging|sneak|Dexterity,Intelligence|Larceny,Crafts|forgery,fake papers,counterfeiting,memalsukan,pemalsuan,palsu dokumen
Gambling|face|Wits,Manipulation|Subterfuge,Streetwise|poker,cards,betting,judi,berjudi,main kartu,taruhan
Spying|sneak|Perception,Manipulation|Stealth,Investigation|espionage,surveillance,eavesdropping,memata matai,mengintai,nguping,intelijen
Staying unnoticed|sneak|Wits,Dexterity|Stealth,Subterfuge|blending in,being forgotten,tidak menonjol,membaur
Studying|scholar|Intelligence,Wits|Academics|reading,books,learning,school,belajar,membaca,baca buku,sekolah,kuliah,menghafal
Investigating|investigator|Perception,Intelligence|Investigation|detective work,solving crimes,clues,searching,menyelidiki,investigasi,mencari petunjuk,detektif
Research|scholar|Intelligence,Perception|Research,Investigation|digging up facts,archives,library work,riset,meneliti,penelitian,cari data,skripsi
Science|scholar|Intelligence,Perception|Science|physics,biology,sains,fisika,biologi,ilmu alam,ipa,laboratorium,eksperimen
Chemistry|scholar|Intelligence,Dexterity|Science,Medicine|poisons,explosives,drugs,kimia,racun,meracik
Mathematics|scholar|Intelligence,Wits|Science,Academics|maths,math,statistics,counting,matematika,berhitung,statistik
History|scholar|Intelligence,Perception|Academics|archaeology,museum,sejarah,arkeologi
Law|face|Intelligence,Manipulation|Law|legal,contracts,courts,hukum,undang undang,kontrak
Money|leader|Intelligence,Wits|Finance|finance,accounting,investing,business,banking,keuangan,akuntansi,uang,bisnis,investasi,pembukuan,wirausaha
Paperwork|scholar|Intelligence,Manipulation|Bureaucracy,Law|bureaucracy,administration,office work,red tape,administrasi,birokrasi,surat menyurat,urus surat
Languages|scholar|Intelligence,Charisma|Academics,Expression|translating,linguistics,english,foreign languages,bahasa,menerjemahkan,bahasa asing,bahasa inggris
Writing|artist|Intelligence,Perception|Expression,Academics|poetry,storytelling,blogging,journalism,novels,menulis,puisi,cerita,bercerita,mendongeng,novel,jurnalistik
Puzzles|scholar|Wits,Intelligence|Enigmas,Investigation|riddles,games,logic,codes,cryptography,teka teki,tebak tebakan,logika,sandi,kode
Philosophy|scholar|Intelligence,Wits|Academics,Enigmas|ethics,deep thoughts,filsafat,filosofi,berpikir
Psychology|healer|Perception,Intelligence|Empathy,Medicine|minds,profiling,psikologi,kejiwaan
Trivia|scholar|Intelligence,Wits|Academics|general knowledge,pop culture,quizzes,pengetahuan umum,cerdas cermat,kuis
Planning|leader|Intelligence,Wits|Leadership,Finance|organizing,organising,scheduling,project management,event planning,merencanakan,mengorganisir,mengatur acara,perencanaan
Healing|healer|Intelligence,Dexterity|Medicine|medicine,doctoring,surgery,nursing,treating wounds,mengobati,menyembuhkan,merawat,kedokteran,pengobatan,operasi
First aid|healer|Dexterity,Wits|Medicine|bandaging,cpr,p3k,pertolongan pertama,membalut luka
Herbs|healer|Intelligence,Perception|Medicine,Survival|herbal medicine,folk remedies,jamu,herbal,obat tradisional,ramuan
Massage|healer|Dexterity,Strength|Medicine,Empathy|pijat,memijat,urut
Cooking|artist|Perception,Dexterity|Crafts|baking,food,coffee,brewing,memasak,masak,kuliner,bikin kue,kopi,seduh kopi
Cleaning up|sneak|Stamina,Perception|Crafts,Investigation|housework,tidying,laundry,hiding evidence,bersih bersih,beres beres,mencuci,menyapu
Repairing|tech|Dexterity,Intelligence|Crafts,Technology|fixing things,mechanics,engines,car repair,maintenance,memperbaiki,reparasi,servis,mesin,ngoprek,bengkel,betulin
Machines|tech|Intelligence,Dexterity|Technology,Crafts|gadgets,engineering,robotics,machinery,teknologi,robot,permesinan,teknik
Electronics|tech|Intelligence,Dexterity|Technology|wiring,electricity,radios,elektronik,listrik,solder,menyolder,instalasi listrik,arduino
Computers|tech|Intelligence,Wits|Computer|it,typing,office software,komputer,internet,excel,mengetik
Hacking|tech|Intelligence,Wits|Computer,Technology|breaking into systems,cybersecurity,meretas,ngehack,hack
Programming|tech|Intelligence,Wits|Computer|coding,web development,websites,apps,software,ngoding,koding,pemrograman,bikin website,bikin aplikasi
Gaming|tech|Wits,Dexterity|Computer,Technology|video games,esports,main game,ngegame,mabar
Building|bruiser|Strength,Intelligence|Crafts|construction,carpentry,woodwork,masonry,membangun,pertukangan,kayu,nukang,bangunan
Metalwork|bruiser|Strength,Dexterity|Crafts|blacksmithing,welding,forging metal,mengelas,ngelas,pandai besi,menempa
Sewing|artist|Dexterity,Perception|Crafts|tailoring,knitting,embroidery,fashion,menjahit,merajut,membatik,batik,bordir
Handicrafts|artist|Dexterity,Perception|Crafts|crafts,pottery,sculpting,jewelry,origami,kerajinan,kerajinan tangan,memahat,ukir,mengukir,tembikar
Art|artist|Perception,Charisma|Art,Expression|creativity,seni,kreatif,kesenian
Drawing|artist|Perception,Dexterity|Art,Crafts,Expression|painting,sketching,illustration,tattoos,graffiti,menggambar,gambar,melukis,lukis,ilustrasi,tato,komik,desain,graphic design,design
Photography|investigator|Perception,Dexterity|Art,Crafts,Technology|filming,video editing,cameras,fotografi,memotret,foto,edit video,videografi,kamera
Singing|artist|Charisma,Stamina|Performance,Expression|karaoke,voice,nyanyi,menyanyi,bernyanyi,vokal,nyinden
Music|artist|Charisma,Dexterity|Performance,Expression|guitar,piano,drums,violin,playing music,instruments,musik,gitar,main musik,main gitar,gamelan,biola,angklung
Make-up|artist|Dexterity,Appearance|Crafts,Performance|makeup,hair,styling,beauty,tata rias,dandan,rias,potong rambut
Looking good|face|Appearance,Charisma|Etiquette,Performance|modeling,modelling,style,beauty,fashion sense,tampil menarik,ganteng,cantik,modis
The occult|mystic|Intelligence,Perception|Occult,Gremayre|occultism,magic,supernatural,spells,ilmu gaib,klenik,mistis,ilmu hitam,okultisme,sihir,kejawen,primbon
Sensing things|mystic|Perception,Wits|Awareness,Kenning,Primal-Urge|sixth sense,seeing ghosts,premonitions,indra keenam,indera keenam,melihat hantu,firasat,terawang,menerawang,peka
Ghosts|mystic|Perception,Charisma|Occult,Awareness|talking to spirits,seances,exorcism,hantu,arwah,mengusir setan,rukyah,ruqyah,bicara dengan roh,pocong
Fortune telling|mystic|Perception,Manipulation|Occult,Empathy|tarot,palm reading,astrology,divination,meramal,ramalan,zodiak,kartu tarot,baca garis tangan
Rituals|mystic|Charisma,Intelligence|Rituals,Occult|ceremonies,rites,upacara,sesajen,upacara adat,adat
Faith|mystic|Charisma,Wits|Occult,Academics|praying,prayer,religion,theology,scripture,berdoa,doa,agama,ibadah,mengaji,ngaji,iman,sholat
Meditation|mystic|Stamina,Wits|Meditation,Enigmas|yoga,calm,focus,inner peace,meditasi,bertapa,semedi,tirakat,fokus,sabar
Folklore|mystic|Intelligence,Perception|Occult,Academics|legends,myths,mythology,cerita rakyat,legenda,mitos,dongeng,mitologi
Dreams|mystic|Perception,Charisma|Occult,Empathy|dream reading,mimpi,tafsir mimpi
Riddles|scholar|Wits,Intelligence|Enigmas,Occult|mysteries,misteri
Finding things|investigator|Perception,Wits|Investigation,Alertness|lost items,scavenging,menemukan barang,mencari barang,memulung
Staying calm|soldier|Wits,Stamina|Alertness,Meditation|patience,keeping cool,nerve,tenang,kepala dingin
Improvising|sneak|Wits,Intelligence|Streetwise,Crafts|thinking on your feet,making do,akal akalan,banyak akal,serba bisa,improvisasi
Organizing crime|leader|Manipulation,Charisma|Streetwise,Leadership|running a gang,gang,geng,kejahatan
Crime scenes|investigator|Perception,Intelligence|Investigation,Medicine|forensics,forensik,tkp,autopsy,otopsi
Working hard|bruiser|Stamina,Strength|Crafts,Athletics|manual labor,manual labour,kerja keras,kerja kasar,kuli
Bodyguarding|soldier|Stamina,Perception|Alertness,Brawl|protecting people,security,melindungi,menjaga,mengawal,jaga malam
Rescue|survivor|Stamina,Strength|Athletics,Medicine|saving people,firefighting,menolong,menyelamatkan,evakuasi
Being cute|artist|Appearance,Charisma|Performance,Empathy|charming everyone,imut,lucu,menggemaskan
Memorizing|scholar|Intelligence,Wits|Academics|hafal,menghafal kitab,remembering`;

/** Where to look when a game has no such Ability. The site says so on the pick. */
const CLOSEST = {
  Finance: ['Bureaucracy', 'Law', 'Academics'], Performance: ['Expression'], Larceny: ['Stealth', 'Streetwise'], 'Animal Ken': ['Survival', 'Empathy'], Awareness: ['Kenning', 'Primal-Urge', 'Alertness'], Occult: ['Gremayre', 'Enigmas'], Meditation: ['Enigmas', 'Occult'], Survival: ['Athletics'],
  Politics: ['Law', 'Etiquette'], Law: ['Bureaucracy', 'Academics'], Art: ['Expression', 'Crafts'], Research: ['Investigation', 'Academics'], Enigmas: ['Investigation', 'Academics'], Rituals: ['Occult', 'Gremayre'], 'Martial Arts': ['Brawl'], Persuasion: ['Expression', 'Subterfuge'], Bureaucracy: ['Law', 'Politics', 'Academics'], Leadership: ['Expression'], Medicine: ['Science']
};
export const SKILLS = LIST.trim().split('\n').map(line => { const [label, role, attrs, abis, also] = line.split('|'); return { key: slug(label), label, role, attrs: split(attrs), abis: split(abis), words: [label, ...split(also)].map(plain) }; });
const BY_KEY = Object.fromEntries(SKILLS.map(s => [s.key, s]));

/** The buttons, a row for each kind of person. */
export const GROUPS = [
  ['People', 'Negotiating,Acting,Lying,Comforting,Leading,Threatening'], ['Body', 'Fighting,Athletics,Dancing,Driving,Surviving,Weapons'], ['Sneaky', 'Sneaking,Lockpicking,Pickpocketing,Street smarts,Disguise,Spotting trouble'],
  ['Mind', 'Studying,Investigating,Science,Law,Money,Languages'], ['Hands', 'Healing,Cooking,Repairing,Computers,Building,Drawing'], ['Strange', 'The occult,Sensing things,Meditation,Animals,Rituals,Riddles']
].map(([name, list]) => ({ name, items: split(list).map(l => BY_KEY[slug(l)]) }));

/** The twelve types of older characters, as skills. */
const OLD = { bruiser: 'fighting', soldier: 'weapons', sneak: 'sneaking', face: 'talking', leader: 'leading', investigator: 'investigating', healer: 'healing', scholar: 'studying', tech: 'machines', artist: 'art', mystic: 'the-occult', survivor: 'surviving' };
export const modern = (value) => String(value || '').split('+').map(k => OLD[k] || k).filter((k, i, l) => k && l.indexOf(k) === i).slice(0, MOST).join('+');

/** A word of the player's own, with the Ability they said is closest. */
export const ownSkill = (word, ability) => `${String(word).replace(/[+~]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 30)}~${bare(ability)}`;
const ROLE_OF = { brawl: 'bruiser', athletics: 'bruiser', intimidation: 'bruiser', martialarts: 'bruiser', firearms: 'soldier', melee: 'soldier', alertness: 'soldier', stealth: 'sneak', larceny: 'sneak', streetwise: 'sneak', drive: 'sneak', subterfuge: 'face', etiquette: 'face', persuasion: 'face', leadership: 'leader', politics: 'leader', finance: 'leader', investigation: 'investigator', law: 'face', medicine: 'healer', empathy: 'healer', academics: 'scholar', science: 'scholar', research: 'scholar', enigmas: 'scholar', bureaucracy: 'scholar', computer: 'tech', technology: 'tech', crafts: 'tech', expression: 'artist', performance: 'artist', art: 'artist', occult: 'mystic', awareness: 'mystic', kenning: 'mystic', gremayre: 'mystic', rituals: 'mystic', meditation: 'mystic', esoterica: 'mystic', cosmology: 'mystic', primalurge: 'survivor', survival: 'survivor', animalken: 'survivor' };
const ATTR_OF = { bruiser: 'Strength', soldier: 'Dexterity', sneak: 'Dexterity', face: 'Manipulation', leader: 'Charisma', investigator: 'Perception', healer: 'Intelligence', scholar: 'Intelligence', tech: 'Intelligence', artist: 'Charisma', mystic: 'Perception', survivor: 'Stamina' };

/** The picks in a value, in order: [{ key, label, role, attrs, abis, type? }]. What is unknown is dropped. */
export function picksOf(value) {
  const out = [];
  for (const k of (Array.isArray(value) ? value : String(value || '').split('+'))) {
    if (!k || out.some(x => x.key === k)) continue;
    if (BY_KEY[k]) { out.push(BY_KEY[k]); continue; }
    const type = QUICK_ROLES.find(r => r.key === k);
    if (type) { out.push({ key: k, label: type.good, role: k, attrs: [], abis: type.picks.slice(0, 4), type: true }); continue; }
    const [word, abi] = String(k).split('~');
    if (word && ROLE_OF[abi]) out.push({ key: k, label: word, role: ROLE_OF[abi], attrs: [ATTR_OF[ROLE_OF[abi]]], abis: [abi], own: true });
  }
  return out;
}
/** The Ability of this sheet a skill uses: { name, exact }, or null. `names`: the Abilities on the sheet. */
export function abilityFor(skill, names) {
  const on = (a) => names.find(n => bare(n) === bare(a));
  if (on(skill.abis[0])) return { name: on(skill.abis[0]), exact: true };
  for (const a of [...skill.abis.slice(1), ...skill.abis.flatMap(x => CLOSEST[x] || [])]) if (on(a)) return { name: on(a), exact: false };
  return null;
}
/** Skills whose name or other words fit what was typed, best first. */
export function findSkills(typed, most = 6) {
  const q = plain(typed);
  if (!q) return [];
  const score = (s) => Math.max(...s.words.map((w, i) => (w === q ? 100 : w.startsWith(q) ? 60 : ` ${w}`.includes(` ${q}`) ? 45 : q.length > 3 && w.includes(q) ? 20 : q.length > 4 && w.length > 3 && ` ${q} `.includes(` ${w} `) ? 30 : 0) - Math.min(9, i) * 0.5));
  return SKILLS.map(s => [s, score(s)]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, most).map(x => x[0]);
}
export const skillBy = (label) => BY_KEY[slug(label)] || null;
export const __test = { slug, ROLE_OF };
