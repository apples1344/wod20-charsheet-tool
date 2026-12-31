// Writes owlbear/tables.js: the traits and ready rolls of each game, taken from the site's own files.
// Usage: node tools/owlbear/build.mjs   (tests/owlbear.test.mjs fails when it is out of date)
import fs from 'node:fs';
import { columns, extra, ready } from '../tables.mjs';
const out = `// Made by tools/owlbear/build.mjs from the site's own files. Do not edit by hand.
/** [Talents, Skills, Knowledges] of each game. */
export const COLUMNS = ${JSON.stringify(columns)};
/** What else has dots on every sheet of that game. */
export const EXTRA = ${JSON.stringify(extra)};
export const READY = ${JSON.stringify(ready, null, 0).replace(/\},\{/g, '},\n{')};
`;
fs.writeFileSync(new URL('../../owlbear/tables.js', import.meta.url), out);
