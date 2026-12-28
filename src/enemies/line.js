// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// ONE OF THEIRS IN A ROW of the moving front (game/front.js puts him there; the numbers: data/front.js). He belongs to a place
// in the line, not to the hero: up to shoot at the men across from him, down behind what he's behind, up again. A hero close by, or one who
// has hurt him, is what he fights instead, exactly as any foe does (enemies/ai.js), until there is some ground between them again.
//
//   e.line: { post: 'row' | 'gun' | 'officer' | 'shield' | 'push', place: { x, z, yaw, stand }, go (on his way there), free (fighting a
//             hero), tgt (the man of yours he is shooting at), off (until when he has forgotten his place), … }
//   lineTick     every frame, whatever he is doing: on his knee, or off it
//   lineTarget   the man of yours he is after, or null (enemies/ai.js asks before it looks for a squadmate)
//   lineStep     in the chase: 1 he kept to his line this frame · 2 he is to take a shot at the hero · 0 he fights as anyone does

import { G, enemies } from '../state.js';
import { V3, clamp, rand, dampAngle } from '../utils.js';
import { FRONT as F } from '../data/front.js';
import { fireAt } from './fire.js';
import { fireBolt } from './bolts.js';
import { rangedSlotFree } from './director.js';
import { enemyDmgScale } from '../game/survival.js';
import { sweepSolids } from '../world/collision.js';
import { heroAimH } from './coverfight.js';
import { lineMen, lineNear } from '../allies/line.js';
import { players, huntable } from '../player/players.js';
import { S } from '../audio/sfx.js';

const HOLDS = { chase: 1, windup: 1, recover: 1, strike: 1 };   // what he can be doing and still be on a knee
const alive = (m) => m && m.hp > 0 && m.st !== 'fall';
export const inLine = (e) => !!e.line && !e.line.free;

// how high off the ground his shot leaves him: up a little over what he is behind (enemies/fire.js), down a little on a knee
export const over = (e) => { const L = e.line; return L && !L.free && L.up && L.place ? L.place.over || 0 : 0; };
const muzzle = (e) => 1.5 - 0.4 * (e.kneelOne || 0) + over(e);

/* off his place and into the fight (or gone from the row altogether) */
export function letLoose(e){
  const L = e.line; if (!L) return;
  if (L.go){ L.go = false; e.waySpot = null; e.wayBusy = false; }
  L.tgt = null;
}
export function lineTick(e, dt){
  const L = e.line;
  const knee = !L.free && !L.go && HOLDS[e.state] && !e.dead && L.knee ? 1 : 0, k = e.kneelOne || 0;
  e.kneelOne = clamp(k + clamp(knee - k, -dt * 6, dt * 5), 0, 1);
  if (e.kneelOne > 0.02) e.legMode = 'off'; else if (L.legs) e.legMode = null;
  L.legs = e.kneelOne > 0.02;
  if (!e.dp){ const want = L.duck && knee ? 0.5 : 0; e.stanceLean = (e.stanceLean || 0) + (want - (e.stanceLean || 0)) * Math.min(1, dt * 8); }
}
export function lineTarget(e){
  const L = e.line;
  if (!L || L.free || L.go || e.converted || e.dead) return null;
  return alive(L.tgt) ? L.tgt : null;
}
// somewhere to be: enemies/ways.js walks him (waySteer), and nothing he meets on the way starts a fight unless it is a hero right on him
function send(e, pace, near = 0.45){
  const L = e.line, s = e.waySpot;
  if (!s || s.x !== L.place.x || s.z !== L.place.z) e.waySpot = { x: L.place.x, z: L.place.z, pace, near, face: true };
  e.wayBusy = true; L.go = true;
}
// a hero he can hit from a muzzle at (x, y, z). In the round: the wall he fires over is not in his way, the one the hero is down behind is
const clear = (x, y, z, h) => !sweepSolids(x, y, z, h.pos.x, h.pos.y + heroAimH(h) - 0.1, h.pos.z);
const onHim = (hero) => { let n = 0; for (const o of enemies) if (o.line && o.line.free && !o.dead && (o.line.post === 'row' || o.line.post === 'push') && o.hero === hero) n++; return n; };
const turn = (e, yaw, dt, rate = 6) => { e.group.rotation.y = dampAngle(e.group.rotation.y, yaw, rate, dt); };
const halt = (e, dt) => { if (e.mv){ const k = Math.max(0, 1 - dt * 12); e.mv.x *= k; e.mv.z *= k; } e.walking = false; e.stepWant = 0; };
// one of yours for him to shoot at: whoever is about across from him
function pick(e){
  const p = e.group.position, L = e.line; let best = null, bs = 1e9;
  for (const m of lineMen){
    if (!alive(m)) continue;
    const d = Math.hypot(m.x - p.x, m.z - p.z);
    if (d > 34) continue;
    const s = d + Math.abs(m.x - p.x) * 0.7 + rand(0, 9) + (m.st === 'down' ? 6 : 0);
    if (s < bs){ bs = s; best = m; }
  }
  L.tgt = best;
}

export function lineStep(e, dt, hero, hp){
  const L = e.line, p = e.group.position, d = Math.hypot(hp.x - p.x, hp.z - p.z);
  if (e.converted){ letLoose(e); L.free = true; return 0; }
  if (e.hp < L.hp - F.theirHp - 0.5) L.off = G.gt + F.hurt;   // (a hero's doing, or the squad's: your row's own fire never takes that much at once)
  L.hp = e.hp;
  if (L.post === 'gun') return gunStep(e, dt, hero, hp, d);
  // (a few of a row turn on a hero at once, the nearest: the rest still have your army to think about. One he has hurt, or is on top of, always does)
  const mind = L.go && L.post !== 'push' ? 5 : F.mind, hurt = L.off > G.gt && d < F.back;
  if (!L.free && huntable(hero) && (hurt || d < F.touch || (d < mind && onHim(hero) < F.onHim))){ letLoose(e); L.free = true; }
  if (L.free){
    if ((d < F.back && huntable(hero)) || L.off > G.gt || e.wayBusy) return 0;   // (or his side has him at something with a hero, enemies/ways.js: a thief away with your pack finishes that first)
    L.free = false;
  }
  const gap = Math.hypot(L.place.x - p.x, L.place.z - p.z);
  if (gap > (L.go ? 0.5 : 1.6)){ L.knee = L.duck = false; send(e, (L.post === 'push' ? F.push.run : F.run) / Math.max(1, e.spd)); return 0; }
  if (L.go){ L.go = false; e.waySpot = null; e.wayBusy = false; L.t = rand(0, 1); L.up = false; }
  // he has reached your row: whoever is nearest is who he goes for, blade or rifle
  if (L.post === 'push'){
    if (!alive(L.tgt)) L.tgt = lineNear(p.x, p.z, 7);
    if (L.tgt) return 0;
    halt(e, dt); turn(e, L.place.yaw, dt);
    return 1;
  }
  halt(e, dt);
  if (!e.t.ranged || !e.t.boltSpeed || L.post === 'shield'){ L.knee = L.duck = false; turn(e, L.place.yaw, dt); return 1; }   // (he stands and waits for a hero to come: a blade, a thrower of grenades, the one with the light)
  if (L.pin > G.gt){ L.up = false; L.t = rand(0.2, 0.9); }   // (your men are coming at him: allies/battalion.js WITH ME)
  if ((L.t = (L.t || 0) - dt) <= 0){
    L.up = !L.up; L.t = L.up ? rand(F.up[0], F.up[1]) : rand(F.down[0], F.down[1]);
    if (L.up){ pick(e); L.shotT = Math.min(L.shotT || 1, rand(0.3, 0.9)); }
  }
  L.knee = !(L.up && L.place.stand); L.duck = !L.up;
  const seen = d < F.sees && huntable(hero) && L.up;
  turn(e, alive(L.tgt) ? Math.atan2(L.tgt.x - p.x, L.tgt.z - p.z) : L.place.yaw, dt);
  if (!L.up || (L.shotT = (L.shotT || 0) - dt) > 0) return 1;
  L.shotT = rand(F.shot[0], F.shot[1]);
  if (seen && Math.random() < F.heroShot && rangedSlotFree(e.t, hero) && clear(p.x, p.y + muzzle(e), p.z, hero)){ L.tgt = null; return 2; }
  if (alive(L.tgt)) fireAt(e, L.tgt.group.position, 0.03, false, F.dmg);
  return 1;
}

/* THE GUN: bolted to its place, and he to it. It swings only so far and only so fast; a hero in its arc is what it wants, once it has settled on
   him, and your row the rest of the time. In under it, or round behind, and all he has is his sidearm.
   L.gun: { yaw (where it points), base, burst, next, rest, on (the hero it has settled on), t (for how long) } */
const AHEAD = V3(), D2R = Math.PI / 180, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
function gunStep(e, dt, hero, hp, d){
  const L = e.line, g = e.group, p = g.position, K = F.gun, U = L.gun;
  e.rooted = true; e.tokenRest = 1;
  let who = null, wd = K.reach;
  for (const h of players){
    if (!huntable(h)) continue;
    const x = h.pos.x - p.x, z = h.pos.z - p.z, l = Math.hypot(x, z);
    if (l < wd && l > 4.5 && Math.abs(wrap(Math.atan2(x, z) - U.base)) < K.arc * D2R && clear(p.x + x / l * 1.75, p.y + 1.52, p.z + z / l * 1.75, h)){ wd = l; who = h; }
  }
  if (!who && d < 9 && huntable(hero)){ L.knee = false; L.free = true; L.aim = null; return 0; }   // (behind it, or right on top of him)
  L.free = false; L.knee = L.duck = false;
  halt(e, dt);
  if (who !== U.on){ U.on = who; U.t = 0; if (who) S.gunOn(V3(p.x, p.y + 1.5, p.z), K.tell, who.local); }
  U.t += dt;
  if (!who && (!alive(U.m) || (U.pickT = (U.pickT || 0) - dt) <= 0)){ U.pickT = rand(2, 3.5); pick(e); U.m = L.tgt; }
  L.tgt = null;
  const at = who ? who.pos : alive(U.m) ? U.m.group.position : null;
  const want = at ? clamp(wrap(Math.atan2(at.x - p.x, at.z - p.z) - U.base), -K.arc * D2R, K.arc * D2R) : 0, off = wrap(U.yaw - U.base);
  U.yaw = U.base + off + clamp(want - off, -K.turn * D2R * dt, K.turn * D2R * dt);
  g.rotation.y = U.yaw;
  L.aim = AHEAD.set(p.x + Math.sin(U.yaw) * 9, p.y, p.z + Math.cos(U.yaw) * 9);   // (his hands and eyes stay on it)
  if (U.rest > 0){ U.rest -= dt; return 1; }
  if (!at || (who && U.t < K.tell)) return 1;
  if ((U.next = (U.next || 0) - dt) > 0) return 1;
  if (Math.abs(want - off) > 0.3 && !U.burst) return 1;   // (not until it is round to them)
  if (!U.burst) U.burst = K.burst;
  U.next = K.rate; U.kick = 1; e.kick = 0.7; L.shotAt = G.gt;
  const fx = Math.sin(U.yaw), fz = Math.cos(U.yaw), from = V3(p.x + fx * 1.75, p.y + 1.52, p.z + fz * 1.75), l = Math.max(3, Math.hypot(at.x - from.x, at.z - from.z));
  const dir = V3(fx, ((at.y || 0) + 1.2 - from.y) / l, fz); dir.x += rand(-K.spread, K.spread); dir.y += rand(-K.spread, K.spread) * 0.4; dir.z += rand(-K.spread, K.spread); dir.normalize();
  fireBolt(from, dir, K.speed, e.t.dmg * K.dmg * enemyDmgScale(), false, false, e);
  if (--U.burst <= 0) U.rest = rand(K.rest[0], K.rest[1]);
  return 1;
}
