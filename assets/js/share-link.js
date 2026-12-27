/**
 * share-link.js: reads share links. Used by the sheet and by the Storyteller page.
 * `doc` is a document holding the sheet's markup, because #v3 links store values by position.
 */
import { V3_SPLATS, V3_WEREWOLF_FORMS, base79ToBytes, readVarint, dictDecodeUtf8 } from './share-codec.js';
import { sanitizeState, MAX_ROWS, MAX_LINK_BYTES, inflateCapped } from './import-guard.js';
import { KNOWLEDGE_WITH_SKILL_ID } from './creation.js';

export const DEFAULT_MF_ROWS = 5;
export const DEFAULT_COMBAT_ROWS = 6;
const HEALTH_STATES = ['empty', 'bashing', 'lethal', 'aggravated'];

export function getDefaultAdvRowCount(splat, advIdx) {
  return (splat === 'wraith' && advIdx === 1) ? 10 : 6;
}

/**
 * #v3 share links store values by position. Rows that have since moved on screen are put
 * back where they were when the format was defined, so old links still read correctly.
 */
export function linkOrder(container, selector) {
  if (!container) return [];
  const els = Array.from(container.querySelectorAll(selector));
  const keyOf = el => el.dataset.id || el.id || '';
  KNOWLEDGE_WITH_SKILL_ID.forEach(id => {
    const from = els.findIndex(el => keyOf(el) === id || keyOf(el) === `${id}_spec`);
    if (from < 0) return;
    const [el] = els.splice(from, 1);
    const survival = id.replace('technology', 'survival');
    const after = els.findIndex(e => keyOf(e) === (el.dataset.id ? survival : `${survival}_spec`));
    els.splice(after + 1, 0, el);
  });
  // Fields added in later versions go last, oldest batch first, so older links keep lining up.
  const batch = (e) => (e.hasAttribute('data-late') ? Number(e.dataset.late) || 1 : 0);
  return els.map((e, i) => [e, i]).sort((a, b) => batch(a[0]) - batch(b[0]) || a[1] - b[1]).map(([e]) => e);
}

function unpackStateBinary(bytes, doc, setRows) {
  const cursor = { pos: 0 };
  const flags = bytes[cursor.pos++];
  const sp = V3_SPLATS[flags & 0x07] || 'mortal';
  const isTenDotMode = Boolean((flags >> 3) & 1);
  const hasCustomCounts = Boolean((flags >> 4) & 1);
  const wwFormIdx = (flags >> 5) & 0x07;
  const werewolfForm = sp === 'werewolf' ? (V3_WEREWOLF_FORMS[wwFormIdx] || 'homid') : undefined;

  // Row counts come from the link: clamp them before any row is built.
  const counts = hasCustomCounts
    ? Array.from({ length: 9 }, () => Math.min(MAX_ROWS, readVarint(bytes, cursor)))
    : [
        DEFAULT_MF_ROWS, DEFAULT_MF_ROWS, DEFAULT_COMBAT_ROWS,
        getDefaultAdvRowCount(sp, 0), getDefaultAdvRowCount(sp, 1), getDefaultAdvRowCount(sp, 2),
        0, 0, 0
      ];

  setRows(sp, counts);

  const container = doc.getElementById('splat-' + sp);
  const dotEls = linkOrder(container, '.dots-container, .boxes-container');
  const dotByteLen = readVarint(bytes, cursor);
  const dotSlice = bytes.slice(cursor.pos, cursor.pos + dotByteLen);
  cursor.pos += dotByteLen;

  const dots = {};
  dotEls.forEach((el, i) => {
    const b = dotSlice[Math.floor(i / 2)] || 0;
    dots[el.dataset.id] = i % 2 === 0 ? (b >> 4) : (b & 0x0f);
  });

  const healthEls = container ? Array.from(container.querySelectorAll('.health-box')) : [];
  const healthByteLen = readVarint(bytes, cursor);
  const healthSlice = bytes.slice(cursor.pos, cursor.pos + healthByteLen);
  cursor.pos += healthByteLen;

  const health = {};
  healthEls.forEach((el, i) => {
    const b = healthSlice[Math.floor(i / 4)] || 0;
    const shift = 6 - (i % 4) * 2;
    health[el.dataset.id] = HEALTH_STATES[(b >> shift) & 0x03] || 'empty';
  });

  const inputEls = linkOrder(container, 'input[type=text], textarea');
  const count = readVarint(bytes, cursor);
  const indices = [];
  let prevIdx = 0;
  for (let i = 0; i < count; i++) {
    prevIdx += readVarint(bytes, cursor);
    indices.push(prevIdx);
  }
  const lengths = Array.from({ length: count }, () => readVarint(bytes, cursor));

  const inputs = {};
  inputEls.forEach(el => { if (el.id) inputs[el.id] = ''; });
  for (let i = 0; i < count; i++) {
    const strBytes = bytes.slice(cursor.pos, cursor.pos + lengths[i]);
    cursor.pos += lengths[i];
    const targetEl = inputEls[indices[i]];
    if (targetEl && targetEl.id) {
      inputs[targetEl.id] = dictDecodeUtf8(strBytes);
    }
  }

  return {
    splat: sp,
    isTenDotMode,
    ...(sp === 'werewolf' ? { werewolfForm } : {}),
    meritCount: counts[0],
    flawCount: counts[1],
    combatCount: counts[2],
    dynCounts: { adv_0: counts[3], adv_1: counts[4], adv_2: counts[5] },
    customAbiCounts: { cat_0: counts[6], cat_1: counts[7], cat_2: counts[8] },
    inputs,
    dots,
    health
  };
}

/** The character inside a share link's #hash, checked and cleaned, or null. Throws on a broken link. */
export async function stateFromLink(hash, doc, setRows) {
  let state = null;
  if (hash.length > 4 * MAX_LINK_BYTES) throw new Error('Link too long');
  if (hash.startsWith('#v3~')) {
    state = unpackStateBinary(await inflateCapped(base79ToBytes(hash.substring(4))), doc, setRows);
  } else if (hash.startsWith('#v3u~')) {
    state = unpackStateBinary(base79ToBytes(hash.substring(5)), doc, setRows);
  } else if (hash.startsWith('#v2~')) {
    let b64 = hash.substring(4).replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4) b64 += '=';
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    state = JSON.parse(new TextDecoder().decode(await inflateCapped(bytes)));
  } else if (hash.startsWith('#v1~')) {
    let b64 = hash.substring(4);
    while (b64.length % 4) b64 += '=';
    state = JSON.parse(decodeURIComponent(atob(b64)));
  }
  // Every link format gets the same checks as an imported file (dots, text, rows).
  return state ? sanitizeState(state) : null;
}
