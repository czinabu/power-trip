// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// ACTING: a hero, or anyone built like one, saying a line or hearing one in a cutscene. The line's feeling
// (data/feelings.js) goes on the face and into the way the head, the chest and the shoulders are held; its words
// (anim/speech.js) move the mouth, and where their weight falls the head drops and the hands land. A helmet hides the
// face, so whoever wears one says all of it with the body, and says it bigger.
//
//   takeLine(target, o)   a line starts: it says it, or hears it (game/cutscene.js, for everyone on set)
//   endLine(target)       nobody is talking: the face and the body come back to rest
//   restAs(target, feel, by)   how it feels with nobody talking, and through a line that leaves it cold (null: at ease)
//   stepActing            each frame, before the face is drawn (model/life.js express reads target.acting)
//   actOff / actOn        the body's share, laid over the finished pose and taken off again before the next one is worked
//                         out, so no pose ever builds on it (player/animation.js, game/cast.js)
// The state is the target's own field, so a hero the game plays (player/stand-in.js) acts with it like yours.

import { FEELINGS, HEARD, HEARD_BY, feelingOf } from '../../data/feelings.js';
import { speech, mouthAt, weightAt, beatNo } from './speech.js';

const FACE = 1.3;      // the lens stands well back, so a face is played this much bigger than life
const HELMET = 1.45;     // how much bigger a helmeted one plays it
const KEYS = ['brow', 'tilt', 'knit', 'lid', 'low', 'smile', 'side', 'wide', 'press', 'jaw', 'nod', 'roll', 'chest', 'lift', 'turn', 'tremor'];
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

/* what the hands do, a new one as the weight moves on: each arm's shoulder [x, y, z] and elbow (the right arm's; the
   left's is its mirror), which the arm goes to from wherever it is, at its side or on a gun's fore end. -x lifts it forward, +z takes it out from the side */
const HANDS = [
  { R: [-0.5, 0.2, 0.12, -1.45] },                                   // a palm held out
  { R: [-0.35, 0.5, 0.04, -1.65], L: [-0.15, 0.1, 0.05, -0.5] },     // a hand in to the chest
  { R: [-0.4, 0, 0.13, -1.35], L: [-0.4, 0, 0.13, -1.35] },          // both opened out
  { L: [-0.5, 0.2, 0.12, -1.45] },                                   // the other one
  { R: [-0.75, 0.1, 0.08, -0.95] },                                   // reaching toward them
];
// a voice on the comlink: the left wrist brought up under the chin (o.comm). Any higher and the hand covers the face
const COMLINK = { L: [-0.7, 0.55, 0, -1.8] };
// (with a gun in the right hand: what the left one can say alone, up and outside a long barrel)
const OFF_HAND = [{ L: [-0.3, -0.35, 0.12, -2] }, { L: [-0.5, -0.25, 0.12, -1.8] }, { L: [-0.3, -0.55, 0.14, -1.8] }];
const rest = () => ({ R: [0, 0, 0, 0, 0], L: [0, 0, 0, 0, 0] });   // (the last: how far the arm has gone to it)
const fresh = () => ({ on: false, talk: 0, S: null, t: 0, feel: 'calm', by: 1, E: Object.fromEntries(KEYS.map(k => [k, 0])), m: [0, 0, 0, 0, 0], w: 0, hand: 1, beat: 1,
  gaze: { x: 0, y: 0 }, look: { x: 0, y: 0, t: 0 }, arms: rest(), seed: Math.random() * 100, idle: true, open: 0 });

/* o: { who, say, room (s), speaking, comm (heard on the comlink), foe (whoever says it is one), slot: the line's own key, so the next shot under the same
   words carries on with them } */
export function takeLine(target, o){
  const A = target.acting || (target.acting = fresh()), key = (o.speaking ? '1' : '0') + (o.who || '') + '|' + o.say;
  if (A.on && A.key === key) return;
  const said = feelingOf(o.who, o.say);
  A.feel = o.speaking ? said : (HEARD[said] || HEARD.calm)[o.foe ? 1 : 0];
  A.by = o.speaking ? 1 : HEARD_BY;
  A.S = speech(o.say, o.room, FEELINGS[said].slow || 1); A.t = 0;
  Object.assign(A, { on: true, key, speaking: !!o.speaking, comm: !!o.comm && !o.speaking, idle: false });
}
export function endLine(target){
  const A = target.acting;
  if (A){ A.on = false; A.S = null; A.key = ''; A.speaking = false; }
}

export function restAs(target, feel, by = 1){
  const A = target.acting || (feel ? target.acting = fresh() : null);
  if (!A) return;
  A.rest = feel; A.restBy = by; if (feel) A.idle = false;
}

export function stepActing(target, dt){
  const A = target.acting;
  if (!A || A.idle || !(dt > 0)) return;
  const own = !!A.rest && !(A.on && A.feel !== 'calm'), feel = own ? A.rest : A.on ? A.feel : 'calm', by = own ? A.restBy : A.by;
  const F = FEELINGS[feel] || FEELINGS.calm, k = 1 - Math.exp(-dt * (feel === 'shocked' || feel === 'afraid' ? 9 : 5));
  let live = A.on || !!A.rest;
  for (const n of KEYS){ A.E[n] += ((F[n] || 0) * by * (KEYS.indexOf(n) < 7 ? FACE : 1) - A.E[n]) * k; if (Math.abs(A.E[n]) > 1e-3) live = true; }
  A.t += dt;
  let talk = 0; A.w = 0;
  if (A.S && A.speaking){ talk = mouthAt(A.S, A.t, A.m); A.w = weightAt(A.S, A.t) * (F.beat || 1); }
  else { for (let i = 0; i < 5; i++) A.m[i] *= Math.exp(-dt * 14);
    // (whoever listens takes each full stop in with a small nod)
    if (A.S) A.w = weightAt(A.S, A.t - 0.35) * 0.35; }
  if (!talk) for (let i = 0; i < 5; i++) A.m[i] *= Math.exp(-dt * 14);
  A.talk += (talk - A.talk) * Math.min(1, dt * 7);
  if (A.talk > 0.01) live = true;
  // the eyes: on whoever it is, with a small move every second or so, and away now and then while finding the words
  const G = A.look;
  if ((G.t -= dt) <= 0){
    const away = A.speaking && Math.random() < 0.22 || A.feel === 'sad' && Math.random() < 0.4;
    G.x = (Math.random() - 0.5) * (away ? 0.5 : 0.09); G.y = away ? 0.1 + Math.random() * 0.12 : (Math.random() - 0.5) * 0.06;
    G.t = away ? 0.4 + Math.random() * 0.5 : 0.5 + Math.random() * 1.8;
    if (!A.on) G.x = G.y = 0;
  }
  const s = Math.min(1, dt * 28);
  A.gaze.x += (G.x - A.gaze.x) * s; A.gaze.y += (G.y - A.gaze.y) * s;
  // the hands
  const H = A.offHand ? OFF_HAND : HANDS;
  const g = A.on && A.comm ? COMLINK : A.S && A.speaking && talk && !(A.offHand && (F.hand ?? 0.75) < 0.5) ? H[(Math.floor(beatNo(A.S, A.t) / 3) + Math.floor(A.seed)) % H.length] : null, size = g === COMLINK ? 1 : Math.max(A.offHand ? 0.8 : 0.3, F.hand ?? 0.75) * (0.8 + 0.2 * Math.min(1, A.w)), h = 1 - Math.exp(-dt * (g ? 5.5 : 3.5));
  A.open = 0;
  for (const side of ['R', 'L']){ const to = g && g[side]; const a = A.arms[side];
    if (to) for (let i = 0; i < 4; i++) a[i] += (to[i] * size - a[i]) * (a[4] < 0.05 ? 1 : h);
    a[4] += ((to ? 1 : 0) - a[4]) * h; if (a[4] > 1e-3) live = true; else a[4] = 0;
    A.open = Math.max(A.open, a[4]); }
  if (!live && !A.on) A.idle = true;
}

/* ---------- the body ---------- */
const laid = new WeakMap();
const JOINTS = R => [R.head.rotation, R.chest.rotation, R.torso.rotation, R.armR.sh.rotation, R.armR.el.rotation, R.armL.sh.rotation, R.armL.el.rotation];
export function actOff(R){
  const L = laid.get(R);
  if (!L || !L.on) return;
  JOINTS(R).forEach((r, i) => { r.x -= L.v[i * 3]; r.y -= L.v[i * 3 + 1]; r.z -= L.v[i * 3 + 2]; });
  R.armR.sh.position.y -= L.up; R.armL.sh.position.y -= L.up;
  L.on = false;
}
/* helmet: his face is covered · hands: { R, L } which hands are free to talk with (0..1) · held: a hand is on something in
   the world (0..1), so the trunk that carries it stays where it was and only the head acts */
export function actOn(R, target, { helmet = false, hands = { R: 0, L: 0 }, held = 0 } = {}){
  const A = target.acting;
  if (!A || A.idle) return;
  let L = laid.get(R); if (!L) laid.set(R, L = { v: new Float32Array(21), up: 0, on: false });
  if (L.on) actOff(R);
  A.offHand = !hands.R && !!hands.L;
  const E = A.E, w = Math.min(1.1, A.w), big = helmet ? HELMET : 1, t = A.t + A.seed, v = L.v, tk = A.talk;
  const shake = E.tremor * (Math.sin(t * 37) + Math.sin(t * 53)) * 0.005;
  // the head: how the feeling carries it, the drop on each weighty word, and a drift so it is never held still
  v[0] = (E.nod * 1.25 + w * 0.16 + tk * Math.sin(t * 2.3) * 0.03) * big + shake;
  v[1] = (E.turn * 1.4 + (tk * 0.09 + 0.02) * Math.sin(t * 1.15)) * big;
  v[2] = (E.roll * (Math.floor(A.seed) % 2 ? 1 : -1) + tk * Math.sin(t * 0.9 + 1) * 0.045) * big;
  v[3] = (E.chest * 1.4 + w * 0.045) * big; v[4] = tk * Math.sin(t * 0.8) * 0.06 * big; v[5] = 0;
  v[6] = E.chest * 0.4 * big; v[7] = 0; v[8] = 0;
  for (const i of [3, 4, 6]) v[i] *= 1 - held;
  for (const [side, i, m] of [['R', 9, 1], ['L', 15, -1]]){
    const a = A.arms[side], n = a[4] * hands[side], g = R['arm' + side], s = g.sh.rotation, e = g.el.rotation;
    v[i] = (a[0] - s.x) * n; v[i + 1] = (a[1] * -m - s.y) * n; v[i + 2] = (a[2] * m - s.z) * n;
    v[i + 3] = (a[3] - e.x) * n; v[i + 4] = -e.y * n; v[i + 5] = -e.z * n;
  }
  L.up = clamp(E.lift * 0.022 + w * 0.006, -0.014, 0.03) * (helmet ? 1.4 : 1) * (1 - held);
  JOINTS(R).forEach((r, i) => { r.x += v[i * 3]; r.y += v[i * 3 + 1]; r.z += v[i * 3 + 2]; });
  R.armR.sh.position.y += L.up; R.armL.sh.position.y += L.up;
  L.on = true;
  // (the eyes stay on whoever it is while the head moves about them)
  A.turned = v[1]; A.tipped = v[0];
}
export const eyesOf = A => ({ x: clamp(A.gaze.x - (A.turned || 0) * 0.7, -0.45, 0.45), y: clamp(A.gaze.y - (A.tipped || 0) * 0.6, -0.25, 0.25) });

/* what a partner's browser needs to draw this face (net/pose.js), or null with nothing on it */
export function readFace(target){
  const A = target.acting, F = target.face;
  if (!A || A.idle || !F) return null;
  const r = v => Math.round(v * 100) / 100, g = eyesOf(A);
  return [...A.m.map(r), r(g.x), r(g.y), ...KEYS.slice(0, 10).map(k => r(A.E[k]))];
}
/* ...and the partner's puppet wearing it. No numbers: the face comes back to rest */
export function wearFace(target, a, dt){
  const A = target.acting;
  const ok = Array.isArray(a) && a.length === 17 && a.every(Number.isFinite);
  if (!ok && (!A || A.idle)) return;
  const B = A || (target.acting = fresh()), k = Math.min(1, dt * 18), v = (i, lim) => ok ? clamp(a[i], -lim, lim) : 0;
  let left = 0;
  for (let i = 0; i < 5; i++){ B.m[i] += (v(i, 1.2) - B.m[i]) * k; left = Math.max(left, Math.abs(B.m[i])); }
  B.gaze.x += (v(5, 0.5) - B.gaze.x) * k; B.gaze.y += (v(6, 0.3) - B.gaze.y) * k; B.turned = B.tipped = 0;
  for (let i = 0; i < 10; i++){ B.E[KEYS[i]] += (v(7 + i, 1.2) - B.E[KEYS[i]]) * k; left = Math.max(left, Math.abs(B.E[KEYS[i]])); }
  B.idle = !ok && left < 1e-3;
}
