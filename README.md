# WoD20 Sheet

A free, client-side interactive character sheet and Storyteller dice roller web application for **World of Darkness 20th Anniversary Edition** tabletop roleplaying games.

**Live App:** [wod20-charsheet-tool.vercel.app](https://wod20-charsheet-tool.vercel.app/)

---

## What It Does

* **Easy start:** a first visit shows three choices, then one next step at a time.
* **Guided creation:** one question at a time in each book's own order, every choice in plain words, starting dots only until the Freebies step, Fill the rest for me in each step, and extra XP for experienced characters.
* **Tools where you need them:** Attack on weapons, Use on powers (your own notes), Spend XP, and buttons on Blood, Rage, Paradox and Nightmare.
* **Storyteller screen** (`storyteller.html`): initiative, health and quick characters.
* **Play and Edit:** finished characters open ready to play, with named common rolls (Punch, Dodge, Spot trouble, Lie and more). Edit shows the full sheet.
* **Six Complete Game Lines:** Switch seamlessly between **Human** (core rulebooks, Hunters Hunted II, M20 Sorcerer), **Vampire (V20)**, **Werewolf (W20)**, **Mage (M20)**, **Changeling (C20)**, and **Wraith (Wr20)**, each with its own color theme and splat-specific traits.
* **Multi-Character Roster:** Save, switch, rename, duplicate, and delete multiple PC and NPC sheets across any game line in your browser, with full-roster `.json` backup export and import.
* **On-Screen Classic Parchment & Dark Themes:** Toggle between the default low-light Obsidian Dark theme and a low-glare **Classic Parchment** theme for bright tabletop environments—while keeping Print / PDF exports crisp black ink on white paper.
* **Interactive Character Sheets:** Track Attributes, Abilities, Specialties, Backgrounds, Powers, Merits, Flaws, Combat gear, and character portraits—with toggleable **5-Dot** and **10-Dot** (Elder & Mythic) scaling, dynamic rows, and automatic **Wound Penalty** calculation.
* **Built-In Storyteller Dice Roller:** Click any Attribute, Ability, Pool, or Advantage on the sheet to build a d10 pool automatically. Supports Specialty double-success 10s, Willpower spending (with one-click sheet box tracking), automatic Wound Penalty syncing, Botch vs. Failure detection, Discord-ready roll copying, and a roll history that survives a reload (and can be cleared).
* **3D Dice:** The roller throws real-looking d10s (canvas, no libraries) that land on the rolled values and colour by result. A full-screen roller lives at `dice3d.html` and opens with the sheet's current pool. The animation can be turned off, and it stays still for people who set "reduce motion".
* **Find & Quick Rolls:** Press `/` (or Ctrl/Cmd+K) to jump to any trait; Shift+Enter rolls it. Right-click or long-press a trait for Roll now / with Specialty / with Willpower. A sticky mini-header keeps health, Willpower and Initiative within reach.
* **Human types:** Ordinary, Sorcerer, Psychic and True Faith, plus humans touched by another game: Ghoul, Revenant, Kinfolk, Fomor, Kinain, Enchanted, Consor and Acolyte. Each has its own blocks and creation numbers.
* **Play tools:** a Session window (refill pools, clear damage, XP, a note), a damage, soak and healing helper, an XP log, starting-value buttons, a Mage casting roll helper, and an Auto-Save switch with a reminder when a shared sheet has changed.
* **Learn the dice:** every roll can show how it works and read its result back, a Rolling tab in the Guide teaches the basics with practice dice, and *Roll it elsewhere* copies the same roll as plain words, a Roll20 command or an Avrae command.
* **Roll in Discord:** *Use in Discord (Avrae)* copies a character as one line for the Avrae bot, so `!wod dex+melee 6` uses your own dots.
* **Roll in Owlbear Rodeo:** *Use in Owlbear Rodeo* copies a character for **Botch**, the dice roller in the `owlbear` folder. Its dice roll over the map for everybody at the table, and it keeps the turn order in a fight.
* **Undo & Keyboard:** Undo the last dot or box change with the toolbar button or Ctrl/Cmd+Z. Dots and boxes work from the keyboard: Tab to a dot, Enter/Space to set it, arrow keys to step, Home/End for empty/full.
* **Help for new players:** a Glossary tab in the Guide, a ? beside the main headings, underlined headings that explain themselves when tapped, one-line hints on every trait name (hover, or long-press on phones), and a "Next:" line in the Creation guide. Experienced players can switch the on-sheet help off in ⋮ → Beginner Hints.
* **Quick Start:** Make a character the quick and dirty way. Pick one of 12 roles (Bruiser, Face, Sneak, Scholar, Investigator, Survivor, Soldier, Mystic, Artist, Leader, Healer, Tech) and a style (Jack of all trades, Well-rounded or Specialist), and every Attribute and Ability dot is placed. You choose the powers, Backgrounds and Freebies. A blank sheet opens with a small "Start a character" card offering Quick Start, a sample, or starting from scratch; the × hides it for the visit, "Don't show this again" hides it for good, and ⋮ → Show start tips brings it back.
* **Two-Tab Character Guide & Sample Sheets:** Includes a slide-out reference drawer with **`Creation & XP`** (a live creation-points counter that never blocks a dot: it counts Freebie Points while a character fits its starting dots, then switches to an estimate of the XP spent beyond creation; plus Freebie and XP cost tables) and **`Dot Scale`** (what 0–5 dots mean for Attributes and Abilities, with well-known examples, and a 10-Dot Mode-synced 6–10 **Elder & Mythic** scale), plus 18 pre-built sample characters across all six game lines.
* **Serverless URL Sharing & Print/PDF Export:** Compresses your entire character sheet into a shareable URL (`#v3~`) with no backend database required, and prints clean PDFs (Full = 3 pages, Compact = 2, A4 or Letter; long text wraps instead of being cut off) with a clickable link back to the interactive sheet.
* **Local Auto-Save & Offline PWA:** Automatically saves progress in your browser (`localStorage`), supports `.json` file export/import (including drag-and-drop), and works offline once installed or cached.

---

## Project Layout

```
index.html                 Sheet markup (dot/box containers are stored compactly, see hydrate.js)
dice3d.html                Full-screen 3D dice roller
sw.js                      Offline service worker (cache name is stamped by tools/stamp-sw.mjs)
vercel.json                Security headers only (no build settings)
assets/js/rules.js         Every rule number: creation, freebie and XP costs, forms, wound track, generation table
assets/js/dot-scale.js     What each number of dots means
assets/js/guide.js         Builds the Creation & XP guide drawer from rules.js
assets/js/dice.js          Storyteller dice and initiative resolution (pure, unit-tested)
assets/js/dice3d.js        Canvas 3D d10 renderer used by the roller and dice3d.html
assets/js/dice3d-page.js   The full-screen 3D roller page
assets/js/import-guard.js  Shape and size checks for imported .json files
assets/js/addons.js        Humans touched by another game: ghouls, kinfolk, kinain and others (pure, unit-tested)
assets/js/human.js         Human types, True Faith, Path and Phenomenon names (pure, unit-tested)
assets/js/tools.js         Tab merge, XP log, starting pools, casting math (pure, unit-tested)
assets/js/explain.js       Roll explanations, copies for other dice tools, the Rolling lesson (pure, unit-tested)
assets/js/explain-ui.js    Screens for those
assets/js/extras.js        Screens for those tools and screen-reader names
assets/js/course.js        Each game's creation steps, limits and advice (pure, unit-tested)
assets/js/starters.js      What players pick from: Gifts, rituals, Focus, archetypes, with own short lines
assets/js/ask.js           The questions inside a step
assets/js/people.js        Suggests the written parts of a character (pure)
assets/js/finish.js        "Finish it for me" and "Fix these for me" (pure, unit-tested)
assets/js/sense.js         Tells an answer from "idk" (pure, unit-tested)
assets/js/tidy.js          Tabs, and empty parts of the sheet waiting behind "Add:"
assets/js/session.js       The Session window and the player's own rolls in Play
assets/js/paths.js         Practices, Aspects, blood magic paths, the spell count, what a Storyteller agreed to (pure, unit-tested)
assets/js/suggest.js       "Suits you": up to three ideas for a step, each with its reason (pure, unit-tested)
assets/js/names.js         What a character calls things; labels only (pure, unit-tested)
assets/js/words.js         One plain line for every choice, and what each step asks (own wording)
assets/js/starting.js      How far a dot can go with starting dots only (pure, unit-tested)
assets/js/fill.js          Fill the rest for me (pure, unit-tested)
assets/js/creation.js      Creation Points counter, Freebie and XP estimates (pure, unit-tested)
assets/js/quickstart.js    Quick Start roles and dot placement (pure, unit-tested)
assets/js/glossary.js      Glossary terms and trait hints, own wording (pure, unit-tested)
assets/js/hints.js         ? buttons, trait tooltips, Glossary tab, Beginner Hints switch
assets/js/ux.js            Mini-header, search, roll menu, saved-time badge, backup reminder
assets/css/refresh.css     Interface layer (pills, segmented tabs, tokens, phone layout)
assets/css/print.css       Paper layout: 3-page Full / 2-page Compact, wrapped fields, page breaks
assets/js/print-prep.js    Makes print-only text copies of fields so nothing is cut off on paper
assets/js/share-codec.js   Binary / base79 primitives behind the #v3~ share links
assets/js/hydrate.js       Expands compact dot/box containers at load
assets/js/app.js           Sheet state, roster, UI wiring
assets/js/sampleCharacters.js   65 ready-made characters, written in tools/samples and checked by `node tools/samples/make.mjs`
tools/stamp-sw.mjs         Derives the service-worker cache name from file contents
tests/                     node:test suites
```

## Development

No dependencies. Serve the folder with any static server.

```
npm test        # unit tests (Node 18+)
npm run stamp   # re-stamp sw.js cache name; run this before every deploy
```

## Rules Data

All rule numbers live in `assets/js/rules.js`. Entries still checked only against secondary sources are listed in its `UNVERIFIED` array; confirm them against your books and delete the entry once confirmed.

Scope: V20, W20, M20, C20 and Wr20, plus *Hunters Hunted II*, *M20 Sorcerer*, *Ghouls & Revenants* and *Gods & Monsters* for the Human sheet.

---

Three house rules for anything added here:

- **It can't replace the book.** Say what a thing is, in one short line of our own, and which page to read. Leave out what a power costs, how long it lasts and what each level does. Creation numbers and the arithmetic of a roll are fine.
- **Warn, don't forbid.** A broken rule names what, why and the page (`warnings()` in `course.js`), and the Storyteller can allow it. Where a book is silent or contradicts itself, say "ask your Storyteller".
- **Specialties** are one or two words, and anyone at the table can answer "does it count here?" with yes or no. Never a mood, never the trait's own name (`SPECIALTIES` in `starters.js`, checked by a test).

## Dark Pack Agreement

[![World of Darkness Dark Pack Logo](./assets/img/dark_pack_logo.png)](https://www.paradoxinteractive.com/games/world-of-darkness/community/dark-pack-agreement)

Portions of the materials are the copyrights and trademarks of Paradox Interactive AB, and are used with permission. All rights reserved. For more information please visit [worldofdarkness.com](https://worldofdarkness.com).

This is an unofficial fan creation and not official World of Darkness material. It is not affiliated with or endorsed by Paradox Interactive. In accordance with Paradox Interactive's [Dark Pack Agreement](https://www.paradoxinteractive.com/games/world-of-darkness/community/dark-pack-agreement), this tool is strictly non-commercial and free for everyone to use.

**Removal on request.** The Dark Pack licence is revocable and Paradox Interactive may change its terms with 30 days' notice. If Paradox Interactive (or anyone acting for them) asks me to change, remove or take down any part of this project, or the whole project, I will do so promptly and without argument. Just write to the contact below. The agreement is re-read whenever it changes.

## Contact

Questions, corrections, or a request from Paradox Interactive to remove or change anything: **theapples1344@gmail.com**

Forks and copies of this project are not run by me. If you host your own copy, the Dark Pack Agreement applies to you directly (see [DISCLAIMER.md](./DISCLAIMER.md)).

## Security

The app has no server and loads nothing from other websites (no fonts, ads or trackers). The one piece of outside code is `owlbear/obr.js`, a cut-down copy of Owlbear Rodeo's own kit (MIT License, notice in the file), and only the Owlbear pages use it. A strict Content Security Policy only allows the site's own scripts. Character text is always shown as text, never as HTML. Imported files and share links are size-checked and cleaned before use. A portrait on another website, from someone else's link or file, loads only after you agree. `vercel.json` stops other sites from embedding the app. The `owlbear` folder is the exception: only Owlbear Rodeo may show it, because that is where it runs.

## Privacy

The app has no server, accounts, analytics or cookies. Characters, roll history and settings stay in your browser (`localStorage`) unless you export them or share a link. A share link carries the character inside the link itself. The web host keeps standard access logs (such as IP addresses), as all web hosting does. A portrait added by link is loaded from that website, which can see your IP address; uploaded portraits stay on your device.

## Avrae

The `!wod` command runs a shared variable (GVAR) on avrae.io. Its text is `tools/avrae/wod20-module.txt`, made by `node tools/avrae/build.mjs` and checked by `python3 tools/avrae/check.py`. After a change, paste that file over the GVAR; servers need nothing new. Every server depends on that one GVAR, so don't delete it. Avrae is a separate project and is not affiliated with this one.

## Botch, for Owlbear Rodeo

The `owlbear` folder is an extension for [Owlbear Rodeo](https://www.owlbear.rodeo/). It is not in their store. A Storyteller adds `https://wod20-charsheet-tool.vercel.app/owlbear/manifest.json` under Extensions, Add Custom Extension, and switches it on in the room; players install nothing. Anyone who has the link can use it.

* `dice-rules.js` and `character.js` hold the rules (no page, unit-tested), `panel.js` is the window, `background.js` takes in everyone's rolls, `dice-overlay.js` throws them over the map, `message.js` checks and locks what is sent. The dice, soak and form rules are the site's own files.
* `results.js` says what a result means and is kept small, because `background.js` runs for everyone. `live.js` and `hub.js` connect to the player's own sheet in a window beside the map (`assets/js/owlbear-link.js` is the sheet's side, `window-link.js` is shared). Both are pages of this site, so they talk inside the browser; the sheet is the one real copy and Botch only asks it for changes.
* `order.js` is the turn order of a fight, without a page (`tests/order.test.mjs` plays thousands of random fights with it). `keeper.js` looks after a fight and is only loaded while there is one: the Storyteller who started it holds all of it, and the room's metadata holds what everyone may know. `strip.html` is the strip over the map.
* `tables.js` is made by `node tools/owlbear/build.mjs`. Run it after changing `common-rolls.js`.
* A roll is sent as settings and dice; every browser works out the result again. A roll for the Storyteller alone is locked with a key that only the Storyteller's browser has.
* What a room sees passes through Owlbear Rodeo: names, the traits rolled and the dice. Characters stay in the player's browser.
* Paths in `owlbear/manifest.json` start at the root of the domain, as Owlbear needs. Raise its `version` (and the one in `about.js`) with each change.

Owlbear Rodeo is a separate project and is not affiliated with this one.
