/**
 * sense.js: whether something typed is an answer or only fills the box. No DOM.
 * It is deliberately kind: any real word in any script passes. "4", "idk?" and "asdf" do not.
 */
const NOT_AN_ANSWER = /^(i ?d ?k|i do ?n.?t know|dunno|dont know|no idea|not sure|unsure|what|huh|hm+|um+|uh+|eh+|meh|lol|lmao|ha(ha)+|none|nothing|nope|null|n ?a|tb[adc]|todo|to do|later|whatever|anything|something|random|blah( blah)*|bla|test(ing)?|abc(d|de)?|foo|bar|foobar|placeholder|lorem.*|x+|gak tau|ga tau|tidak tahu|nggak tahu|entah|belum)$/i;
const KEYS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];

/** `least`: letters needed. A name may have two, everything else three. */
export function sensible(value, least = 3) {
  const s = String(value || '').trim(), letters = s.replace(/[^\p{L}]/gu, '');
  if (/[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/u.test(letters)) return true; // one sign can be a whole word
  if (letters.length < least) return false;
  const bare = s.toLowerCase().replace(/[^\p{L}\s]/gu, '').trim();
  if (NOT_AN_ANSWER.test(bare)) return false;
  const one = letters.toLowerCase();
  if (new Set(one).size === 1) return false;
  if (/^[a-z]+$/.test(one)) {
    if (!/[aeiouy]/.test(one) && one.length > 3) return false;
    if (KEYS.some(k => { const r = [...k].reverse().join(''); return one.length > 3 && (k.includes(one.slice(0, 4)) || r.includes(one.slice(0, 4))); })) return false;
  }
  return true;
}
