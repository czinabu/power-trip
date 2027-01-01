// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE FORCE LEAP, DRAWN (player/jedi/leap.js says when; the amounts are data/leap-look.js). The Force itself has no shape here: what
   shows is what it does to the world. The floor's dust is thrown out and dragged up after him and loose stones come up with him, hang
   with him at the top and fall on past when the glide takes his weight. Then the air: it splits under his feet and closes over him,
   streams off his hands and presses dust out of the floor below, tears past when he lets go, and bends the picture where it is let go
   of hard. All of it is emitted by time, so a slow machine draws the same leap. */

import * as THREE from 'three';
import { V3, rand } from '../utils.js';
import { CFG } from '../data/config.js';
import { JEDI_FORCE } from '../data/mando.js';
import { LEAP } from '../data/leap.js';
import { LEAP_LOOK as LOOK } from '../data/leap-look.js';
import { grandOf } from '../data/force-grand.js';
import { player } from '../state.js';
import { clashFlash, inkSprite } from './ink.js';
import { flashLight } from './lights.js';
import { gust } from './wind.js';
import { billow, dustRoll, floorSoil, floorUnder, lightDust } from './billows.js';
import { airLine, airRound, trailHands, pressAir } from './airflow.js';
import { grandSplit, stone } from './force-grand.js';

const UP = V3(0, 1, 0), DOWN = V3(0, -1, 0), ZERO = V3(), TAU = Math.PI * 2;
const mix = (r, k) => r[0] + (r[1] - r[0]) * k;
const _c = new THREE.Color(), _d = new THREE.Color(), _p = V3(), _v = V3(), _a = V3(), _b = V3(), _e = V3(), _f = V3();
// the air's colour, leaning to his blade's (a Sith's is red)
let airOf = null, airHex = LOOK.air;
const AIR = { r: 1, g: 1, b: 1, k: 1 };   // (the same as something to make a billow of: mist, not dust)
export function air(blade){
  if (blade !== airOf){ airOf = blade; airHex = _c.setHex(LOOK.air).lerp(_d.setHex(blade), LOOK.lean).getHex(); AIR.r = _c.r * 1.25; AIR.g = _c.g * 1.25; AIR.b = _c.b * 1.25; }
  return airHex;
}
export const airSoil = () => AIR;

// dust dragged up off the floor after him, strung out from where he stood to his heels: `up` how fast it rises (m/s), v: how he goes
function plume(at, o, big, v, floor, keep = 0.85){
  for (let i = 0; i < o.n; i++){
    const a = rand(0, TAU), k = (i + 0.5) / o.n, r = rand(0.1, 0.55) * (1.1 - 0.6 * k), w = rand(0.8, 1.2) * big * (1.1 - 0.45 * k);
    _p.set(at.x + Math.cos(a) * r, at.y + 0.15, at.z + Math.sin(a) * r); _v.set(Math.cos(a) * rand(0, 1) + v.x * k * keep, mix(o.up, k) * rand(0.9, 1.08), Math.sin(a) * rand(0, 1) + v.z * k * keep);
    billow(_p, _v, { size: [o.size[0] * w, o.size[1] * w], life: o.life * rand(0.8, 1.1), op: o.op * (1 - 0.35 * k), drag: 2.2, lift: -1, floor });
  }
}
// loose stones off the floor round `at`, its colour a shade down: one in three of a size to see, the rest grit that is soon gone, or the air would be full of specks. up: with him (as fast as he goes, under the same pull), or thrown out by a landing
const GRIT = { r: 1, g: 1, b: 1 };
function stones(at, n, v, up){
  const g = CFG.player.gravity * JEDI_FORCE.riseGravity, S = floorSoil(), k = S.k < 0.4 ? 0.5 : 1;   // (a clean deck has few)
  GRIT.r = S.r * 0.55; GRIT.g = S.g * 0.52; GRIT.b = S.b * 0.52;
  for (let i = Math.round(n * k); i > 0; i--){
    const a = rand(0, TAU), r = up ? rand(0.6, 2) : rand(0.4, 1.2), x = at.x + Math.cos(a) * r, z = at.z + Math.sin(a) * r, big = i % 3 === 1, size = big ? rand(0.06, 0.1) : rand(0.025, 0.05);
    if (up){ const q = rand(0.88, 1.12), s = rand(0.95, 1.2); stone(x, at.y, z, v.x * s + Math.cos(a) * 0.3, v.y * q, v.z * s + Math.sin(a) * 0.3, size, big ? 2 * v.y * q / g + 0.3 : rand(0.3, 0.65), 0, g, GRIT); }
    else { const s = rand(3.5, 8); stone(x, at.y, z, Math.cos(a) * s + v.x * 0.3, rand(2.5, 6), Math.sin(a) * s + v.z * 0.3, size, big ? rand(0.7, 1) : rand(0.35, 0.6), 0, undefined, GRIT); }
  }
}

/* the ground at his feet, and he is already off it. v: how he goes (m/s; a co-op partner's isn't known, so he goes straight up) */
export function launchFx(ground, at, blade, lv = 1, v = null){
  const S = LOOK.launch, c = air(blade), g = grandOf(lv), big = 1 + 0.35 * g, go = _f.copy(v || ZERO); if (!v) go.y = 11;   // (the stronger the Force, the more of the floor comes with him)
  const flat = _e.set(go.x, 0, go.z), floor = floorUnder(ground.x, ground.y, ground.z);
  dustRoll(ground, { floor, ...S.roll, n: S.roll.n + 7 * g, speed: S.roll.speed * big, size: [S.roll.size[0], S.roll.size[1] * big], r0: 0.55 });
  plume(ground, S.plume, big, flat, floor);
  stones(ground, S.stones + S.stonesGrand * g, go, true);
  for (let i = 0; i < S.lines; i++){   // drawn in along the floor and up after him
    const a = (i + rand(-0.4, 0.4)) / S.lines * TAU, x = Math.cos(a), z = Math.sin(a), r = rand(1.5, 2.9) * big, q = rand(0.25, 0.6), h = rand(3.2, 5);
    airLine(_a.set(ground.x + x * r, ground.y + 0.12, ground.z + z * r), _b.set(ground.x + x * r * 0.35, ground.y + 0.1, ground.z + z * r * 0.35), _p.set(ground.x + x * q + flat.x * 0.12, ground.y + h * 0.45, ground.z + z * q + flat.z * 0.12),
            _v.set(ground.x + x * q * 1.6 + flat.x * 0.34, ground.y + h, ground.z + z * q * 1.6 + flat.z * 0.34), { color: c, w: rand(0.03, 0.055), len: rand(0.35, 0.6), life: rand(0.3, 0.46), op: 0.42, delay: rand(0, 0.12) });
  }
  pressAir(_p.set(ground.x, ground.y + 0.4, ground.z), S.bend);
  flashLight(c, S.light + 1.6 * g, 8 + 3 * g, V3(ground.x, ground.y + 0.8, ground.z), 0.36);
  lightDust(_p.set(ground.x, ground.y + 0.7, ground.z), { color: blade, k: S.glow + g, r: 3.4 + g, life: 0.5 });   // (his blade's own colour, inside the cloud)
  gust(V3(ground.x, ground.y + 0.4, ground.z), 6, 24, 0.45);   // capes, grass and loose things feel it
}

let acc = 0, dust = 0;
// so many streaks a second past him, going the way `v` does (a dash's too: fx/dash-fx.js)
export function rush(dt, pp, v, c, rate, o){
  const sp = v.length(); if (sp < 1) return;
  _e.copy(v).multiplyScalar(1 / sp); _f.copy(v).multiplyScalar(o.keep ?? 0.55); _p.set(pp.x, pp.y + 1, pp.z);
  for (acc += dt * rate; acc >= 1; acc--) airRound(_p, _e, { n: 1, wide: [0.75, 1.7], back: 3, lead: 1.5, life: 0.26, w: 0.02, len: 0.6, op: 0.45, color: c, vel: _f, ...o });
}
// going up: the wind past him, and off his hands
export function climbFx(dt, pp, v, blade){
  const c = air(blade);
  rush(dt, pp, v, c, LOOK.climb.lines, {});
  trailHands(LOOK.climb.trail, c);
}
// the top: everything that came up with him hangs there too. Only the robe moves: it lifts and spreads
export function topFx(pp){ gust(V3(pp.x, pp.y - 0.6, pp.z), 3, 7, 0.5, UP); }

// the floor under him in the air, looked for as he goes over it
const UNDER = { x: 0, y: 0, z: 0, gx: 0, gz: 0 };
const below = (pp) => floorUnder(pp.x, player.groundY || 0, pp.z, UNDER);

// ...and the glide takes his weight (k how fast he was falling, 0-1): the air packed under his feet gives way round him
export function catchFx(pp, k, v, blade){
  const S = LOOK.catch, c = air(blade), n = 0.6 + 0.4 * k;
  _f.set(v.x, 0, v.z).multiplyScalar(0.92); _p.set(pp.x, pp.y + 0.25, pp.z);
  airRound(_p, DOWN, { n: Math.round(S.lines * n), wide: [0.7, 2], back: 0.9, lead: 0.85, close: 1.9, life: 0.3, w: 0.04, len: 0.6, op: 0.8, color: c, vel: _f, over: 0.05 });
  for (let i = 0; i < S.mist; i++){   // pressed so hard that it shows: a breath of mist, gone at once
    const a = (i + rand(-0.3, 0.3)) / S.mist * TAU, x = Math.cos(a), z = Math.sin(a), s = rand(4.5, 7) * n;
    billow(_a.set(pp.x + x * 0.55, pp.y - 0.1, pp.z + z * 0.55), _b.set(_f.x + x * s, rand(0, 0.9), _f.z + z * s), { size: [0.45, rand(1.2, 1.9)], life: rand(0.32, 0.46), op: 0.34 * n, drag: 1.2, lift: 2.5, soil: AIR, low: 0.5 });
  }
  pressAir(_p, { ...S.bend, push: S.bend.push * n, flat: 0.85 });
  flashLight(c, S.light, 5, V3(pp.x, pp.y - 0.2, pp.z), 0.25);
  const floor = below(pp), h = pp.y - floor.y;   // it reaches the floor a moment later
  if (h < LOOK.glide.from) dustRoll(_p.set(pp.x + v.x * 0.1, floor.y, pp.z + v.z * 0.1), { floor, ...S.wash, op: S.wash.op * (1 - 0.6 * h / LOOK.glide.from), r0: 0.8, delay: 0.09 });
  gust(V3(pp.x, pp.y - 0.5, pp.z), 3, 10 + 8 * k, 0.4, UP);
}
// down on the Force. t: how long it has held him: past LEAP.glide.hold it wears thin, and so does all of this
export function driftFx(dt, pp, v, blade, t, L){
  const S = LOOK.glide, c = air(blade), thin = Math.max(S.worn, 1 - Math.max(0, t - LEAP.glide.hold) * 0.55);
  trailHands(S.trail * thin, c);
  rush(dt, pp, _v.set(v.x * 0.35, v.y, v.z * 0.35), c, S.lines / thin, { wide: [0.6, 1.4], back: 2.2, lead: 0.9, life: 0.42, op: 0.34, w: 0.018, keep: 1 });
  const floor = below(pp), near = 1 - (pp.y - floor.y) / S.from, bare = 1 - floorSoil().k;   // (a clean deck gives only breath: wider and fainter)
  if (near > 0) for (dust += dt * S.dust * (0.4 + 0.6 * near); dust >= 1; dust--){   // pressed out of the floor under him, harder the lower he is
    const a = rand(0, TAU), x = Math.cos(a), z = Math.sin(a), r = rand(0.5, 1.5), s = rand(2.6, 5) * (0.5 + 0.7 * near), w = rand(0.8, 1.3), X = x * r + v.x * 0.24, Z = z * r + v.z * 0.24;   // (ahead of him, so he comes down into it and doesn't leave it behind)
    billow(_a.set(pp.x + X, floor.y + floor.gx * X + floor.gz * Z + 0.12, pp.z + Z), _b.set(x * s + v.x * 0.3, rand(0.2, 0.8), z * s + v.z * 0.3), { size: [0.8 * w, 2.8 * w * (1 + 0.5 * bare)], life: rand(0.7, 1.05), op: S.op * Math.sqrt(near) * thin * (1 - 0.55 * bare), drag: 3, lift: 0.3, floor, low: 0.55 });
  }
  if ((L.fx -= dt) <= 0){ L.fx = 0.34; gust(V3(pp.x, pp.y - 0.4, pp.z), 2, 5, 0.3, UP); }
}
// let go of, or a dive: nothing holds him, and the wind tears past. t: how long he has been falling like that (his hands leave nothing at first: they are still on their way there)
export function dropFx(dt, pp, v, blade, t){
  const S = LOOK.drop, c = air(blade), sp = v.length(), k = Math.max(0, Math.min(1, (sp - S.from) / (S.full - S.from)));
  rush(dt, pp, v, c, S.lines * (0.35 + 0.65 * k), { wide: [0.55, 1.5], back: 2.6 + 1.4 * k, lead: 1.6, life: 0.2, op: 0.5 + 0.3 * k, w: 0.032, len: 0.55, keep: 0.4 });
  if (t > 0.05) trailHands(S.trail * Math.min(1, (t - 0.05) / 0.08), c);
}

// the foe below that a dive would fall on: a ring closing on its feet, over and over (a mark, so it stays a solid one)
export function markFx(e, blade){
  const p = e.group.position, big = e.t && e.t.heavy ? 1.4 : 1;
  inkSprite({ pos: V3(p.x, p.y + 0.14, p.z), normal: UP, shape: 'ring', inner: 0.8, color: blade, size: [3.6 * big, 1.5 * big], ease: 2, life: 0.4, op: 0.95,
              fadeAt: 0.6, coreW: 0.2, coreHot: 1.3, inkW: 0.2, follow: e.group, offset: V3(0, 0.14, 0) });
}

/* a bolt met by his blade in the glide (enemies/bolts.js): the lens is further off up there, so it is a larger flash than on the ground, and what is left of the bolt goes past him on the wind */
export function guardFx(at, blade){
  const c = air(blade), p = player.group.position;
  clashFlash(at, blade, 'air');
  _p.set(at.x - p.x, 0, at.z - p.z); if (_p.lengthSq() < 0.01) _p.set(0, 0, 1); _p.normalize();
  for (const s of [-1, 1]){
    const x = -_p.z * s, z = _p.x * s, w = rand(0.8, 1.2);
    airLine(at, _a.set(at.x + x * 0.5 * w, at.y + 0.1, at.z + z * 0.5 * w), _b.set(at.x + x * 1.1 * w - _p.x * 0.9, at.y + 0.5, at.z + z * 1.1 * w - _p.z * 0.9), _e.set(at.x + x * 0.8 * w - _p.x * 2.2, at.y + rand(1.2, 1.8), at.z + z * 0.8 * w - _p.z * 2.2), { color: c, w: 0.035, len: 0.6, life: 0.26, op: 0.7 });
  }
  gust(V3(at.x, at.y, at.z), 1.8, 8, 0.2);
}

/* A DIVE has come down on someone: the floor's dust driven out as far as its wave reaches (r m), his blade's light in the middle of it, the floor split from the Force Level that splits it */
export function diveFx(at, blade, lv, r){
  const S = LOOK.dive, c = air(blade), g = grandOf(lv), floor = floorUnder(at.x, at.y, at.z);
  dustRoll(at, { floor, ...S.roll, n: S.roll.n + 6 * g, speed: (r - 1.7) * 4.6, r0: 0.7 });
  plume(at, { ...LOOK.launch.plume, n: S.plume, up: [2, 6] }, 1 + 0.25 * g, ZERO, floor);
  stones(at, S.stones + S.stonesGrand * g, ZERO, false);
  for (let i = 0; i < S.lines; i++){   // the wind that came down with him, let out along the floor
    const a = (i + rand(-0.35, 0.35)) / S.lines * TAU, x = Math.cos(a), z = Math.sin(a), q = r * rand(0.8, 1.15);
    airLine(_a.set(at.x + x * 0.3, at.y + 0.9, at.z + z * 0.3), _b.set(at.x + x * 0.6, at.y + 0.1, at.z + z * 0.6), _p.set(at.x + x * q * 0.7, at.y + 0.1, at.z + z * q * 0.7), _v.set(at.x + x * q, at.y + rand(0.5, 1.2), at.z + z * q), { color: c, w: 0.05, len: 0.5, life: rand(0.24, 0.34), op: 0.6 });
  }
  grandSplit(at, blade, r, lv);
  pressAir(_p.set(at.x, at.y + 0.5, at.z), S.bend);
  flashLight(c, S.light + 3 * g, r * (1.1 + 0.7 * g), V3(at.x, at.y + 1.1, at.z), 0.32 + 0.12 * g);
  lightDust(_p.set(at.x, at.y + 0.8, at.z), { color: blade, k: S.glow + g, r: 3.2 + g, life: 0.5 });
  gust(V3(at.x, at.y + 0.4, at.z), r + 1, 22, 0.4);
}

// down again, v how he came in: set on the ground by the Force and running on, or let go from the top and landing hard (locomotion.js draws the hard one's shock)
export function touchFx(at, hard, v){
  const S = hard ? LOOK.hard : LOOK.soft, floor = floorUnder(at.x, at.y, at.z); _e.set(v.x, 0, v.z);
  dustRoll(at, { floor, ...S.roll, r0: hard ? 0.5 : 0.35, carry: _f.copy(_e).multiplyScalar(hard ? 0.12 : LOOK.soft.carry) });
  if (!hard){ gust(V3(at.x, at.y + 0.2, at.z), 2.5, 8, 0.3); return; }
  plume(at, { ...LOOK.launch.plume, n: S.plume, up: [1.5, 5] }, 1, _e.multiplyScalar(0.2), floor);
  stones(at, S.stones, _e, false);
  pressAir(_p.set(at.x, at.y + 0.3, at.z), S.bend);
  gust(V3(at.x, at.y + 0.3, at.z), 4.5, 17, 0.35);
}
