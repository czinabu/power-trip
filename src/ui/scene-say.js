// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHERE A STORY SCENE'S WORDS GO (Settings, STORY CAPTIONS): 'speaker', beside the head of whoever says them (beside the
// wrist for a voice on the comlink), or 'bottom', in the lower black bar. The lower bar is still where they go when the speaker is out of
// the picture, or nowhere beside them is free. game/cutscene.js and game/say-place.js hand over, once a frame, where everyone is on screen; this
// picks a clear spot as a shot begins and then holds it, so the words sit still to be read.
//
//   sayPlacer(box, '.its words')   a box that can be placed: call it once a frame with S, dt. S: { at, faces, frame, key, cut, avoid, wait }, all in px:
//     at      { x, y, r } the head (or wrist) the words belong to, null if it isn't in the picture
//     to      -1 or 1: which side of them whoever they are talking to is on, where the words would rather go (0: no matter)
//     from    -1 or 1 while the lens is on somebody hearing them out: which side of the picture they are off to
//     faces   [{ x, y, r, own }] everyone's head: never covered. The body under each is only kept clear of if it can be
//     frame   [top, bottom] of the picture · avoid(): rects already taken (the title) · key: changes with every line
//     cut     the picture just changed · wait: the lens is still coming round to the speaker (a scene without cuts)
import { G } from '../state.js';
import { choiceRow } from './choice-row.js';

choiceRow({ key: 'saySpot', save: 'sw_sayspot', choices: ['speaker', 'bottom'], dflt: 'speaker', id: 'sayspot' });
export const bySpeaker = () => G.saySpot === 'speaker';

export const SAY = {
  max: 64,                  // characters in one piece: three short rows beside a face, where the bar holds two long ones
  wide: [15, 12, 9.5],      // em: the widths a piece is tried at, widest first
  gap: [1.35, 0.9],          // from the middle of the head to the words: head sizes, and em on top
  rise: [0, -0.7, 0.8, -1.5, 1.6],   // head sizes up (-) or down the words may move to find room
  edge: 0.025,              // of the screen's width kept free at the sides
  slack: 0.16, lag: 0.3,    // head sizes a head may sway before the words follow · s they take to catch up
  wait: 0.9,                // s the words hold back for a lens still coming round
};
const over = (a, b) => Math.max(0, Math.min(a.r, b.r) - Math.max(a.l, b.l)) * Math.max(0, Math.min(a.b, b.b) - Math.max(a.t, b.t));
const headBox = (f, k = 1) => ({ l: f.x - f.r * k, r: f.x + f.r * k, t: f.y - f.r * 1.25 * k, b: f.y + f.r * 1.2 * k });
const bodyBox = (f, bottom) => ({ l: f.x - f.r * 1.9, r: f.x + f.r * 1.9, t: f.y + f.r * 1.2, b: bottom });

// how good a spot is (lower is better), null if a face or the edge of the picture rules it out
let taken = [];   // (S.avoid(), read as a spot is looked for)
function rate(box, S, em){
  const W = innerWidth, e = W * SAY.edge;
  if (box.l < e || box.r > W - e || box.t < S.frame[0] + em * 0.4 || box.b > S.frame[1] - em * 0.4) return null;
  if (S.faces.some(f => over(box, headBox(f, 1.08)) > 0) || taken.some(a => over(box, a) > 0)) return null;
  const area = (box.r - box.l) * (box.b - box.t) || 1;
  return S.faces.reduce((n, f) => n + over(box, bodyBox(f, S.frame[1])) / area * (f.own ? 0.5 : 2), 0);
}
function boxAt(S, side, rise, w, h, em){
  const { x, y, r } = S.at, off = r * SAY.gap[0] + em * SAY.gap[1], cy = y + rise * r;
  return side > 0 ? { l: x + off, r: x + off + w, t: cy - h / 2, b: cy + h / 2 } : { l: x - off - w, r: x - off, t: cy - h / 2, b: cy + h / 2 };
}
function solve(el, say, S, last){
  const em = parseFloat(getComputedStyle(el).fontSize) || 20, mid = innerWidth / 2;
  let best = null;
  SAY.wide.forEach((wide, i) => {
    say.style.maxWidth = wide + 'em';
    const w = el.offsetWidth, h = el.offsetHeight;
    for (const side of [1, -1]) for (const rise of SAY.rise){
      const box = boxAt(S, side, rise, w, h, em), n = rate(box, S, em);
      if (n === null) continue;
      // (toward the middle of the picture if it's a toss-up, level with the mouth, in front of them and not behind, and on the side the last words were)
      const cost = n + Math.abs(rise) * 0.16 + i * 0.12 + Math.abs((box.l + box.r) / 2 - mid) / innerWidth * 0.35 + (last && last.side !== side ? 0.06 : 0) + (S.to && S.to !== side ? 0.3 : 0);
      if (!best || cost < best.cost) best = { cost, side, rise, wide, w, h, em };
    }
  });
  return best;
}
// the lens is on somebody listening: the words come in from the side the speaker stands on, level with the face on show
function solveSide(el, say, S){
  const em = parseFloat(getComputedStyle(el).fontSize) || 20, W = innerWidth, tall = S.frame[1] - S.frame[0];
  if (!S.from) return null;
  // (a hand or a belt and no face at all: where a face would be)
  const f = S.faces.filter(f => !f.own && f.y > S.frame[0] && f.y < S.frame[1]).sort((a, b) => b.r - a.r)[0] || { y: S.frame[0] + tall * 0.34, r: tall * 0.1 };
  let best = null;
  SAY.wide.forEach((wide, i) => {
    say.style.maxWidth = wide + 'em';
    const w = el.offsetWidth, h = el.offsetHeight, l = S.from > 0 ? W * (1 - SAY.edge * 2) - w : W * SAY.edge * 2;
    for (const rise of SAY.rise){
      const t = f.y + rise * f.r - h / 2, box = { l, r: l + w, t, b: t + h }, n = rate(box, { ...S, faces: S.faces.map(o => ({ ...o, own: true })) }, em);
      if (n === null) continue;
      const cost = n * 0.4 + Math.abs(rise) * 0.16 + i * 0.12;
      if (!best || cost < best.cost) best = { cost, side: -S.from, rise, wide, w, h, em, still: box };
    }
  });
  return best;
}
export function sayPlacer(el, words){
  const say = el.querySelector(words);
  let P = { key: null, spot: null, box: null, x: 0, y: 0, r: 0, t: 0, bad: 0 };
  return function place(S, dt){
    if (!bySpeaker() || !S.key){ if (P.key !== null){ el.classList.remove('near', 'hold'); el.style.translate = ''; if (S.rows) S.rows(); P = { ...P, key: null, spot: null }; } return; }
    const fresh = P.key !== S.key; P.t = fresh ? 0 : P.t + dt;
    if (fresh){ P.key = S.key; P.wait = !!S.wait; }
    // (a head another one has swung in front of, or words drifted onto a face: a new spot, once it has lasted)
    let lost = false;
    if (P.spot && P.box && !fresh && !S.cut){
      const b = { l: P.box.l, r: P.box.r, t: P.box.t, b: P.box.b };
      P.bad = S.faces.some(f => over(b, headBox(f, 0.95)) > 0) ? P.bad + dt : 0; lost = P.bad > 0.25;
    }
    if (P.wait && !S.at && P.t < SAY.wait){ el.classList.add('hold'); P.late = true; return; }   // (the lens is on its way)
    if (fresh || S.cut || lost || P.late){
      el.classList.add('near'); taken = S.avoid ? S.avoid() : [];
      const was = lost && !S.faces.some(f => over(P.box, headBox(f, 0.75)) > 0) ? P.spot : null, spot = (S.at ? solve(el, say, S, P.spot) : solveSide(el, say, S)) || was;   // (nowhere better: they stay put, unless a face is really covered)
      if (was && spot === was){ say.style.maxWidth = was.wide + 'em'; P.bad = -2; return; }
      P.spot = spot || null; P.late = false; P.bad = 0; P.wait = false;
      el.classList.toggle('near', !!spot);
      if (el.classList.contains('hold')) el.classList.remove('hold');
      if (!spot){ el.style.translate = ''; return S.rows && S.rows(); }
      say.style.maxWidth = spot.wide + 'em';
      if (S.at){ P.x = S.at.x; P.y = S.at.y; P.r = S.at.r; }
      if (!fresh){ el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); }
    }
    if (!P.spot) return;
    if (P.spot.still){ P.box = P.spot.still; el.style.translate = P.box.l.toFixed(1) + 'px ' + P.box.t.toFixed(1) + 'px'; return; }
    // the words keep still while a head nods, and follow a lens that moves
    if (S.at){
      const k = 1 - Math.exp(-dt / SAY.lag), give = S.at.r * SAY.slack, dx = S.at.x - P.x, dy = S.at.y - P.y, d = Math.hypot(dx, dy);
      if (d > give){ const go = (d - give) / d * k; P.x += dx * go; P.y += dy * go; }
      P.r += (S.at.r - P.r) * k;
    }
    const q = P.spot, b = boxAt({ at: { x: P.x, y: P.y, r: P.r } }, q.side, q.rise, q.w, q.h, q.em), e = innerWidth * SAY.edge;
    const x = Math.max(e, Math.min(innerWidth - e - q.w, b.l)), y = Math.max(S.frame[0] + 6, Math.min(S.frame[1] - 6 - q.h, b.t));
    P.box = { l: x, r: x + q.w, t: y, b: y + q.h };
    el.style.translate = x.toFixed(1) + 'px ' + y.toFixed(1) + 'px';
  };
}
