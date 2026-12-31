// d10.js: one fair ten-sided die, by itself, so that a page can roll without loading the rules.
/** One d10 (1–10), cryptographically random where available. */
export function rollD10() {
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const arr = new Uint32Array(1);
    crypto.getRandomValues(arr);
    return (arr[0] % 10) + 1;
  }
  return Math.floor(Math.random() * 10) + 1;
}
