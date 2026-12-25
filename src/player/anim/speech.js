// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A LINE AS A MOUTH SAYS IT: speech(text, room) turns words into mouth shapes in time (the vowels open it, an "oo" rounds
// it, an "ee" draws it back, m, b and p shut it, f and v bring the lip to the teeth) with a rest at every comma and full
// stop, and marks where the weight falls, for the head and the hands to land on. It fits the time the line is up (room,
// seconds) and stops when the words do. No sound is read: the game's lines are written ones.

const RATE = 14.5;   // characters a second, talking easily
//             open  wide  round press bite
const SHAPE = {
  a: [0.95, 0.15, 0, 0, 0], e: [0.55, 0.55, 0, 0, 0], i: [0.45, 0.6, 0, 0, 0], y: [0.3, 0.5, 0, 0, 0], o: [0.75, 0, 0.75, 0, 0], u: [0.4, 0, 0.9, 0, 0],
  w: [0.2, 0, 1, 0, 0], q: [0.2, 0, 0.9, 0, 0], m: [0, 0, 0, 1, 0], b: [0, 0, 0, 1, 0], p: [0, 0, 0, 1, 0], f: [0.12, 0.1, 0, 0, 1], v: [0.12, 0.1, 0, 0, 1],
  l: [0.35, 0.1, 0, 0, 0], r: [0.25, 0, 0.45, 0, 0], s: [0.1, 0.5, 0, 0, 0], z: [0.1, 0.5, 0, 0, 0], c: [0.15, 0.3, 0, 0, 0], t: [0.18, 0.25, 0, 0, 0], d: [0.2, 0.2, 0, 0, 0], n: [0.2, 0.2, 0, 0, 0],
  g: [0.3, 0.1, 0, 0, 0], k: [0.3, 0.1, 0, 0, 0], j: [0.2, 0, 0.5, 0, 0], h: [0.35, 0.1, 0, 0, 0], x: [0.15, 0.4, 0, 0, 0],
};
const REST = [0, 0, 0, 0, 0];
const SMALL = new Set(['a', 'an', 'the', 'of', 'to', 'and', 'or', 'in', 'on', 'it', 'is', 'was', 'be', 'for', 'that', 'this', 'with', 'you', 'he', 'she', 'we', 'they', 'i', 'him', 'her', 'his', 'as', 'at', 'by', 'but', 'so', 'if', 'are', 'were', 'had', 'has', 'have', 'its', 'my', 'your', 'our', 'from', 'then', 'did', 'do', 'will', 'would']);

export function speech(text, room = 99, pace = 1){
  const keys = [], beats = [], say = String(text || '');
  let t = 0.12;   // (a breath first)
  for (const m of say.matchAll(/([A-Za-z0-9'’-]+)([^A-Za-z0-9'’-]*)/g)){
    const word = m[1].toLowerCase(), after = m[2], t0 = t;
    let last = '';
    for (const c of word.replace(/\d/g, 'e')){
      const s = SHAPE[c];
      if (!s || c === last) continue;
      const vowel = 'aeiouy'.includes(c), run = vowel && 'aeiouy'.includes(last);   // (two vowels run into one)
      if (c === 'e' && word.length > 3 && t > t0 && m[1].toLowerCase().endsWith('e') && keys.length && word.lastIndexOf('e') === word.length - 1 && word.indexOf('e') === word.length - 1){ last = c; continue; }   // (a silent e)
      const d = (vowel ? run ? 0.045 : 0.105 : 0.055);
      keys.push([t + d * 0.45, s]); t += d; last = c;
    }
    const stop = /[.!?…]/.test(after), comma = /[,;:–—]/.test(after);
    if (!SMALL.has(word) && (word.length > 4 || stop || comma)) beats.push([t0 + 0.05, stop ? 1 : 0.65]);
    if (stop || comma){ keys.push([t + 0.07, REST]); t += stop ? 0.42 : 0.2; keys.push([t - 0.05, REST]); } else t += 0.025;
  }
  keys.push([t, REST]);
  // as long as it takes to say, but never past the line
  const want = Math.min(Math.max(0.6, room - 0.45), Math.max(say.length / RATE / pace, 0.35)), k = want / Math.max(0.2, t);
  // (weight falls no oftener than somebody can nod)
  const kept = []; for (const [at, w] of beats){ const a = at * k, p = kept[kept.length - 1]; if (!p || a - p[0] > 0.75) kept.push([a, w]); else if (w > p[1]){ p[0] = a; p[1] = w; } }
  return { keys: keys.map(([a, s]) => [a * k, s]), beats: kept, end: want, i: 0 };
}

/* the mouth at time t: into out [open, wide, round, press, bite], and how much is being said right now (0 or 1) */
export function mouthAt(S, t, out){
  const K = S.keys;
  if (t < (K[S.i] ? K[S.i][0] : 0)) S.i = 0;
  while (S.i + 1 < K.length && K[S.i + 1][0] <= t) S.i++;
  const a = t < K[0][0] ? [0, REST] : K[S.i], b = t < K[0][0] ? K[0] : K[S.i + 1] || a, d = b[0] - a[0];
  let k = d > 0 ? Math.min(1, Math.max(0, (t - a[0]) / d)) : 1; k = k * k * (3 - 2 * k);
  for (let j = 0; j < 5; j++) out[j] = a[1][j] + (b[1][j] - a[1][j]) * k;
  return t < S.end ? 1 : 0;
}
// the weight on the words at t: a quick fall into each beat and a slow way back out of it (0..1)
export function weightAt(S, t){
  let w = 0;
  for (const [at, k] of S.beats){ const d = t - at; if (d > -0.12 && d < 0.6) w = Math.max(w, k * (d < 0 ? 1 + d / 0.12 : (1 - d / 0.6) ** 2)); }
  return w;
}
// which beat the words have reached, for gestures that change from one to the next
export const beatNo = (S, t) => { let n = 0; for (const [at] of S.beats) if (at - 0.25 <= t) n++; return n; };
