// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// STOOD CLEAR OF HIM (numbers: data/stand-clear.js) — a final boss on his knees, in a staged shot or waiting on the last blow, and no
// hero's blade lying in him while he is there:
//   · the blow that puts him there drives him back off whoever is close, as far as the floor behind him goes (driveBack, driven: the
//     host, in the phase beat and the defeat, boss/finale.js)
//   · while he kneels no hero comes nearer than that (holdOff: every screen for its own hero; player/contact.js stops them, and walks
//     one who is still too near back out of it). The last blow itself closes in as ever (boss/last-blow.js)
//   · a staged shot that cuts in on them sets this screen's own hero clear as it does, where nobody sees it (cutClear)

import { G, shared, player, isGunner } from '../state.js';
import { CLEAR as N } from '../data/stand-clear.js';
import { CFG } from '../data/config.js';
import { V3, rand } from '../utils.js';
import { spotInHazard, segBlockedTall, groundAt } from '../world/collision.js';
import { players } from '../player/players.js';
import { playerPos, stance, fwd, rightV } from '../player/helpers.js';
import { animatePlayer } from '../player/animation.js';
import { inertiaClear } from '../player/anim/inertia.js';
import { clearHeldBlades } from '../player/anim/bladeclear.js';
import { syncOffSaber } from '../player/model/weapons.js';
import { calmHero } from '../game/cutscene.js';
import { burst } from '../fx/particles.js';
import { trailCut } from '../fx/trail.js';

const flat = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);
const bladed = () => !isGunner() || player.weapon === 'darksaber';
const level = (p, q) => Math.abs(p.y - q.y) < N.high;
const DUST = 0x9a9080;
// is there floor at (x, z) for a body `r` m round that stands at height y: inside the arena, no more than `step` m up or down, no vent
function floorAt(x, z, y, r, step = N.step){
  const gy = groundAt(x, z, y + 0.6);
  return Math.abs(x) <= shared.arenaHalf - 1 && Math.abs(z) <= (shared.arenaHalfZ || shared.arenaHalf) - 1 && Math.abs(gy - y) <= step && !spotInHazard(x, z, r) ? gy : null;
}

// ...and no stair up under the edge of him there: he would be held up off the rest of the floor
const RIM = Array.from({ length: 8 }, (_, i) => [Math.sin(i * Math.PI / 4), Math.cos(i * Math.PI / 4)]);
const even = (x, z, y, r) => RIM.every(([s, c]) => groundAt(x + s * r, z + c * r, y + 0.6) - y < N.even);

// how far along (dx, dz) from p that body can go, up to `most`: floor all the way, and nothing taller than a step in it. ys: how high it is, step by step
const STEP = 0.2;
function run(p, dx, dz, most, r, ys){
  let y = p.y, d = 0; ys.length = 0; ys.push(y);
  while (d < most - 1e-3){
    const n = Math.min(most, d + STEP), x = p.x + dx * n, z = p.z + dz * n, gy = floorAt(x, z, y, r);
    if (gy == null || [-r, 0, r].some(s => segBlockedTall(p.x + dz * s, p.z - dx * s, x + dx * r + dz * s, z + dz * r - dx * s, gy + 0.5))) break;
    d = n; y = gy; ys.push(y);
  }
  return d;
}

/* DRIVEN BACK (the host): the blow has just landed. Where it takes him: straight back off the nearest hero if there is floor for it, or as
   near to that way as will put `apart` m between him and everyone; a wall behind him, and it is the furthest off them he can get */
export function driveBack(e, apart){
  const p = e.group.position, near = players.filter(h => h.here && !h.down && level(h.pos, p) && flat(h.pos, p) < apart);
  e.driven = null;
  if (!near.length) return;
  const on = near.reduce((a, b) => flat(b.pos, p) < flat(a.pos, p) ? b : a), d = flat(on.pos, p), r = N.room * e.group.scale.x;
  const back = d > 0.05 ? Math.atan2(p.x - on.pos.x, p.z - on.pos.z) : e.group.rotation.y + Math.PI;
  const ys = [];
  let best = null, top = Math.min(...near.map(h => flat(h.pos, p))) + 0.1;
  for (let i = 0; i <= 12; i++){
    const off = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * N.wide / 6, a = back + off, dx = Math.sin(a), dz = Math.cos(a), far = run(p, dx, dz, apart * 1.4, r, ys);
    for (let k = 2; k * STEP / 2 <= far + 1e-3; k++){
      const s = k * STEP / 2, x = p.x + dx * s, z = p.z + dz * s, clear = Math.min(apart, ...near.map(h => Math.hypot(h.pos.x - x, h.pos.z - z))), n = clear - Math.abs(off) * 0.15;
      if (n <= top + 1e-3 || !even(x, z, ys[k >> 1], r)) continue;
      top = n; best = { x: x - p.x, z: z - p.z };
      if (clear >= apart) break;   // (no further than it takes)
    }
  }
  if (!best) return;
  e.dodgeT = e.skipT = 0; e.group.rotation.x = e.group.rotation.z = 0;   // (nor does the step he was slipping a cut with carry him on: enemies/duel.js)
  e.driven = { x: p.x + best.x, z: p.z + best.z, dx: best.x, dz: best.z, t: 0, done: 0 };
  burst(V3(p.x, p.y + 0.15, p.z), DUST, 6, 2.5, 1.5, 0.5);
}
// where he goes down: where the blow is driving him to, or where he is (engine/killcam.js frames his fall by it)
export const landing = (e) => e.driven || e.group.position;
// a frame of it: fast off the blow, and he is down where it left him
export function driven(e, dt){
  const D = e.driven;
  if (!D) return;
  e.nudge = e.skid = null;   // (the blow's own knock is in it)
  if (e.flipY) e.flipY *= Math.exp(-14 * dt);
  D.t += dt;
  const k = Math.min(1, D.t / N.time), f = 1 - (1 - k) ** 3, g = e.group.position;
  g.x += D.dx * (f - D.done); g.z += D.dz * (f - D.done); D.done = f;
  if (Math.random() < dt * 60) burst(V3(g.x + rand(-0.3, 0.3), g.y + 0.08, g.z + rand(-0.3, 0.3)), DUST, 1, 1.4, 0.8, 0.45);   // his feet drag through the dust
  if (k >= 1){ e.driven = null; e.flipY = 0; }
}

/* EACH FRAME HE KNEELS, on every screen: how near its own hero may come to him. t: s since the blow. While he is still going back nobody
   follows him in; from then on they stand clear. shown: a shot of it is up, so the keys still down from the fight don't walk them
   anywhere (player/locomotion.js). A blade lowered for it (cutClear) comes back up as the shot ends. pace: m/s they go back at */
export function holdOff(e, apart, t, shown, pace = N.back){
  e.clear = t < N.time ? Math.min(apart, flat(playerPos(), e.group.position)) : apart; e.clearPace = pace;
  player.still = shown;
}
export function letNear(e){ e.clear = 0; player.still = player.lowered = false; }

/* THE CUT TO A STAGED SHOT: this screen's own hero is stood clear of him as it cuts in, on the nearest floor there is for it. ask() → is
   there a shot to be had of them there? If not they are where they were, in the middle of whatever they were doing. With no floor for it
   at all there is no shot either, for a hero whose blade would be in him all through it. pose: what the picture opens on, in place of the
   rest of the blow. 'guard' · 'low': the blade down at their side (player/anim/ease.js). For a shot he has an arm out in: a blade held out
   at him, clear of him as it is, would lie across that in the picture */
export function cutClear(e, apart, ask, pose){
  const pp = playerPos(), at = pp.clone(), v = player.vel.clone(), m = player.moveVel.clone();
  if (!stepOff(e, apart) && bladed() || !ask()){ pp.copy(at); player.vel.copy(v); player.moveVel.copy(m); return false; }
  if (player.swing && pp.distanceToSquared(at) > 1e-4) player.swing.travel = null;   // (what was left of the cut's step in)
  player.queuedAtk = player.meleeQueued = false;   // (nor does the next one of a string start in the picture of it)
  const q = landing(e), to = Math.atan2(q.x - pp.x, q.z - pp.z), turn = flat(pp, q) < apart + 1 ? Math.abs(Math.atan2(Math.sin(to - player.faceYaw), Math.cos(to - player.faceYaw))) : 0;
  if (turn) G.yaw = player.faceYaw = to;   // (driven off to one side, he is still in front of them as play goes on)
  trailCut();
  if ((pose || turn > N.square) && !(player.downed || player.hang || player.mantle || player.wallRun)){
    calmHero(); player.lowered = pose === 'low'; if (player.lowered) player._ease = 1;
    settle(pp);
  }
  return true;
}
// this frame's pose was worked out before the cut: it is done again here, and run on until they stand still in it
function settle(pp){
  inertiaClear();
  for (let i = 0; i < 12; i++) animatePlayer(0.05, pp, stance(), fwd(), rightV(), false);
  syncOffSaber(player, !isGunner()); clearHeldBlades(player.rig);
}
// (true: they stand clear of him, or they never were in his way. over: in the air above him, about to come down on him blade and all)
function stepOff(e, apart){
  const pp = playerPos(), q = landing(e), d = flat(pp, q), over = !player.grounded && bladed(), floor = over ? e.group.position.y : pp.y;
  if (player.downed || d >= apart - 0.02 || !over && !level(pp, e.group.position)) return true;
  if (player.hang || player.mantle || player.wallRun) return false;
  const out = d > 0.05 ? Math.atan2(pp.x - q.x, pp.z - q.z) : e.group.rotation.y, r = CFG.player.radius + 0.1;
  for (const step of [N.step, N.high]) for (let i = 0; i <= 24; i++){   // (up on something with no more of it to stand on: the floor below it)
    const a = out + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 12, x = q.x + Math.sin(a) * apart, z = q.z + Math.cos(a) * apart, y = floorAt(x, z, floor, r, step);
    if (y == null || [[x - r, z, x + r, z], [x, z - r, x, z + r]].some(s => segBlockedTall(...s, y + 0.5)) || segBlockedTall(pp.x, pp.z, x, z, Math.max(y, pp.y) + 0.5)) continue;
    pp.set(x, player.grounded ? y : Math.max(y, pp.y), z); player.vel.set(0, 0, 0); player.moveVel.set(0, 0, 0);
    return true;
  }
  return false;
}
