// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// SUBTITLES: a long line is shown a piece at a time, so there are never more than two short rows to read under a fight or a
// face. The words are never changed: a line breaks at the end of a sentence, or at a comma if a sentence is long.
// The voice strip in play (game/story.js) and the story scenes (game/cutscene.js) both read their lines through here.

export const SUB = { max: 92, least: 14 };   // characters: the most in one piece · no piece shorter than this

const cuts = (t, re) => { const out = []; let m; re.lastIndex = 0; while ((m = re.exec(t))) out.push(m.index + m[0].length); return out.filter(i => i >= SUB.least && t.length - i >= SUB.least); };
export function splitSay(text, max = SUB.max){
  const t = String(text || '').trim();
  if (t.length <= max) return [t];
  const mid = t.length / 2;
  let at = cuts(t, /[.!?…]["'”’)]*\s+/g);
  // a sentence's end far from the middle leaves one piece too long: a clause's end nearer to it reads better
  if (!at.some(i => Math.max(i, t.length - i) <= max)) at = at.length && t.length > max * 2 ? at : [...at, ...cuts(t, /[,;:]\s+/g)];
  if (!at.length) at = cuts(t, /\s+(?=(and|but|or|because|before|until|while|when|that|who|which|so|then|to|for|with)\s)/gi);
  if (!at.length) at = cuts(t, /\s+/g);
  if (!at.length) return [t];
  const i = at.reduce((a, b) => Math.abs(b - mid) < Math.abs(a - mid) ? b : a);
  return [...splitSay(t.slice(0, i), max), ...splitSay(t.slice(i), max)];
}
// how wide to let a piece run, so its plate hugs two even rows and not the empty space beside them ('' for a single row)
export const rowsWide = (t) => t.length > 46 ? (t.length * 0.25 + 1).toFixed(1) + 'em' : '';
// which piece is up, `k` (0..1) of the way through the line's time: each has its share by length
export function pieceAt(parts, k){
  const all = parts.reduce((n, p) => n + p.length + 12, 0);
  let to = 0;
  for (let i = 0; i < parts.length - 1; i++) if (k * all < (to += parts[i].length + 12)) return i;
  return parts.length - 1;
}
