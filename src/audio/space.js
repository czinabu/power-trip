// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE SPACE between you and a sound, and the room you are both in.
//   walls   a wall, a hull or a shut door between it and your hero leaves only the deep of a sound. Round a pillar or over a
//           crate it finds its way, and loses a little of its edge
//   rooms   the echo is of where you are standing, not of the map: a corridor answers short and hard, a hall rings, and out of
//           doors hardly anything comes back but the slap off whatever is out there
// What distance does to a sound is in audio/engine.js place(), which asks here about the walls. The attack warnings are let
// off all of it (audio/warnings.js): those have to reach you.

import { AE, evenOut } from './engine.js';
import { calm } from '../fx/wind.js';
import { G, player, shared } from '../state.js';
import { clamp } from '../utils.js';

/* how far along a → b the way is clear, 0..1 (1: nothing in it). The game hands it over (main.js: world/collision.js sweepSolids),
   since the sound lab has no world */
let clearTo = () => 1;
export function bindWalls(f){ clearTo = f; }

/* ---------- walls ---------- */
const EAR = 1.6, NEAR = 2.5;   // m: how high your hero hears from · closer than this nothing is in the way
/* the ways round, the easiest first: how far the path swings out at its middle (a share of its length, and at least so many
   m), to which side, how far up, and how much of the sound is lost on it. With none of them open, all of it is */
const ROUND = [[0.1, 1.3, 1, 0, 0.3], [0.1, 1.3, -1, 0, 0.3], [0.16, 2.5, 0, 1, 0.45], [0.35, 4, 1, 0, 0.65], [0.35, 4, -1, 0, 0.65]];
const open = (ax, ay, az, bx, by, bz) => clearTo(ax, ay, az, bx, by, bz) >= 1;
function lost(x, y, z){
  const p = player.group.position, ax = p.x, ay = p.y + EAR, az = p.z, dx = x - ax, dy = y - ay, dz = z - az, d = Math.hypot(dx, dy, dz);
  if (d < NEAR) return 0;
  const k = 1 - 0.7 / d, bx = ax + dx * k, by = ay + dy * k, bz = az + dz * k;   // (just short of it: a hit on a wall isn't behind it)
  if (open(ax, ay, az, bx, by, bz)) return 0;
  const flat = Math.hypot(dx, dz) || 1, sx = -dz / flat, sz = dx / flat;
  for (const [share, least, side, up, cost] of ROUND){
    const off = Math.max(least, d * share), mx = (ax + bx) / 2 + sx * side * off, my = (ay + by) / 2 + up * off, mz = (az + bz) / 2 + sz * side * off;
    if (open(ax, ay, az, mx, my, mz) && open(mx, my, mz, bx, by, bz)) return cost;
  }
  return 1;
}
/* how much of a sound at pos the walls keep from you: 0 none .. 1 all but the deep of it. A shot is five layers from one spot
   and a fight is dozens of them, so an answer stands for its square metre for a tenth of a second */
let known = new Map(), since = -1;
function through(pos){
  if (!shared.AC || G.cutscene || !player.group) return 0;   // (nothing is heard before the first press · a scene is heard from the lens)
  const t = shared.AC.currentTime;
  if (t - since > 0.12 || t < since){ known.clear(); since = t; }
  const y = (pos.y || 0) + 0.9, key = Math.round(pos.x) * 8192 + Math.round(pos.z) + Math.round(y / 2) * 1e8;
  let v = known.get(key);
  if (v === undefined) known.set(key, v = lost(pos.x, y, pos.z));
  return v;
}
AE.through = through;

/* ---------- rooms ---------- */
const LOOKS = 10, SIGHT = 42, CLOSE = 9;   // looks round you at each measure · how far each one goes, m · a wall within this is a small room's
const R = { made: false, next: 0, roof: true, tight: 0, open: 0, hall: 1, turn: 0 };
const indoors = () => calm() || !!shared.arenaVault;   // (the air is still, or there is a vault over it)

/* a small hard room's answer: a flutter of close echoes and a tail gone in a third of a second */
function closeRoom(){
  const A = shared.AC, sr = A.sampleRate, n = sr * 0.38 | 0, ir = A.createBuffer(2, n, sr);
  for (let c = 0; c < 2; c++){
    const d = ir.getChannelData(c); let lp = 0;
    for (let i = 0; i < n; i++){ const t = i / n, k = 0.9 - 0.6 * t; lp = lp * (1 - k) + (Math.random() * 2 - 1) * k; d[i] = lp * Math.pow(1 - t, 4) * 0.05; }
    for (const [ms, g] of [[4.3, 0.9], [7.9, -0.7], [11.2, 0.62], [16.7, -0.5], [23.1, 0.42], [31.7, -0.3]]){ const i = (ms * (c ? 1.13 : 1) / 1000 * sr) | 0; d[i] += g; d[i + 1] += g * 0.6; d[i + 2] += g * 0.25; }
  }
  return evenOut(ir);
}
function make(){
  const A = shared.AC, mk = (to, v) => { const g = A.createGain(); g.gain.value = v; g.connect(to); return g; };
  R.made = true;
  const room = A.createConvolver(); room.normalize = false; room.buffer = closeRoom(); AE.roomIn.connect(room); R.tightOut = mk(AE.hush, 0); room.connect(R.tightOut);
  // the slap off a far wall, and off it again, duller each time
  const far = A.createDelay(0.5), dull = A.createBiquadFilter(), again = A.createGain(); far.delayTime.value = 0.235; dull.type = 'lowpass'; dull.frequency.value = 1700; again.gain.value = 0.34;
  R.slapOut = mk(AE.hush, 0); AE.roomIn.connect(far); far.connect(dull); dull.connect(again); again.connect(far); dull.connect(R.slapOut);
}

/* how far off the edge of a walled room is along a look (its walls are a picture, not solids) */
function edge(p, sx, sz){
  if (!shared.arenaWalled && !indoors()) return Infinity;
  const hx = shared.arenaHalf || 30, hz = shared.arenaHalfZ || hx;
  return Math.min(sx ? (hx - p.x * Math.sign(sx)) / Math.abs(sx) : Infinity, sz ? (hz - p.z * Math.sign(sz)) / Math.abs(sz) : Infinity);
}
/* look round: how much of what's about you is close, and how much is open sky */
function measure(){
  const p = player.group.position, y = p.y + 2.3; let close = 0, out = 0;   // (over the crates)
  R.turn = (R.turn + 0.31) % 1;
  for (let i = 0; i < LOOKS; i++){
    const a = (i + R.turn) / LOOKS * Math.PI * 2, sx = Math.sin(a), sz = Math.cos(a);
    const d = Math.min(clearTo(p.x, y, p.z, p.x + sx * SIGHT, y, p.z + sz * SIGHT) * SIGHT, edge(p, sx, sz));
    if (d < CLOSE) close++; else if (d >= SIGHT) out++;
  }
  R.roof = indoors() || !open(p.x, y, p.z, p.x, y + 9, p.z);
  const tight = clamp((close / LOOKS - 0.4) / 0.4, 0, 1) * (R.roof ? 1 : 0.55), wide = R.roof ? 0 : clamp((out / LOOKS - 0.2) / 0.6, 0, 1);
  R.tight += (tight - R.tight) * 0.6; R.open += (wide - R.open) * 0.6;   // (ten looks are few: one more or less isn't another room)
}

/* once a frame (audio/director.js) */
export function updateSpace(dt, inWorld){
  if (!R.made) make();
  if ((R.next -= dt) > 0) return;
  R.next = 0.3;
  if (inWorld && player.group && !G.cutscene) measure(); else { R.tight = R.open = 0; R.roof = true; }
  const t = shared.AC.currentTime, ease = (g, v) => g.gain.setTargetAtTime(v, t, 0.35);
  R.hall = (R.roof ? 1 : 0.5 - 0.2 * R.open) * (1 - 0.65 * R.tight);
  AE.echo = inWorld ? 0.1 + (R.roof ? 0.15 * (1 - R.tight) : 0) + 0.3 * R.tight : 0;
  ease(AE.roomOut, AE.wet * R.hall); ease(R.tightOut, 0.75 * R.tight); ease(R.slapOut, R.roof ? 0 : 0.6 * (1 - R.tight));
}

/* where you are standing, as the echo has it (tools/sound-lab.js, the smoke suites) */
export const spaceInfo = () => ({ roof: R.roof, tight: +R.tight.toFixed(2), open: +R.open.toFixed(2), hall: +R.hall.toFixed(2) });
