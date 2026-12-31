import fs from 'fs';
// Puts the Avrae module together from the parts here and the site's own tables.
// Usage: node tools/avrae/build.mjs   Then paste wod20-module.txt over the text of the GVAR on avrae.io.
const HERE=new URL('./',import.meta.url), B=new URL('../../',import.meta.url).href;
const {G,N,known,sk,lo,rolls}=await import(B+'tools/tables.mjs');const {WEREWOLF_FORMS:F,WOUND_LEVELS}=await import(B+'assets/js/rules.js');const {MOONS}=await import(B+'assets/js/combat.js');
const J=(o)=>JSON.stringify(o);
const at=new Map();for(const [g,l] of Object.entries(rolls))for(const x of l)at.set(x,(at.get(x)||'')+g);
const merged=[...at].map(([x,g])=>g+'|'+x);
const mz=v=>v==='zero'?-9:v;
const forms=Object.fromEntries(Object.entries(F).map(([k,f])=>[k,Object.fromEntries(['str','dex','sta','man','app'].map(a=>[a,mz(f[a])]))]));
const head=`# WoD20 dice for Avrae: rolls for Vampire, Werewolf, Mage, Changeling, Wraith and Humans, 20th Anniversary.
# Made for https://wod20-charsheet-tool.vercel.app by apples1344. Free and unofficial fan work.
# main(...) is what the !wod command calls. The rest helps it.

VERSION = "1.3"
SITE = "https://wod20-charsheet-tool.vercel.app"
GAMES = {"h": "Human", "v": "Vampire", "w": "Werewolf", "m": "Mage", "c": "Changeling", "r": "Wraith"}
ATTR = {"str": "Strength", "dex": "Dexterity", "sta": "Stamina", "cha": "Charisma", "man": "Manipulation", "app": "Appearance", "per": "Perception", "int": "Intelligence", "wit": "Wits"}
SHORT = {"wp": "willpower", "will": "willpower", "wits": "wit"}
GRADE = ["", "marginal", "moderate", "complete", "exceptional", "phenomenal"]
PEN = ${J([0,...WOUND_LEVELS.map(w=>w.penalty)])}
LEVEL = ["Bruised", "Hurt", "Injured", "Wounded", "Mauled", "Crippled", "Incapacitated"]
POOLS = {"wp": "wp", "willpower": "wp", "blood": "blood", "rage": "rage", "gnosis": "gnosis", "quintessence": "quint", "quint": "quint", "paradox": "paradox", "glamour": "glamour", "banality": "banality", "nightmare": "nightmare", "corpus": "corpus", "pathos": "pathos"}
LABEL = {"wp": "Willpower", "blood": "Blood", "rage": "Rage", "gnosis": "Gnosis", "quint": "Quintessence", "paradox": "Paradox", "glamour": "Glamour", "banality": "Banality", "nightmare": "Nightmare", "corpus": "Corpus", "pathos": "Pathos"}
ALONE = ["willpower", "humanity", "conscience", "selfcontrol", "courage", "truefaith", "rage", "gnosis", "arete", "glamour", "banality", "corpus"]
ORDER = ["homid", "glabro", "crinos", "hispo", "lupus"]
FORM = ${J(forms)}
SHIFT = ${J(Object.fromEntries(Object.entries(F).map(([k,f])=>[k,f.shift])))}
MOON = ${J(Object.fromEntries(Object.entries(MOONS).map(([k,m])=>[k,m.difficulty])))}
KNOWN = ${J(known)}
SKILLS = ${J(sk)}
LORE = ${J(lo)}
OWN = {"v": "frenzy, fear, wake, hunt, degeneration, soak", "w": "rage, shift, sideways, meditate, soak", "m": "cast, backlash, soak", "c": "cantrip, unleash, trigger, soak", "h": "soak, and with the right powers: frenzy, cantrip, path, psychic, faith"}
# games|name|what it rolls|difficulty|damage|advice|1 for a strike
ROLLS = """${merged.join('\n')}"""
`;
const out=head+fs.readFileSync(new URL('help.drac',HERE),'utf8')+'\n'+['core','game','main'].map(f=>fs.readFileSync(new URL(f+'.drac',HERE),'utf8')).join('\n');
fs.writeFileSync(new URL('wod20-module.txt',HERE),out);console.log(out.length);
