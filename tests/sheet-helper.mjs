// Empty sheets and their traits, read from index.html the way the page does.
import fs from 'node:fs';
import { startingDots } from '../assets/js/identity.js';

export const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
export function blank(sp) {
  const at = html.indexOf(`id="splat-${sp}"`), end = html.indexOf('class="splat-container"', at + 80), part = html.slice(at, end < 0 ? undefined : end);
  const st = { splat: sp, inputs: {}, dots: {}, dynCounts: {} };
  for (const m of part.matchAll(new RegExp(`data-id="(${sp}_[^"]+)"`, 'g'))) st.dots[m[1]] = /_attr_/.test(m[1]) ? 1 : 0;
  for (const m of part.matchAll(new RegExp(`id="(${sp}_[a-z0-9_]+)"`, 'g'))) if (!/_tbody|_blk/.test(m[1])) st.inputs[m[1]] = '';
  Object.assign(st.dots, startingDots(st));
  return st;
}
const title = (s) => s.replace(/_/g, ' ').replace(/\b[a-z]/g, x => x.toUpperCase());
export const traitsOf = (st) => Object.keys(st.dots).filter(k => /_(attr|abi|adv|custom_abi)_|_dots$/.test(k) && !(/_(adv|custom_abi)_\d_\d+_dots$/.test(k) && !st.inputs[k.replace(/_dots$/, '_name')])).map(id => ({ id, val: st.dots[id], name: st.inputs[id.replace(/_dots$/, '_name')] || title(id.replace(/^.*_(abi|adv|attr)_(\d_)?/, '').replace(/_dots$/, '')) }));
