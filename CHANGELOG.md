# Changelog

## 1.48.0

- **Botch 1.5.0: the Storyteller's people.** In the list of a fight, tap one of your own for attack, dodge, damage and soak with the dice counted, and for health. Wounds take dice off by themselves, and a hit puts its extra successes into the damage.
- A group has a health track for each of them. When all are down, they leave the order.
- These rolls are yours alone until you tick "Players see these rolls". Health and numbers never leave the Storyteller's browser.
- "Same people again" remembers the numbers you changed.

## 1.47.1

- **Botch 1.4.1: the turn order out of the way.** It is half as wide and sits at the top in the middle; on a phone just above Owlbear's bottom bar, clear of its tools and of Botch's window. Before, it landed on top of Botch, because Owlbear does not say how wide the screen is.
- It can be made small, and turns gold when it is your turn.
- Press the text for the whole order.

## 1.47.0

- **Botch 1.4.0: fights.** The Storyteller presses "Fight", ticks who is there, adds the others and calls for initiative. Everybody rolls on a strip over the map, and the strip then shows whose turn it is, to everyone.
- Each player's die is thrown the moment they press, also when several do at once.
- Declaring (slowest first) and rolling every turn are on; both can be changed for each fight.
- The Storyteller can hide somebody as "?" or altogether, move, change or remove anybody, and undo. Going back never takes a roll away.
- A soft sound and a mark on Botch's button say that it is your turn.
- Nothing is lost when somebody reloads, and another Storyteller can take over.

## 1.46.1

- **Botch 1.3.1: security.** Botch now takes orders only from owlbear.rodeo itself. Before, another website could open it, pose as Owlbear Rodeo and put false rolls in that browser's log.
- Messages between a player's own Botch pages are refused when it isn't certain who sent them. An old roll that is sent again is ignored.
- A locked roll for the Storyteller no longer shows by its length how many dice it has.

## 1.46.0

- **Botch 1.3.0: nothing to hunt for.** "Ready rolls" is now "What do you want to do?": type sneak, lie or punch, in English or everyday Indonesian. Initiative has its own button on the first screen.
- The list of rolls is folded into groups, with your own attacks and rolls open.

## 1.45.0

- **Your sheet beside the map (Botch 1.2.0).** In an Owlbear Rodeo room, open Botch and press "Open my sheet". Your sheet opens in a small window and stays connected: health, points, werewolf form and rolls count in both places at once. Dots and XP are only changed on the sheet.
- A roll made on the sheet flies over everybody's map, and goes to everyone, to the Storyteller, or to nobody, as you choose at the top of the sheet or in Botch.
- After a roll, Botch offers what it costs: take 1 Willpower off, add Paradox, add Nightmare. Nothing is marked unless you press it, and Undo on the sheet takes it back.
- You can minimize the sheet or close Botch. After a reload of either, they find each other again. If the sheet is closed, Botch goes on with what it knew last.
- **Pictures to choose from** in Botch's settings: your dice, and a theme with the looks of this website's six games. Any of them goes with any character.
- The connection stays inside your browser. Nothing on the sheet is sent anywhere, except the rolls you show.
- Botch's settings say what is kept and where it goes, and have a button that deletes everything Botch keeps in this browser. Logs of rooms unused for 30 days delete themselves.
- The connection test of 1.44.0 has done its job and is gone.

## 1.44.0

- **Botch 1.1.0: a connection test** in its settings, for a coming feature: your sheet in a small window beside the map in Owlbear Rodeo, always up to date. It says "Connected" or "Blocked" and sends nothing by itself.
- **Botch is lighter for everybody in the room.** The part that runs all the time loads 32 KB instead of 236 KB.

## 1.43.0

- **Botch, a dice roller for Owlbear Rodeo.** Pool, difficulty, Specialty, Willpower, wounds, long tasks and contests, with dice that roll over everybody's map. Each roll is for everyone, for the Storyteller alone, or for yourself. It works without a character, with one written by hand, or with one from this site: then attacks, ready rolls and each game's own rolls (frenzy, soak, casting, cantrips, shapeshifting) already have your dots in them. The Storyteller adds it once; players install nothing.
- **"Use in Owlbear Rodeo" in the menu** has the link for the room and copies your character. If you change the character later, the page reminds you to copy it again.
- Only the new `owlbear` folder can be shown inside another site, and only inside Owlbear Rodeo. Everything else stays closed as before.

## 1.42.0

- **Your character in Discord.** The menu has "Use in Discord (Avrae)": copy one line, paste it, and roll by name: `!wod sneak 7`, `!wod dex+melee 6`, `!wod attack sword`. Avrae also keeps health and points. Only names, dots, specialties, points, health, attacks and saved rolls are copied; no history, notes or picture.
- **The server command is new and much shorter.** Servers that have the old one need to paste the new one once. `!wod 5 6 spec wp` works as before.
- **Celerity adds its dice to Dexterity rolls and to initiative, and Potence to Strength rolls** (V20 p.142, 192, 271), for vampires and ghouls. The dice roller says so, and "Leave it out" removes them, for example when Celerity went into extra actions. Damage already counted Potence.
- Werewolves see the book's usual difficulty for tracking: 7 (W20 p.285).
- The code behind the Avrae command is in `tools/avrae`, with a check that runs without Avrae.

## 1.41.2

- Printing has two styles: black and white, or the full style of the game. The light one is gone.

## 1.41.1

- Fixed: in a game-style PDF, headings such as Arete, Willpower and Health were not in the colour of the others.

## 1.41.0

- **Print or save a PDF in the style of your game.** The print window asks for the colours: black and white as before, the game's style on a light page, or the dark one like the site. Every page gets the background and its own frame. The site remembers your choice.

## 1.40.0

- **You choose which group gets the most dots.** Attributes and Abilities start with one question, with every trait in view: give each group the most, the middle or the least. A taken number swaps. Until you choose, a dot is not placed and the page says why; "Place dots without choosing" is the way round.
- The page no longer says "9 more" for an order nobody chose. It counts what you decided: "Skills 3 of 13". "Do the rest for me" obeys your order, and shows the one it took if you had none.
- **Your own rolls live under Mine only**, not in the dice roller as well. Remove one with "+ Add a roll".
- **Build a roll** takes one Attribute and one Ability at most: a kind that one list has taken is gone from the other. Tapping a second Attribute or Ability on the sheet replaces the first.
- **Avrae's !wod says what was rolled:** who and what, Specialty, Willpower, every die, and how it counted. Set it up once more to get it.
- **The icon in the browser tab** follows the game in view.
- Dice sound is on until you turn it off.

## 1.39.2

- When you change a dice option, the sample throw is marked "Preview, not a roll".

## 1.39.1

- **New Vampire dice:** dark glass with blood swirling inside. No two are the same.
- **A quieter dice picker.** The designs stay folded behind one small button. Press it, choose, and it folds away again.

## 1.39.0

- **3D dice thrown across the screen.** They fly in over the sheet, bounce off each other and the edges, and settle; the total appears on the seal. A success gets a green ring, a 10 a double gold ring with rays, and a 1 a broken red ring and cracks. Press anywhere to skip.
- The site still picks the numbers first, exactly as before. The dice only show them.
- **Seven dice designs:** wax, bone, ink and brass, stained glass, fog and silver, city lights, and a neutral black. Dice match the game on the sheet until you pick another: a vampire can roll changeling dice.
- **Your choice:** thrown across the screen, in the box as before, or off. Phones start with the box. Also "Fast" and "Sound". It is all under "Dice and options" in the roller, and in Settings. With "Neutral", the box looks as it always did.
- **Human has a theme of its own:** the city at night. Its dots are windows with the light on.
- "WoD20 Sheet" in the top bar is a link to the start of the site.

## 1.38.0

- **Each game has its own theme.** Velvet and wax for Vampire, bark and bone for Werewolf, ink and brass for Mage, stained glass for Changeling, fog and old photographs for Wraith, a case file for Human. It changes the background, frames, headings, dots and main buttons, in the dark and the light theme.
- **One press brings the old look back:** the seal's menu, or Settings > Game theme. The site remembers it. Prints stay plain either way.
- **A new mark: the seal.** XX is twenty. It is made of the material of the game in view, and it is a button: your characters, a new character, dice, and the theme switch.
- **Its ring shows how far a new character is**, and "Next" in its menu goes to the first open step, also when the steps were closed. While playing, the ring is your health, or Corpus for a wraith. The menu says the same in words.
- A roll shows its successes on the seal.
- **The site is now called WoD20 Sheet**, with a new icon and link preview.
- Fixed: the marker behind the open tab (Traits, Combat...) disappeared after you left Play, which left white text on cream in the light theme.

## 1.37.0

- **"What are they good at?" takes any skill.** Tap one of 36 buttons, tap an idea that fits your concept, or type it in English or Indonesian: 127 skills by more than 1,000 words, such as Negotiating, Acting, Haggling, silat, ngaji or ngoding. Each shows the Ability it uses in your game, or the closest one.
- A skill the site does not know keeps your own word: you say which Ability is closest.
- **Up to five, and they stay strong.** "Do the rest for me" gives your concept's own Ability 3 dots and your picks 3, 3, 2, 2 and 1 before anything else gets a dot. Freebies take the first one to 4. Tap a chosen skill to make it the first.
- **Fairer readings of a concept.** Sellers, waiters, drivers, reporters and street children no longer count as liars or thieves; lawyers go by Law and Expression. "Pedagang cangcimen" is read by its more exact word.
- What you picked before carries over. Quick Start has the same question.

## 1.36.0

- **The concept leads.** "Do the rest for me" and "Suits you" now go by what you wrote first. Before, a chosen type overruled it, and a concept the site did not know was ignored without a word.
- **About 330 English and 320 Indonesian jobs and ways of life** are understood, in longer phrases too: "Mahasiswa Semester Akhir", "Mantan Polisi", "Guru Olahraga", "Medical Student". The page says how it read yours, or that it does not know it.
- **"What are they good at?" replaces the twelve types.** Pick up to three, or none. The first counts most, after your concept. Characters you already have keep their type as their first pick. Quick Start asks the same, and takes a concept.
- Fixed: a "factory worker" was read as an actor, and a "firefighter" as a brawler.
- Fixed: the suggested concept stayed lit after you wrote your own. "Suggest" no longer replaces what you wrote: it shows the ideas, and you tap one.
- Resources follow the work: 1 for a student, up to 3 for a lawyer.

## 1.35.1

- Fixed: "One step at a time" opened a small window on the full sheet instead of the steps, for anybody who had once pressed "Whole sheet" or opened certain search results. That choice now belongs to the one character it was made for. A new character always starts in the steps, and so does Quick Start.
- On the full sheet the way back is a real button: "Back to the steps".

## 1.35.0

- **Choosing a clan puts its three Disciplines on the sheet**, one dot each. Move them if you like: V20 lets you stack them. Another clan swaps them, unless you changed something. Caitiff still choose their own.
- The same for the other dots the books settle: Silver Fangs (Pure Breed 3), Silver Fang Kinfolk (Pure Breed 1), a consor's Mentor, a kinain's heritage Realm, and Forces for the Order of Hermes. The step says "Placed for you" and why.
- **"Do the rest for me" keeps what you already placed** and builds around it. Set the traits you care about, press the button, and those numbers stay unless there is nowhere else for a starting dot. Freebies may still add to them.
- It also makes better characters. Attributes, Abilities, powers and Backgrounds follow the concept, the type and the group. Nobody becomes an expert in something unrelated to them.
  - Vampires get one dot in each clan Discipline, and the Ability each one is rolled with.
  - Mages get Arete 2 before their Spheres, so some Spheres reach 2, and always an Avatar.
  - Arts, Realms, Gifts, Paths, psychic powers, fomor powers and Bestowments fit the person.
  - Freebies add one dot at most to any power, and never past 3. No Background goes above 3 unless one last point fits nowhere else, and Resources fit the job.
- "Suits you" no longer says that one strong power beats two weak ones. It shows both ways on, and what each gives you.
- Ready-made: June Parker's Contacts and Resources were too high for a palm reader.

## 1.34.0

- **65 ready-made characters**, 53 of them new: 14 humans (one for every type), 11 vampires, and 10 for each other game. Each has a story, gear, attacks that know their roll, starred rolls, and a roll of its own; most powers have a card with the page. Developed ones have a filled XP log. Some of them know each other.
- The list shows who each one is: "Tremere, Back-Alley Surgeon, Developed".
- **Specialties:** five ideas for every trait, not two.
- A mage's rotes show up by name under Powers, and can be starred.
- Fixed: "Do the rest for me" could change the animal a pooka had chosen.
- Fixed: the blood path lists on the vampire sheet were bright white.

## 1.33.1

- The top row of the sheet shows every line again, filled in or not. "Add:" is only for the larger empty sections.
- Concept ideas are now titles of one to three words, like the lists in V20, M20 and W20: Retired Cop, Cat Burglar, Late-Shift Nurse. Eight for each type, and each one still steers "Suits you". Deaths for wraiths follow the same style.
- Fixed: three more characters that "Finish it for me" could not finish: a second blood path as high as the first, a sorcerer changed into a psychic (or the other way round), and a mage with every Sphere dot placed outside the group's Affinity.
- My characters: More opens a tidy row under the character, and Open and More stay in place.

## 1.33.0

Less on the screen, nothing taken away. Every tool shows up where it is used.

- **Start page:** Make a character, Try a ready-made one, or Just roll dice. Returning players see their own characters first.
- **Creation:** only creation tools while you create. On phones one line says which step you are in, and one Back / Next bar stays at the bottom. "Suits you" marks sit on the traits themselves. Clans, Traditions and types are slim lists. Blood is part of Disciplines and Renown part of Gifts. A sorcerer's questions open one at a time.
- **After creation** the full sheet opens in Edit. Play starts when you press Play. Ready-made characters open in Edit too.
- **Edit:** real tabs (Traits, Combat, Gear, Bio, All). Empty lines and sections wait behind "Add:". One "+ Add" opens the list. The human type is one line with Change. On phones each attack is a small card, so nothing has to be swiped.
- **Play:** casting, cantrips, Numina tools, Forms, frenzy, waking and Rage rolls are here now. Long lists show the six best first, then "Show all". Mine has "+ Add a roll".
- **Session** in Play: refill pools, clear damage, add XP, leave a note. Nothing changes by itself.
- **Top bar:** one bar. The button with the character's name opens My characters.
- Removed: "New on this site".
- Fixed: "Do this step for me" could do nothing, for ever, when a line had no real name or a rule was broken (a consor without a Mentor, a Sphere above Arete, a fomor's Hazardous Heave, a werewolf whose auspice is no real word). It now puts that right first.
- Fixed: the Freebies step could loop on "Finish those for me" when only the Blood roll was left. It now offers the roll.
- Fixed: messages no longer pile up. Long Background names are no longer cut off.

## 1.32.0

Humans touched by another game. Eight new types on the Human sheet, each with the creation numbers, costs and limits of its own book, in the steps, in Quick Start, in Play and on paper.

- **Ghoul** (V20 p.496 to 502, Ghouls & Revenants): whose blood, Potence for free, one more Discipline dot, the limit your domitor sets, Blood that grows with age, healing with Blood, and the weaker frenzy.
- **Revenant** (Ghouls & Revenants): twelve families with their Disciplines and weakness.
- **Kinfolk** (W20 p.379 to 383): thirteen tribes and what each can't take. Gifts come in play, for XP.
- **Fomor** (W20 p.428 to 437): 62 powers by name and page. No Freebies, as the book has it.
- **Kinain** (C20 p.459 to 461): heritage, one of two Birthrights, an Art, two Realms and the cantrip helper.
- **Enchanted** (C20 p.461 to 463): Bestowments and Glamour that never comes back.
- **Consor** and **Acolyte** (Gods & Monsters p.187, M20 p.623).
- C20 gives no Attribute, Ability, Willpower or Freebie numbers for kinain and the enchanted. The site uses W20's for Kinfolk and says so.
- Changing the type takes its pools and free dots away and leaves everything you wrote.

"Suits you" was wrong, and is rebuilt. Outside Vampire and Werewolf it only knew the character type, so a Virtual Adept and an Akashayana with the same type got the same Attributes and Abilities.

- It now starts from the group, kith, society, clan, tribe, family or heritage, then your job and what you already chose: "goes with your Occult 3". The type keeps one place at most when there is something better.
- Jobs have their own Attributes. A painter is no longer told to raise Appearance because "it fits a painter".
- Sorcerers say who taught them in the Kind step, before the dots, because it decides what they cast with.


## 1.31.0

- Fixed: in the steps, the dots of Attributes, Abilities, Virtues, Renown and Spheres could be missing after switching to a character of another game. The page kept a mark from the other game's sheet that said "nothing to show here".
- Fixed: the Abilities step no longer warns about Willpower, Arete or the Avatar, which later steps decide.
- The backup reminder no longer covers the Next button while a character is being made. A new werewolf's Rank is filled in. A ghost's review says who they were. Virtues no longer ask for a specialty. On phones a Path's Ability no longer overlaps its buttons.
- Own names. The character's word comes first and the book's name stays beside it. Rules, costs, saves and links keep the book's name.
  - Sorcerers: "Call it something else" under each Path (M20 Sorcerer p.11). Pyrotechnics, Advanced Chemistry and Engineering are understood wherever they are typed.
  - Mages of the Technocracy: Enlightenment, Genius, Cloaking, Construct, Hypercram, Companion, Laboratory and Subdimensions, all at once (M20 p.45, 252, 302). Leaving the group takes its words away; names of your own stay.
  - Data, Dimensional Science and Primal Utility go to the groups the book gives them to (M20 p.524 to 527). With Data, the casting helper has the optional Digital Web rule (p.467).
  - Searching a list finds a thing by either name.
- Vampire: Assamite Sorcery, which works exactly like Thaumaturgy (V20 p.440), with the paths taught in it. Assamite Sorcerer is a clan choice (p.434).

## 1.30.0

"Suits you": up to three ideas in every step that has a choice, each with the reason it is there.

- Attributes and Abilities: what your type, job, clan, tribe and powers lean on. Half way through the Abilities it also names one you will miss at the table.
- Disciplines and Gifts: what your best Attribute and Ability are good for (V20 p.128 to 247, W20 p.152 to 200). Only what your clan, breed, auspice and tribe allow.
- Paths, psychic powers, Spheres, Arts and Arcanoi: by your society, group, kith and type. Your traits don't change those dice, so the site doesn't claim that they do.
- Backgrounds: by job, clan, tribe and type. Never one your tribe or group can't have.
- Sorcerers: societies that cast with your best Attribute, and three practices instead of seven. A practice with a long list in the book no longer wins because of it, and each says which of your Abilities it uses.
- Lists open with the same ideas on top. Clan, tribe, group and kith cards show what sits well with your type.
- Freebies: one more card that covers a weak spot. Merits and Flaws: a few easy ones with page and cost, one tap each. The books have many more.
- Nothing is chosen, hidden or limited. No good reason, no idea. "Hide" puts them away in every step.
- Fixed: sorcerers and psychics of the Technocracy can take Requisitions, Secret Weapons, Enhancement and Dream (Hypercram) (M20 Sorcerer p.100, 104). "The Technocracy" is a choice under "Who taught you?".

## 1.29.0

The rules, numbers, names and page references were checked against the books again. Wraith was not: its book was not opened.

- Rules a character breaks are said in one place: what, why and the page. "My Storyteller allows it" or "Agreed with Storyteller" keeps the answer with the character. In the steps a hard limit still stops a dot, with that button beside it; the whole sheet only tells you.
- Sorcerers:
  - A practice, "How do you work it?". It puts the Abilities the book lists with it first (M20 p.573 to 586, Book of Secrets p.199 to 204). One Path can be worked another way.
  - Alchemy, Enchantment, and Summoning, Binding, and Warding have only rituals, so nobody is offered a "stronger spell" there. Weather Control has none, so nobody is asked for them.
  - Enchantment says it needs an object, and somebody to make it. It never stops you.
  - Hellfire's Special Effects can be bought, for their dots + 1.
  - A spell counter in Numina tools: set a level for each Aspect and see the difficulty, successes and turns. Names and numbers only.
  - Abilities from the Mage book can be added with a tap. Animal Kinship is Animal Ken, and "Alchemy (Esoterica (Alchemy))" is understood.
  - The Children of Osiris favor Alchemy, which now holds Herbalism (p.18). Chantry, Node, Retainers and Sanctum were missing from the Backgrounds (p.104).
- Hunters: the Numina of Hunters Hunted II are offered first, with that book in the name where M20 Sorcerer uses the same one.
- Vampire: paths of Thaumaturgy and Necromancy have their own lines and each book rule (V20 p.160, 212). They no longer count as Disciplines from outside the clan.
- Mage: Willpower below Arete holds the dice and the Spheres down (p.329). Past difficulty 10 the helper says how many more successes you need (p.536). Batini can't learn Entropy (p.203).
- Changeling: Realms you lack can be tapped in the cantrip helper. A missing main Realm says "ask your Storyteller", because the book doesn't settle it.
- Everyday rolls: Werewolf lies have their difficulty, Mage questioning too, and Changeling dodging covers bursts and shotguns.
- Corrected: the page of the Gift Create Element, and the Essence called Static in one place and Pattern in another.
- Specialties: one or two words that anyone at the table can say yes or no to, and never the trait's own name. Two examples to tap for every Attribute and Ability. 167 in the samples were vague and have been replaced.
- Clan weaknesses are one short line and the page. The Dot Scale names nobody who is alive.
- Dead ends found by stress tests, where "Finish it for me" could not finish: the same Gift twice, too little Renown, a kith's free dot taken off, a Virtue at 0, one Path on two lines, and a True Faith character with no Freebies left. A second dot of True Faith was free by mistake while creating; it now waits for the Storyteller (Hunters Hunted II p.83).
- The site says what a thing is and where to read it, not how it works in play. That rule is now in the README.

## 1.28.0

- Play stays shut until a character is complete. What is missing is listed, with "Finish it for me" beside it. The whole sheet still has "Play anyway".
- Finish it for me: gives every step what it still needs, keeps every real choice, and takes out what is not an answer. Undo takes it back. The one die for a vampire's Blood stays the player's to roll.
- Next on an unfinished step asks: do this step for me, back to it, or skip for now.
- Answers are checked: "4", "idk?" and "asdf" no longer count as a name, a concept, a ritual, an Affinity, a tool or a power.
- Picked from lists, with a plain line each, instead of typed into empty boxes:
  - Sorcerer: society, casting Attribute, Paths, Affinity Path, and a ritual for every dot (M20 Sorcerer p.14, 18 to 48, 80 to 95). The first two and the Affinity follow the society.
  - Werewolf: level 1 Gifts of every breed, auspice and tribe (W20 p.152 to 200).
  - Mage: paradigm, practice and tools, with the usual ones of your group first (M20 p.566 to 586).
  - Changeling: Birthrights and Frailty from the kith, antithesis, Legacies. Vampire: clan weakness from the clan.
  - Wraith: Arcanoi, Backgrounds, Passions with their feeling, Fetters. Names only: that book was not opened.
  - Nature, Demeanor, Essence and Court. Name and concept have a Suggest button.
- Advice has a "Fix these for me" button. It moves starting dots and spends nothing. New advice: four or more powers with one dot each.
- Freebies come after everything else, and start with up to four purchases worth a look.
- A bought Path dot brings its ritual. Merits and Flaws wait behind a link and need a name and a cost.
- Review asks for specialties and the three questions right there.
- Play: with nothing under Mine yet, it shows what the character is best at.
- Samples: the witch and Van Helsing have a ritual for every Path dot.

## 1.27.0

- Making a character asks one question at a time, in each book's order, and starts with the person: "Who were you before you died?" Name and concept come first, and a type you pick there guides every suggestion after it.
- Every choice says what it is: 200 short lines, in this project's own words, for kinds of human, clans, breeds, auspices, tribes, mage groups, seemings, kiths, Disciplines, Backgrounds, Arts, Paths and psychic powers. Cards also show what a choice puts on the sheet.
- Paths: each one is based on an Ability you choose, and stops at that Ability. It is written in the name, "Fortune (Occult)", so files, links and paper keep it, and the roll helper uses it. The old limit, your highest Ability, was wrong. A sorcerer is told about this before placing Abilities.
- Advice, never rules: at the Freebies and at the end, up to three things a Storyteller would point out, such as low Willpower or no way to fight or hide.
- The last step is "Meet your character": who they are, best and weak sides, powers, what is still open, and three questions that make them a person.
- Fill the rest makes believable people: two traits at 4 at most, and no 5.
- Storyteller options: 4 Disciplines without Backgrounds (V20 p.85), and 7, 5 and 3 for expert hunters (Hunters Hunted II p.37).
- A ritual beyond one per Path dot costs 3 Freebies in the count.
- Nature, Demeanor, Essence, Court and Legacies suggest names while you type.
- The dice button stays away until the character is made, and a reload returns to the question you were on.

## 1.26.0

- Making a character follows each book's own order, checked again page by page: V20, W20, M20, C20, Hunters Hunted II and M20 Sorcerer. Wraith keeps its totals; that book was not opened.
  - Human: Backgrounds, Virtues. Psychic: Backgrounds, Willpower, Powers. Sorcerer: Backgrounds, Paths.
  - Vampire: Disciplines, Backgrounds, Virtues, Blood. Werewolf: Backgrounds, Gifts, Renown.
  - Mage: Backgrounds, Focus, Arete and Spheres. Changeling: Backgrounds, Arts and Realms, Birthright.
- Each step says the rules that matter there, with the page.
- Limits that were missing: a psychic power stops at half Willpower, a Path at your highest Ability, a Sphere at Arete, starting Disciplines at your clan's three. Tribes can't take the Backgrounds the book forbids them, Silver Fangs need Pure Breed 3, and a mage needs a dot in an Affinity Sphere.
- Set for you: the free dot in each Virtue, Renown from the auspice, Appearance 0 for Nosferatu and Samedi, and the extra dots of piskies, satyrs and sidhe, which no longer use up starting dots.
- Asked for: rituals, casting Attribute and Affinity Path, seven instruments, clan weakness, Birthright and antithesis, True Faith, and a specialty at 4 dots.
- Sorcerers and psychics choose from their own book's Backgrounds.
- Freebies can buy a new Gift.
- The six mage samples have the seven instruments the book asks for.

## 1.25.0

- Making a character, step by step: each step now takes only the starting dots you have. An Ability stops at 3, a full group stops there, and a note beside the dots says why and where to go on. The Freebies step goes higher. "Show whole sheet" has no limits, and no dot on an existing character changes.
- Fixed: the 4th and 5th dot of an Ability cost Freebie Points and used up a starting dot as well. The count is now right in all six games. Three starter samples were one Ability dot short because of it.
- Fill the rest for me, in Attributes, Abilities, Powers and Freebies: it places what is left around the dots you chose. Pick a type or let it follow your dots. Try another gives a different spread, and Undo takes it back. Gifts, Numina, Arcanoi, Passions, Fetters, Merits and Flaws stay yours to choose.
- Tap a trait's name while making a character and it says what the trait is for. The dice roller stays closed until you are done.
- Extra XP: add what your Storyteller gave you in the Freebies step. An XP step follows, and every purchase goes in the XP log.
- New powers and Backgrounds can be bought from the Freebie Points window.
- Fixed: Merits and Flaws, a mage's Focus and the type of human were missing from the steps.
- Empty rows you opened with + Add can be removed with ×, and Undo takes back an Add.
- The ? is back in the Attributes, Abilities and Freebies steps.
- A Sphere above Arete is pointed out while making a mage.

## 1.24.2

- Only the Play button opens Play. Choosing another character or game line stays in the view you are in, and a reload opens the view you left. The setting for this is gone, as it is no longer needed.
- Play opens on Mine the first time, then on the tab you used last.
- Heal is always beside I got hit, and greyed out while you are healthy.
- Soak and damage are set up for you, and you press Roll. The panel closes once the damage is marked.
- Undo also covers damage and healing.
- The top bar stays on one line, and the page no longer moves when it saves or when a window opens or closes.
- A double-click on a card can no longer pick a difficulty by accident.
- Filled dots and chosen tabs show in Windows high contrast mode.
- Cards, tabs, stars, + and −, health boxes and numbers respond when pressed.

## 1.24.1

- Fixed: + New made a blank sheet and stopped there. Every New button now asks how you want to begin: Quick Start, a ready-made character, one step at a time, or copying in your own.

## 1.24.0

- Play: find a roll by typing what you want to do, such as sneak, lie or climb. English and some Indonesian words work.
- Play: a star on any card keeps it under Mine. Stars are saved with the character, in backups and in JSON files.

## 1.23.0

- Making a character shows one step at a time: Who, Attributes, Abilities, Powers, Blood, Freebies, Review. It is the real sheet, so nothing is copied or lost, and Show whole sheet is always there.
- Choose from a list: Disciplines with your clan's three first, Backgrounds, Arts, Paths and Phenomena. Names and book pages only; you can still type your own.
- Werewolf: the pages to find your first three Gifts, for your breed, auspice and tribe.
- First page: I already have a character, for copying a paper sheet in without steps or reminders.
- A click on an empty spot closes the Dice Roller or the Guide. The roll stays set up.
- After an update, three short lines say what is new, once.

## 1.22.0

Making a character:

- Quick Start and From scratch ask who you are first: Clan and Generation; Breed, Auspice and Tribe; Tradition; Seeming and Kith. Pick from a list or type your own.
- Rage, Gnosis, Glamour, Willpower, Humanity, Quintessence and Pathos follow your choices while you make the character. Dots you bought on top stay.
- Vampire: you roll one die for your starting Blood, here or with your own die. The site never rolls it for you.
- Freebie Points: a list of everything you can still buy, with its price, and Undo.
- Quick Start asks which type of human you play.
- One warning before Play if something important is still 0. You can play anyway.

Playing:

- I got hit, beside Health: how much, what kind, then soak or mark it. Heal is next to it when you are hurt, and offers to spend the Blood it costs a vampire.
- A Powers tab for Disciplines, Gifts, Spheres, Arts, Arcanoi and Numina.
- On a phone, Play starts with the rolls and pools only. Show sheet opens the rest, and the site remembers it.
- After a roll, the next thing to do stands out instead of the same roll again.

Understanding the site:

- The first page says what the site is. The buttons say Play at the table and Edit sheet.
- One tip the first time you play, and one note that characters are saved in this browser only, with a button to download a copy.

Fixed: Arthur Pendelton was one Attribute dot short.

## 1.21.1

- Fixed: a vampire's Bite could not be used. It was following the werewolf rule about forms.

## 1.21.0

- Dice roller: Situation. Tap cover, aiming, extra opponents, darkness and so on, and the difficulty or dice change for that roll. Each game uses its own book's numbers.
- Dice roller: count successes over several rolls as a long task, and set up another try 1 harder after a failed Talk or Do roll (never after an attack).
- Vampire: Resist fear, Wake by day, and advice on frenzy difficulties. Virtue rolls are also capped by Humanity.
- Werewolf: Meditate for Gnosis. Rank makes frenzy harder, as in W20 p.144.
- Mage: what changes a casting is a set of buttons, Quintessence can be spent on it, and the result says what your successes can buy.
- Changeling: Banality trigger and Understand a Dreamer.
- Play: how fast you move and what you can lift, for your form and wounds.
- Damage and healing: falling and fire.
- Ready rolls: where a book has no rule for something, one is lent from another book and says so.

## 1.20.0

- Attacks: you choose what each one rolls. Any Attribute and Ability, Arete, picking each time, or no attack roll. The choice is saved with the character and in share links.
- The sheet still suggests a roll from the name and says that it is a suggestion. When it does not recognise a name it asks, instead of using Melee.
- The suggestions are better: many more weapons, Indonesian names, thrown knives, pistol whips, and small spelling slips.
- Play: many more ready rolls, taken from the dramatic feats in each core book, such as Jump, Chase or flee, Swim, Repair, Perform, Stare down, Hack and Solve a riddle. Pressing one shows the book's advice on the difficulty; the number is still yours to pick.
- Play, Fight tab: kicks, tackles, trips, disarms, bursts, blocks, parries and ambushes for each game, with its own difficulty advice. Moves with a set damage offer the damage roll after a hit. Werewolf moves follow the form you are in.
- Vampire: hunting for blood, three ways.
- Changeling: Look it up uses Investigation, not Academics.

## 1.19.3

- On a PC, the Dice Roller and Guide open as a sidebar under the top bar, which now runs the full width.
- Human: Numina tools has its own full-width card, so Backgrounds is no longer a tall empty box. Willpower, Health and Experience line up.
- On a tablet, the Guide opens in the same corner as the Dice Roller.

## 1.19.2

- Exported JSON files hold only the character: the Dark Pack notice is no longer written into them. It stays on every page and on printed sheets. Older files still load.

## 1.19.1

- Guide: a few well-known names sit in the 5-dot row of the Dot Scale, instead of a separate list.

## 1.19.0

- Placing a dot in an Attribute or Ability says what that number means, with a well-known name at 5. On a PC, rest the mouse on a dot to read it first. Beginner Hints turns it off.
- Guide: the Dot Scale is rewritten, with Attributes and Abilities apart (2 is average for an Attribute; 0 is normal for an Ability).

## 1.18.0

- Extra Bruised health levels. The Huge Size Merit adds one by itself; anyone else sets them under Damage and healing. Trolls are asked by oath. They count in wound penalties, healing, Play, print, share links and the Storyteller screen.
- Changeling: a cantrip helper works out the dice, difficulty and Glamour, and offers to spend it.
- Werewolf: Change form and Step sideways, in the Do tab.
- Human: Path, psychic and True Faith rolls can be reached from the Do tab, and offer to spend the Willpower.

## 1.17.2

- All 36 samples checked again. Corrected: Dragomir (powers, Bearing, Blood), Kallum (Renown, height, a missing Homid Gift), Soren and Helene (missing starting Gifts), Justinian and Prospero (spell difficulties), Dana and Magdalena (Practices), Zara (Birthrights), and the Thresholds of all six changelings.
- Small tablets: names of powers and Backgrounds get a full line, so they can be read.
- Changeling: Antithesis and Threshold are two-line boxes, so nothing is cut off.

## 1.17.1

- The Fight tab has headings, From your Combat table and Common moves, instead of an unexplained coloured edge.
- Magick in the Combat table, like "Forces 5/Prime 2", opens the casting helper at that Sphere level. It was wrongly set to Dexterity + Melee.
- Other powers in the Combat table let you pick the traits your book names, instead of guessing Melee.

## 1.17.0

- One rule for every roll: a tap sets it up, you pick the difficulty and press Roll. This now covers traits, weapons, powers, Willpower, frenzy, Rage and backlash. A difficulty is filled in only when the book fixes it or you wrote it down yourself.
- Play starts with health and every pool, each with its own buttons.
- Your weapons are in the Fight tab. On phones the Attack button no longer hides off the edge of the table.
- On a PC the sheet moves over when the roller or Guide is open, so no column is covered, and the whole result is in view. Tablets get the small roller.
- An old result disappears when you start a new roll.
- Opening a ready-made character no longer warns about replacing your sheet. It never did replace it.
- In Play, the Guide opens on Rolling. Heal buttons show only when you are hurt.
- Plainer words: My characters, Back up all, Restore a backup, Other Traits.

## 1.16.2

- Common and saved rolls no longer roll when tapped. They set up the roller; you check the dice and press Roll.
- Common rolls leave the difficulty empty. Roll stays off until you pick one, from 2 to 10. The number you saved with your own roll is still filled in, and you can change it.
- The small roller on phones has the dice count and every difficulty as a button.

## 1.16.1

- A ready-made character opens on its full sheet. Press Play when you want Play.
- Common rolls checked against V20, W20, M20 and C20: a werewolf's Bite follows the form (not in Homid, harder in Glabro), werewolves Track with Primal-Urge, and changelings Catch a lie with Empathy.

## 1.16.0

- Finished characters open in Play: traits, health, Willpower, powers and rolls, with one Edit button. Adding, removing, XP and setup are in Edit. Each character reopens the way you left it, and Settings can make every character open in the full sheet.
- Common rolls in Play, with names: Fight, Notice, Talk and Do, for all six games. Each shows its two traits and dice. With no dots, Skills are 1 harder and Knowledges cannot be rolled. Your saved rolls are under Mine.
- "Tap a trait to roll it" shows until the first roll. In Play, tapping anywhere on a trait's row works.
- Plain labels: Roll, Details, Roll Willpower, Share, Saved, and Combat & Merits (was Mechanics).
- After the last creation step, one button opens the character in Play.

## 1.15.1

- The next-step line counts each group: "Physical: 1 more, Social: done, Mental: done". It flags a group with too many dots, and Show me goes to the group that still needs some.
- Starting values is open only while you make a character. Otherwise it is folded, and it goes away once the numbers are on the sheet.
- Fixed: after sharing, editing and refreshing, the sheet showed the older shared version.
- Fixed: a share link pasted into a tab that already had the site open did nothing.
- Fixed: damaged saved data could be overwritten by the next save. It is now set aside, and one bad entry no longer stops the site.
- Fixed: the dice boxes accept only numbers that can be rolled, and an empty pool says "No dice to roll" instead of "Failure".
- Fixed: a blocked clipboard now says so. Tapping Show me twice keeps the highlight.
- Wraith: the next-step line explains how a row is counted as a Fetter.

## 1.15.0

Easier:

- A first visit shows only the start choices: pick a game, then Quick Start, a ready-made character or a blank sheet.
- One line says what to do next while you make a character, and takes you there. The Guide no longer opens by itself.
- Phones: tapping traits opens a small roll bar with the difficulty, Roll and the answer. Options opens the full roller. Tap a heading to fold a section.
- The menu is five entries. Settings and Backup have their own windows.

More powerful, each on the thing it belongs to:

- Attack on every weapon: rolls to hit, then offers the damage roll. Soak offers to mark what gets through.
- Use on every power: your own cards with notes, page, cost and roll. Rotes for Mage. Kept on the device and in backups, never in share links.
- Blood: wake, heal, resist frenzy. Rage: moonrise, Rage roll, extra action. Mage: cast, backlash, Paradox from castings. Changeling: Nightmare dice.
- Spend XP lists what you can afford, raises the dot and writes the log. Also in the menu on a trait.
- Earlier versions of each character, one per session, under Backup and files.
- Storyteller screen: initiative, health and quick characters, with players added from share links.

Fixed: tall windows were cut off at the top on phones.

## 1.14.0

- Play Mode: shows Health, the line's pools, weapons and your saved rolls, with dots locked. "Show traits" adds the rated Attributes, Abilities and powers.
- Saved rolls: name a roll and tap it later. It uses your current dots and wounds. Kept on the device and in backup and JSON files, never in share links.
- Roll again: repeats the last roll or Initiative with the same settings.
- A field too narrow for its text shows all of it when you tap or point at it.
- Less clutter: one blank row instead of many (+ Add shows the next), Blood Pool shows only the boxes your Generation can hold, and seldom-used buttons stay out of the way.
- Corrected against the books: werewolf claws are Strength +1 (W20), sample Legacies, Archetypes and one Flaw, the Health note (penalties do not add up), Mage's Willpower counter was on Arete.
- Added: shapeshifting and Perception difficulties by form, highest rating by Generation, Totem and double-cost Background XP, nine Glossary terms.

## 1.13.0

- One look for the whole site: six text sizes (none under 12px), four corner styles, five gaps, two fonts, one heading style and one button family.
- Fixed: hard-to-read specialties and a colourless Share button in Parchment, off-centre X marks on phones, faint d10 and ? buttons, and the Dice/Guide buttons covering the sheet on laptops.
- Phones: larger controls, the dice panel, roster and bottom bar no longer cut anything off.
- The empty Spec box now appears at 4 dots, where a specialty is allowed, or when you point at a row.
- Printed pages are unchanged.

## 1.12.0

- "How this roll works" under the dice roller and every roll helper, and each result is read back step by step. Both are hidden when Beginner Hints is off.
- "Roll it elsewhere": copy the roll as plain words, for Roll20 or for Avrae, with a one-time !wod setup for Avrae.
- A Rolling tab in the Guide, with practice dice. Own wording, V20 page references.
- Fixed: setting up a roll from a helper kept the Specialty and Willpower ticks from the roll before it.

## 1.11.0

- 18 new samples: every game line now has two starters, two developed and two legendary characters. Every Human type has an example, True Faith included.

## 1.10.0

- Human types: Ordinary, Sorcerer, Psychic and True Faith. Each shows its own blocks and uses its own creation and XP numbers. Nothing already filled in is hidden or removed.
- Path and Phenomenon lists (names and M20 Sorcerer page numbers only), rituals, casting Attribute, and a Numina roll helper.
- True Faith: 1 dot at most at creation, later dots from the Storyteller, +1 Willpower per dot, repel and resist rolls (Hunters Hunted II p.83-85).
- Damage and healing helper for every line except Wraith.
- Fixed: the Freebie counter ignored the True Faith box, and Rage, Gnosis, Glamour and Willpower on Werewolf and Changeling.
- Fixed: Mage Backgrounds that cost double (Sanctum, Laboratory, Enhancement, Totem) were counted once.
- Fixed: wound penalties were applied to Arete rolls.
- Samples corrected: creation totals, Gift levels and names, Merit and Flaw costs, weapons, armor and Trait limits. The Human samples are now a psychic, an investigator and a sorcerer.

## 1.9.1

- "Mortal / Hunter" is now "Human", with its source books listed on the sheet. Saved sheets and links are unaffected.

## 1.9.0

- Fixed: two tabs showing the same character no longer overwrite each other's edits.
- Auto-Save switch (menu). When off, use Save now or the "Unsaved" badge; the browser warns before closing.
- "Changed since you shared it" reminder with a one-click new link.
- XP log on every sheet.
- Starting-value buttons for Rage, Gnosis, Willpower, Glamour, Banality and Humanity, with page references.
- Mage: Focus, Resonance and a casting roll helper (M20 p.502-503).
- Hunter Numina and ritual prices now follow M20 Sorcerer p.105.
- Screen-reader names for sheet fields, larger touch areas, smaller title on very narrow phones.
- The new notes are hidden when Beginner Hints is off.

## 1.8.0

Rules checked against the 20th Anniversary books (printed page numbers). Wraith was not re-checked.

- Vampire and Hunter: Humanity / Path costs 2 Freebie Points per dot, not 1 (V20 p.82; Hunters Hunted II p.35).
- Changeling: Willpower costs 1 Freebie Point per dot, not 2 (C20 p.144).
- Changeling: Glamour costs current rating x3 in XP, not x2 (C20 p.176).
- Changeling: starting pools are now Glamour 4, Willpower 4, Banality 3, plus the Seeming bonus (C20 p.148).
- Hunter and Changeling: Technology moved from Skills to Knowledges and counts as one. Saved characters, files and old share links still work.
- Vampire: added the Caitiff Discipline XP note (V20 p.124).
- Marked the Numina XP price as unconfirmed.

## 1.7.2

- Werewolf colour changed from green (the wyrm's colour) to dark copper-gold. Dark theme: #8f5d2a; parchment theme: #6e4518.

## 1.7.1

- "Start a character" card: the × now hides it for this visit only, so it can't be lost by accident. A separate "Don't show this again" link under the options is the only lasting choice.
- New **⋮ → Show start tips** brings the card back at any time, even on a sheet that already has something on it. It also undoes a "don't show again" (including the × from 1.6.0–1.7.0, which used to hide the card for good).

## 1.7.0

Help for first-time players that stays out of the way of experienced ones. One switch, **⋮ → Beginner Hints**, turns the on-sheet help off (and back on); the Glossary tab is always there.

**Glossary**
- A new **Glossary** tab in the Guide: 29 terms in plain language (Freebie Points, Priorities, Specialty, Difficulty, Botch, Wound penalty, Storyteller approval…), plus the terms of the game line you have open.
- A small, faint **?** beside the headings and labels it explains (Attributes, Backgrounds, Willpower, Health, Blood Pool, Spheres, Arete, Glamour, Pathos and so on): 13 to 17 per sheet. Click it for a short definition; "All terms in the Guide" jumps to that entry. Clicking the ? on a rollable pool never adds it to the dice.

**Trait hints**
- Hover over a trait name for a one-line hint after a short pause (about two-thirds of a second, so quick clicking never triggers it). On phones the same hint shows in the long-press roll menu.
- Every one of the 261 fixed traits across the six sheets has one, including words that mean different things per line (Time in Mage vs Changeling, Nature as a Changeling Realm).
- All definitions and hints are this project's own short wording, not text from the books.

**Creation guide**
- A "Next:" line under the steps says what to do now: "Next: Attributes. Split 6 / 4 / 3 dots across Physical, Social and Mental, in any order", "Next: Advantages. Backgrounds 5 left.", "Next: spend the last 3 Freebie Points…". It disappears when creation is done or the sheet is past it into XP.

**Dice results don't rely on colour**
- Each die shows a symbol and its own border: ✓ success (solid), ★ 10 (double), ✗ 1 (dashed), miss (dotted). Screen readers hear "7, success" / "1, cancels one success".
- The 3D dice show the same symbols under each die once they land. The full-screen roller lists them in the result line too.
- A one-line legend sits under the result (hidden with Beginner Hints off).

**Plain labels for the dangerous buttons**
- "Clear Active Sheet" is now **Erase this character…**, and its dialog says your other characters are kept.
- "Reset Entire Website" is now **Erase all characters & settings…**, and its dialog says exactly what goes and points to Export Roster first.

## 1.6.0

**Layout**
- Only the top row (title, section tabs, actions) stays pinned while you scroll. The setup row (Game Line, Character, Samples, Quick Start) now scrolls with the page, so on a laptop the pinned area drops from about 145px to 92px.
- On wide screens the pinned bars line up with the sheet's column. On mid-size screens (769–1180px) the top bar stays on one line; below 960px Share URL becomes an icon.
- The setup row fits on one line from 1000px up: shorter labels ("Character" instead of "Character Slot"), and the Samples label is kept for screen readers only, since the list already says "Load a sample character…".
- Phones: the Dice and Guide buttons join the bottom tab bar instead of floating over the sheet. The dice panel and Guide open just above the bar, and toasts no longer sit on top of the buttons.

**New players**
- A blank sheet shows a "Start a character" card with three choices: Quick Start, Load a sample, or From scratch (opens the Guide and puts the cursor in Name). It hides as soon as the sheet has anything on it, returns on a new blank slot, and × hides it for good.

**Polish**
- Empty Specialty slots no longer show a cut-off "Spe" on every row. With a mouse they appear when you point at the row; on touch screens the full word "Spec" fits.
- Section rules are lighter and fade at the ends.
- The save badge says "Saved just now" and then "All changes saved", instead of "Saved 11 min ago", which read as if something had gone wrong. The exact time is in its tooltip.
- Toasts appear above the Dice/Guide dock on desktop instead of covering it.
- Parchment theme: the wound label in the pinned strip ("Healthy") is now readable.

Printing is unchanged: all 18 samples still print 3 pages (Full) and 2 pages (Compact) on A4 and Letter.

## 1.5.1

- Dice: new "Animate" switch in the sheet's roller and "Animate dice" on the full-screen page (one shared setting). It starts from the device's reduce-motion setting, which is why dice tumbled on some devices and simply appeared on others; turn it on to always see the tumble.
- Quick tabs (Traits, Mechanics, Gear, Bio) no longer land with the section title hidden under the name/health strip. On phones, where that strip can wrap to two lines, the page re-checks once scrolling stops.

## 1.5.0

**Quick Start (quick and dirty creation)**
- Pick a role and a style, and the sheet places every Attribute and Ability priority dot for you, in the role's order. There are 12 roles: Bruiser, Face, Sneak, Scholar, Investigator, Survivor, Soldier, Mystic, Artist, Leader, Healer and Tech. The styles are Jack of all trades, Well-rounded and Specialist. Virtues and the fixed starting pools are set too: Humanity/Path and Willpower for Mortals and Vampires; Arete and Willpower for Mage; Willpower, Corpus and Pathos for Wraith.
- What makes a character yours is left to you: powers, Backgrounds, Freebie Points, name and story. A message lists exactly what's left, and the Creation guide opens to track it.
- Opens from the "Quick Start" button next to Samples, the ⋮ menu, or the Creation Points guide on a blank sheet. A filled sheet is never overwritten: a new roster slot is made.
- The roles are this project's own generic types, not archetypes or text from the books. All 216 combinations of role, style and game line are unit-tested to give a legal starting sheet (all dots placed, nothing over, 0 Freebies used).

**Security**
- Share links get the same limits as imported files: at most 60 rows per table, dots capped at 10, text length capped. A crafted 24-character link could previously build 200,000 rows and freeze the page, and a bloated sheet was saved into the roster.
- Compressed share links may unpack to at most 1 MB.
- A portrait hosted on another website, arriving in someone else's link or file, is no longer loaded automatically. The portrait box asks first, because loading it shows that website your IP address.
- New `vercel.json` sends security headers: no embedding in other sites (`frame-ancestors 'none'`, `X-Frame-Options`), `nosniff`, no referrer, and camera/microphone/location turned off. It contains no build settings.
- Exported `.json` files now say "not official World of Darkness material", matching the Dark Pack Agreement wording.

**Fixes**
- The print dialog describes the current layouts (Full = 3 pages, Compact = 2).

## 1.4.0

**Deploy**
- The service-worker stamp script is now `npm run stamp` (was `npm run build`). With a `build` script, Vercel runs it as a framework build and then fails looking for a `public` folder; without one it serves the folder as static files.

**Creation Points: Freebies, then XP**
- While a character fits its starting dots and Freebie Points, the counter shows Freebies as before ("12 / 15 Freebies").
- Once past the Freebies, it switches to an XP estimate: "≈ 113 XP beyond creation" in the header, `+N XP` on each Attribute, Ability and Advantage group, an XP step in the step bar, and an "XP beyond creation" breakdown in place of the Freebie list. It no longer shows numbers like "305 Freebies over".
- The estimate uses the game line's XP table and the cheapest possible order (starting dots and Freebies cover the dots that would cost the most XP). Where the sheet can't tell the rate (Clan Disciplines, Affinity Sphere, in-Breed Gifts) the cheaper one is assumed and named. Rows with no XP price in the line (most Backgrounds, Wraith Passions and Fetters) are marked "Storyteller". Mage Backgrounds are marked "ST approval".
- The Freebie count now charges Abilities above 3 (no Ability goes above 3 with starting dots), so the Freebie and XP numbers agree.
- Sample: Clara Okafor (Starter) drops Etiquette 1 so she still fits her 15 Freebies under that rule.

**Legal / contact**
- README and DISCLAIMER: a contact address (theapples1344@gmail.com) and a plain promise to change, remove or take down any part of the project, or all of it, promptly if Paradox Interactive asks.

## 1.3.1 — Print / PDF

- Nothing is cut off on paper any more: long names, concepts, motleys, specialties, Advantage names, Merit/Combat cells and the History, Description and notes boxes all wrap to fit their text.
- Full layout is three pages for every game line (sheet; Mechanics with Backgrounds & Gear; Description & History). Compact is two. Checked on A4 and US Letter for all 18 samples and for blank sheets.
- Sections no longer split across pages, and headings always stay with their content.
- An empty portrait prints as a light dashed frame instead of a solid black box. Blank notes boxes print faint ruled lines to write on.
- The browser's own date/URL header and footer no longer print (the sheet supplies its own margins). Firefox and Safari may still add them; untick "Headers and footers" there.
- Lighter, ink-saving look: thinner rules, smaller headings, an outlined "Open interactive character sheet" link, and a compact licence notice (Dark Pack logo and full notice kept).
- Parchment theme prints on plain white.
- Samples: the Starter / Developed / Legendary tier is now a roster tag instead of being written into Concept, Motley, Life or Other Traits.

## 1.3.0

**Creation Points (guide drawer)**
- Attribute and Ability priorities are shown as a choice: "Any order you like: 7 · 5 · 3 across Physical, Social and Mental". Each group shows the dots spent and which priority it currently counts as ("your 7 group"), so nothing reads as a fixed 6/4/3 or 13/9/5 split. Untouched groups say "not started".
- Step bar: Concept, Attributes, Abilities, Advantages, Freebies (to do / in progress / done / over).
- Freebie Points estimate, worked out from everything above the starting dots (Attributes ×5, Abilities ×2, each Advantage at its cost, Willpower/Humanity/Path where the starting value is known, Merits, Flaws up to 7). Collapsible breakdown. Wraith Passions and Fetters are told apart by row name ("Fetter: …").
- Abilities above 3 are flagged as needing Freebies.

**Interface**
- Pill-shaped buttons and selects; secondary buttons are ghost buttons.
- Top bar: Game Line, Character Slot and Samples sit in one rounded strip; "Presets" renamed "Samples"; Print moved into the ⋮ menu.
- Section tabs are a segmented control with a sliding highlight.
- Softer cards, panels and dialogs (shared radius, border and shadow tokens for both themes); dots have a little depth and press feedback; data fields use the sans-serif face.

**Usability**
- Sticky mini-header once you scroll past the name: character name, wound level, a health track you can click (right-click heals), temporary Willpower −/+, and Initiative / Roll WP buttons.
- Find anything: press `/` or Ctrl/Cmd+K, or the magnifier. Enter jumps to the trait; Shift+Enter rolls it.
- Roll menu: right-click (long-press on phones, or Shift+F10) a trait or pool for Roll now / with Specialty / with Willpower / Add to pool.
- Roster: search (name, game line, tag), sort (recent, my order, name, game line), drag or ▲▼ to reorder, tags, and "As NPC" copies tagged NPC.
- Save badge shows "Saved just now / 5 min ago". After about 150 saves, or two weeks without a backup, a banner offers a roster backup.
- Print dialog: Full or Compact layout, with or without Description & History and the portrait (a 5-page Tremere sample prints on 3 compact pages). The browser's own preview still opens.
- Phones: section tabs move to a bottom bar, larger dot and box targets, and no sideways scrolling.

**Legal**
- The link-preview image carries the Dark Pack logo and the required notice.
- README: removal-on-request note and a Privacy section; one-line privacy note in the footer.

## 1.2.0

**Rules**
- Wraith XP: Arcanos raise cost is current rating × 3 (no separate Guild rate). New and raised Passions, Fetters and Backgrounds are "Special (Storyteller approval)".
- Sample characters audited against creation dots + Freebie Points. Fixed the starters that overspent: Leo Navarro (Mortal, 2 over), Devon Park (Werewolf: Homid Gnosis is 1; 8 over), Clara Okafor (Mage, 8 over), Zara Al-Mansoor (Changeling, 1 over). Archmage Quintessence lowered to 17 so Quintessence + Paradox fits the 20-box wheel. A test now checks the tagged starters.

**Legal / Dark Pack**
- Footer, README and DISCLAIMER now state "not official World of Darkness material".
- The Dark Pack logo is no longer used as the app icon; new neutral icons (192, 512, maskable) and a link-preview card.

**Features**
- 3D dice in the roller (toggle, remembered) and a full-screen 3D roller page (`dice3d.html`).
- Undo for dot and box changes (toolbar button, Ctrl/Cmd+Z).
- Roll history survives a reload (25 rolls, with times); Clear empties it.
- Creation-points counter in the guide drawer (collapsible; remembers its state and shows "N over" when collapsed): shows starting dots used per category and marks anything above as "over" without blocking it.
- Storage failure is now shown as a persistent "Not Saved — Back Up" badge; clicking it downloads a roster backup.
- Portrait uploads are stored at 400 px JPEG; a note under the link field explains that linked images reveal your IP to that site; only https, data and blob images are loaded.

**Accessibility**
- Dots and boxes: arrow keys, Home/End, `aria-pressed`, a named group per trait, and a focus ring that shows on filled dots and on the parchment theme.

**Modernization**
- Content-Security-Policy and `no-referrer`; inline event handlers removed.
- Description, Open Graph and Twitter metadata; dark `theme-color`.
- Manifest: `id`, real PNG icons including maskable, `categories`, `shortcuts` (Dice, 3D Dice, Roster).
- Service worker: stale-while-revalidate, and an "A new version is ready — Reload" banner instead of a silent swap.
- `.json` import: 5 MB limit, unknown game lines rejected, foreign keys dropped, dots clamped, unsafe portrait URLs removed. Old `#v1~`/`#v2~` share links go through the same checks.
- Modals are native `<dialog>` elements; `structuredClone` replaces JSON deep copies; toasts sit in the top layer so they show above dialogs.

## 1.1.0

**Rules**
- Changeling: Realm freebie cost 3 → 2 per dot (confirmed by maintainer).
- Wraith: Pathos starting value now notes the maximum of 10 (confirmed by maintainer); New Arcanos 7 XP and starting Corpus 10 confirmed.
- Mage: freebie Quintessence stays 1 per 4 points (confirmed); no maximum shown.
- Wraith: Catharsis badge now follows the Wr20 wording: it appears when temporary Angst *exceeds* permanent Willpower, and describes it as an opportunity for the Shadow rather than automatic.
- Initiative: new "Apply Wound Penalty to Initiative" option (on by default, remembered between sessions), separate from the dice-pool wound toggle.

**Fixes**
- Changeling wound badge always showed 0 for the Chimerical track (wrong arguments to `getTrackPenaltyIndex`).
- README said Specialty "exploding 10s"; the roller (correctly) counts a 10 as two successes.

**Housekeeping**
- All rule data moved to `assets/js/rules.js`; the guide drawer is generated from it.
- `app.js` split: `dice.js`, `guide.js`, `share-codec.js`, `hydrate.js`, `rules.js`.
- `index.html` reduced from 432 KB to about 260 KB (dot/box containers expanded at load; expanded output verified identical to the previous markup).
- Service-worker cache name is now derived from file contents (`npm run build`).
- Added unit tests (dice, share codec, rules, markup).
- Share links (`#v3~`) and `.json` exports are unchanged and remain compatible.
