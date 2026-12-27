// Earlier versions of each character. One is kept when you come back to a sheet after a break,
// so every play session can be returned to. This device only; portraits are left out to save space.

const KEY = 'wod_sheet_history_v1';
export const GAP_MS = 3 * 60 * 60 * 1000; // a break this long starts a new session
export const KEEP = 12;
const MAX_CHARS = 1500000;

const slim = (state) => {
  const s = structuredClone(state);
  for (const k of Object.keys(s.inputs || {})) if (k.endsWith('_portrait_url') && s.inputs[k].length > 500) delete s.inputs[k];
  return s;
};

/** Adds a version and drops the oldest ones until the whole store fits. Pure. */
export function withVersion(all, id, state, at, label = '') {
  const next = { ...all, [id]: [{ at, label, state: slim(state) }, ...(all[id] || [])].slice(0, KEEP) };
  while (JSON.stringify(next).length > MAX_CHARS) {
    const oldest = Object.entries(next).filter(([, v]) => v.length > 1).sort((a, b) => a[1].at(-1).at - b[1].at(-1).at)[0];
    if (!oldest) break;
    oldest[1].pop();
  }
  return next;
}

/** True when the version about to be overwritten belongs to an earlier session. */
export const isNewSession = (list, savedAt, now) => Boolean(savedAt) && now - savedAt >= GAP_MS && !(list || []).some(v => v.at === savedAt);

const read = () => { try { const v = JSON.parse(localStorage.getItem(KEY) || '{}'); return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; } };
const write = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); return true; } catch (e) { return false; } };

export const versionsOf = (id) => (Array.isArray(read()[id]) ? read()[id] : []);

/** Called just before a save replaces `slot.state`. */
export function noteSave(slot, now = Date.now()) {
  if (!slot?.state) return;
  const all = read();
  if (isNewSession(all[slot.id], slot.updatedAt, now)) write(withVersion(all, slot.id, slot.state, slot.updatedAt));
}
export const keepVersion = (id, state, label) => write(withVersion(read(), id, state, Date.now(), label));
export function pruneVersions(ids) {
  const all = read();
  const gone = Object.keys(all).filter(id => !ids.includes(id));
  if (!gone.length) return;
  gone.forEach(id => delete all[id]);
  write(all);
}
