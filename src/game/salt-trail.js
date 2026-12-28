// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* A TRAIL TO READ (a quest's `trail` step: game/zone-quests.js, data/zone-orvane.js). Somebody crossed the salt before you, and the crust
   keeps it. A loaded speeder cuts deep, an empty one hardly marks it: that is all there is to know, and nothing on the compass says it for
   you. The true trail is cut deep from one end to the other; the others leave it on the way, lighter, and end in nothing.
     · nobody is timed, and nothing is failed. Ride off it and the HUD says so; stay lost, and the compass shows where you were last on it
     · a light trail followed to its end says why it was the wrong one, and the compass has where they parted
     · it is cut a little at a time as somebody comes near, so it lies on the ground that is there
   Two players: each screen cuts its own copy of the same lines; anybody's riding counts, and the host says when it is done. */

/* AND TRAILS OF YOUR OWN, two more steps:
     · `wipe`: a trail like those, that leads to somebody's door. A brush goes behind your speeder, and what it is ridden along is gone
     · `lay`: a loaded sled goes behind it instead, and the way you take from one place to the other is remembered (laidPath), because that is
       the way the pirates will come (game/salt-crust.js). Any way will do; one that crosses itself loses the loop */
import { playerPos } from '../player/helpers.js';
import { layTrail, breakTrail, wipeTrail } from '../fx/trails.js';
import { groundAt } from '../world/collision.js';
import { comms } from './story.js';

export const TRAIL_TUNE = { every: 2.6, on: 12, off: 34, lost: 7, cut: 170, deep: 1, light: 0.55, end: 14, brush: 5.2, wiped: 0.93, half: 0.45, every2: 3, start: 13 };
const T = { step: null, lines: [], at: 0, off: 0, lastT: 0, told: null, back: null };

// the line, a point every so many metres, wandering a little as a rider does
function points(line){
  const out = []; let left = 0, s = 0;
  for (let i = 1; i < line.length; i++){
    const [ax, az] = line[i - 1], [bx, bz] = line[i], l = Math.hypot(bx - ax, bz - az), nx = (bz - az) / l, nz = -(bx - ax) / l;
    for (let d = left; d < l; d += TRAIL_TUNE.every){ const w = Math.sin(s * 0.045) * 1.6 + Math.sin(s * 0.017 + 1) * 2.2, k = Math.min(1, s / 20); out.push([ax + (bx - ax) * d / l + nx * w * k, az + (bz - az) * d / l + nz * w * k]); s += TRAIL_TUNE.every; }
    left = TRAIL_TUNE.every - (l - left) % TRAIL_TUNE.every;
  }
  return out;
}
export function startTrail(step){
  if (T.step === step) return; stopTrail(); T.step = step;
  T.lines = [{ p: points(step.line), k: TRAIL_TUNE.deep }, ...(step.others || []).map(o => ({ p: points(o.line), k: TRAIL_TUNE.light, says: o.says, from: o.line[0] }))].map((L, i) => ({ ...L, who: 'read' + i, cut: 0 }));
  T.at = 0; T.off = 0; T.back = null; T.told = new Set(); T.wipe = step.kind === 'wipe'; T.gone = new Set();
}
export function stopTrail(){ for (const L of T.lines) breakTrail(L.who); T.step = null; T.lines = []; T.back = null; }
/* once a frame, on every screen. H: every hero, where they stand. True: somebody has come to the end of it */
export function updateTrail(dt, H = [playerPos()]){
  if (!T.step) return false;
  const near = (p, r) => H.some(h => Math.hypot(h.x - p[0], h.z - p[1]) < r), K = TRAIL_TUNE;
  for (const L of T.lines) for (let i = 0; i < 14 && L.cut < L.p.length && near(L.p[L.cut], K.cut); i++, L.cut++){ const [x, z] = L.p[L.cut]; layTrail(L.who, x, groundAt(x, z, 8), z, L.k); }
  if (T.wipe) return wipe(T.lines[0], H);
  const P = T.lines[0].p; let on = 1e9;
  // (any way along it counts, but not a corner cut to the far end: a little further on than the last of it seen, at most)
  for (let i = Math.max(0, T.at - 40); i < Math.min(P.length, T.at + 60); i++) for (const h of H){ const d = Math.hypot(h.x - P[i][0], h.z - P[i][1]); if (d < on) on = d; if (d < K.on && i > T.at) T.at = i; }
  T.off = on; if (on < K.on){ T.lastT = 0; T.back = null; } else if (on > K.off && T.at > 0 && (T.lastT += dt) > K.lost && !T.back) T.back = P[T.at];
  T.lines.forEach((L, i) => { if (!i || T.told.has(i) || !near(L.p[L.p.length - 1], K.end)) return; T.told.add(i); T.back = L.from; T.lastT = 0; comms({ who: 'YOU', say: L.says }, { remote: true }); });
  return T.at >= P.length - 3;
}
// brushed out under whoever goes along it, on foot too: slow work, that way
function wipe(L, H){
  const K = TRAIL_TUNE; for (let i = 0; i < L.cut; i++) if (!T.gone.has(i) && H.some(h => Math.hypot(h.x - L.p[i][0], h.z - L.p[i][1]) < K.brush)){ T.gone.add(i); wipeTrail(L.who, L.p[i][0], L.p[i][1], 2.4); }
  return T.gone.size >= L.p.length * K.wiped;
}
export const wipedShare = () => T.wipe && T.step ? T.gone.size / T.lines[0].p.length : 0;
// the nearest of it still there to be read
function unwiped(){ const p = playerPos(); let b = null, bd = 1e9; T.lines[0].p.forEach((q, i) => { if (T.gone.has(i)) return; const d = Math.hypot(q[0] - p.x, q[1] - p.z); if (d < bd){ bd = d; b = q; } }); return b; }

/* ---------- laying one ---------- */
const Y = { step: null, who: null, path: [], out: false };
export function startLay(step){ if (Y.step === step) return; Object.assign(Y, { step, who: null, path: [], out: false }); }
export function stopLay(){ Y.step = null; }
export const laidPath = () => Y.path.slice();
// H: every hero as { x, z, ride }. The host's (or a solo hero's); a guest only watches where it starts. True: it has reached the end
export function updateLay(H){
  const s = Y.step; if (!s) return false; const d = (h, p) => Math.hypot(h.x - p[0], h.z - p[1]);
  if (!Y.out){ const i = H.findIndex(h => h.ride && d(h, s.from) < TRAIL_TUNE.start); if (i < 0) return false; Y.out = true; Y.who = i; Y.path = [s.from.slice()]; return false; }
  const h = H[Y.who] || H[0]; if (!h.ride) return false;
  const l = Y.path[Y.path.length - 1]; if (d(h, l) < TRAIL_TUNE.every2) return false;
  if (d(h, l) > 40){ Y.out = false; return false; }   // (carried off somewhere, a waystone or a fall: it starts again)
  const n = Y.path.length, x = Y.path.findIndex((p, i) => i < n - 6 && d(h, p) < 5); if (x >= 0) Y.path.length = x + 1; Y.path.push([h.x, h.z]);
  return d(h, s.to) < s.r + 10;
}
export const layStatus = () => !Y.step ? null : Y.out ? Y.step.task.toUpperCase() : Y.step.start.toUpperCase();
export const layMarks = () => { const s = Y.step; if (!s) return []; const p = Y.out ? s.to : s.from; return [{ x: p[0], z: p[1], kind: 'obj' }]; };

export const trailStatus = () => T.step && T.wipe ? T.step.task.toUpperCase() + ' · ' + Math.min(100, Math.floor(wipedShare() / TRAIL_TUNE.wiped * 100)) + '%' : T.step ? T.back ? T.step.lost || 'YOU HAVE LOST IT. BACK TO WHERE IT WAS DEEP' : T.step.task.toUpperCase() : null;
// where it starts, till somebody is on it; and after that only the way back to it
export const trailMarks = () => !T.step ? [] : T.wipe ? (q => q ? [{ x: q[0], z: q[1], kind: 'obj' }] : [])(unwiped()) : T.back ? [{ x: T.back[0], z: T.back[1], kind: 'obj' }] : T.at < 3 ? [{ x: T.lines[0].p[0][0], z: T.lines[0].p[0][1], kind: 'obj' }] : [];
export const trailInfo = () => T.step ? { at: T.at, n: T.lines[0].p.length, line: T.lines[0].p, others: T.lines.slice(1).map(L => L.p), back: T.back } : null;   // (tests)
