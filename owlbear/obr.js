/**
 * obr.js: the part of the Owlbear Rodeo SDK (@owlbear-rodeo/sdk 3.1.0) that this extension uses, as one file.
 * Message names and shapes are the SDK's own. Left out: scenes, items, tools and builders. Its three small
 * libraries (events, uuid, js-base64) are replaced by what every browser has.
 *
 * MIT License. Copyright (c) Owlbear Rodeo
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated
 * documentation files (the "Software"), to deal in the Software without restriction, including without limitation
 * the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and
 * to permit persons to whom the Software is furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all copies or substantial portions of
 * the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO
 * THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF
 * CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS
 * IN THE SOFTWARE.
 */

/**
 * The address says where Owlbear is, and anyone can write an address. So only Owlbear Rodeo itself is believed, or
 * this same computer when the site runs there for testing. Keep in step with frame-ancestors in vercel.json.
 */
export function isOwlbear(origin, here = globalThis.location?.hostname) {
  if (/^https:\/\/([a-z0-9-]+\.)*owlbear\.rodeo$/.test(origin)) return true;
  return ['localhost', '127.0.0.1'].includes(here) && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
}

/** Owlbear says who it is in ?obrref=: base64 of "origin room". */
export function readRef(search) {
  const none = { origin: '', roomId: '' };
  const ref = new URLSearchParams(search).get('obrref');
  if (!ref) return none;
  try {
    const plain = atob(ref.replace(/ /g, '+').replace(/-/g, '+').replace(/_/g, '/'));
    const parts = new TextDecoder().decode(Uint8Array.from(plain, c => c.charCodeAt(0))).split(' ');
    return parts.length === 2 && isOwlbear(parts[0]) ? { origin: parts[0], roomId: parts[1] } : none;
  } catch (e) { return none; }
}

const { origin, roomId } = readRef(location.search);
const heard = new Map(); // message id -> Set of listeners
const on = (id, fn) => { if (!heard.has(id)) heard.set(id, new Set()); heard.get(id).add(fn); };
const off = (id, fn) => { const s = heard.get(id); s?.delete(fn); if (s && !s.size) heard.delete(id); };
let ready = false, ref = null, userId = null;

addEventListener('message', (event) => {
  const m = event.data;
  if (!origin || parent === window || event.source !== parent || event.origin !== origin || !m || typeof m.id !== 'string') return;
  if (m.id === 'OBR_READY') { ready = true; ref = m.data.ref; userId = m.data.userId; }
  [...(heard.get(m.id) || [])].forEach(fn => fn(m.data));
});

function send(id, data, nonce) {
  if (!ref) throw Error('Unable to send message: not ready');
  parent.postMessage({ id, data, ref, nonce }, origin);
}
function ask(id, data = {}, timeout = 5000) {
  const nonce = `_${crypto.randomUUID()}`;
  return new Promise((resolve, reject) => {
    let timer = 0;
    const done = (fn) => (value) => { clearTimeout(timer); off(`${id}_RESPONSE${nonce}`, yes); off(`${id}_ERROR${nonce}`, no); fn(value); };
    const yes = done(resolve), no = done(reject);
    on(`${id}_RESPONSE${nonce}`, yes);
    on(`${id}_ERROR${nonce}`, no);
    timer = setTimeout(() => no(new Error(`Message ${id} took longer than ${timeout}ms to get a result`)), timeout);
    try { send(id, data, nonce); } catch (e) { no(e); }
  });
}
function follow(subscribe, unsubscribe, event, pick, fn, data = {}) {
  const got = (d) => fn(pick(d));
  send(subscribe, data);
  on(event, got);
  return () => { send(unsubscribe, data); off(event, got); };
}
const full = (o) => ({ ...o, url: o.url.startsWith('http') ? o.url : `${location.origin}${o.url}` });

export default {
  /** True when the page was opened by Owlbear Rodeo. */
  isAvailable: Boolean(origin),
  onReady: (fn) => { if (ready) fn(); else { const once = () => { off('OBR_READY', once); fn(); }; on('OBR_READY', once); } },
  room: {
    id: roomId,
    getMetadata: async () => (await ask('OBR_ROOM_GET_METADATA')).metadata,
    setMetadata: async (update) => { await ask('OBR_ROOM_SET_METADATA', { update }); },
    onMetadataChange: (fn) => follow('OBR_ROOM_METADATA_SUBSCRIBE', 'OBR_METADATA_ROOM_UNSUBSCRIBE', 'OBR_ROOM_METADATA_EVENT_CHANGE', d => d.metadata, fn)
  },
  player: {
    get id() { return userId; },
    getName: async () => (await ask('OBR_PLAYER_GET_NAME')).name,
    getColor: async () => (await ask('OBR_PLAYER_GET_COLOR')).color,
    getRole: async () => (await ask('OBR_PLAYER_GET_ROLE')).role,
    getConnectionId: async () => (await ask('OBR_PLAYER_GET_CONNECTION_ID')).connectionId,
    setMetadata: async (update) => { await ask('OBR_PLAYER_SET_METADATA', { update }); },
    onChange: (fn) => follow('OBR_PLAYER_SUBSCRIBE', 'OBR_PLAYER_UNSUBSCRIBE', 'OBR_PLAYER_EVENT_CHANGE', d => d.player, fn)
  },
  party: {
    /** Everyone else in the room. */
    getPlayers: async () => (await ask('OBR_PARTY_GET_PLAYERS')).players,
    onChange: (fn) => follow('OBR_PARTY_SUBSCRIBE', 'OBR_PARTY_UNSUBSCRIBE', 'OBR_PARTY_EVENT_CHANGE', d => d.players, fn)
  },
  theme: {
    getTheme: async () => (await ask('OBR_THEME_GET_THEME')).theme,
    onChange: (fn) => follow('OBR_THEME_SUBSCRIBE', 'OBR_THEME_UNSUBSCRIBE', 'OBR_THEME_EVENT_CHANGE', d => d.theme, fn)
  },
  popover: {
    open: async (popover) => { await ask('OBR_POPOVER_OPEN', full(popover)); },
    close: async (id) => { await ask('OBR_POPOVER_CLOSE', { id }); },
    setWidth: async (id, width) => { await ask('OBR_POPOVER_SET_WIDTH', { id, width }); },
    setHeight: async (id, height) => { await ask('OBR_POPOVER_SET_HEIGHT', { id, height }); }
  },
  action: {
    open: async () => { await ask('OBR_ACTION_OPEN'); },
    setBadgeText: async (badgeText) => { await ask('OBR_ACTION_SET_BADGE_TEXT', { badgeText }); }
  },
  viewport: {
    getWidth: async () => (await ask('OBR_VIEWPORT_GET_WIDTH')).width,
    getHeight: async () => (await ask('OBR_VIEWPORT_GET_HEIGHT')).height
  },
  notification: { show: async (message, variant) => (await ask('OBR_NOTIFICATION_SHOW', { message, variant })).id },
  modal: {
    open: async (modal) => { await ask('OBR_MODAL_OPEN', full(modal)); },
    close: async (id) => { await ask('OBR_MODAL_CLOSE', { id }); }
  },
  broadcast: {
    /** destination: REMOTE is everyone else, LOCAL is this player's own pages, ALL is both. */
    sendMessage: async (channel, data, options) => { await ask('OBR_BROADCAST_SEND_MESSAGE', { channel, data, options }); },
    onMessage: (channel, fn) => follow('OBR_BROADCAST_SUBSCRIBE', 'OBR_BROADCAST_UNSUBSCRIBE', `OBR_BROADCAST_MESSAGE_${channel}`, d => d, fn, { channel })
  }
};
