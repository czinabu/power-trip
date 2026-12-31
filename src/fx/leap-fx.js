// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE FORCE LEAP, DRAWN (player/jedi/leap.js says when): the ground let go of, rings of Force left hanging in the air on the
   climb with the wind tearing past, a hush at the top, a wide thin ring as the glide catches him, small ones trodden on the way down,
   and the mark closing on the foe a dive would fall on. Ink, like every power. All of it is emitted by time or by
   distance, so a slow machine draws the same leap. */

import { V3, rand } from '../utils.js';
import { inkSprite, sparks, groundRing, dustRing, puff } from './ink.js';
import { burst } from './particles.js';
import { flashLight } from './lights.js';
import { gust } from './wind.js';
import { grandBlast } from './force-grand.js';

const PALE = 0xdff3ff, BLUE = 0x7cc8ff, STONE = 0x8a7f72, UP = V3(0, 1, 0);
const flat = (pos, color, from, to, life, o = {}) => inkSprite({ pos, normal: UP, shape: 'ring', inner: o.inner || 0.88, color, size: [from, to], ease: o.ease || 3, life,
  op: o.op ?? 0.8, fadeAt: 0.3, coreW: 0.14, coreHot: 1.15, inkW: 0.16, delay: o.delay, vel: o.vel });

// the ground at his feet, and he is already off it
export function launchFx(ground, at, blade, lv = 1){
  grandBlast(ground, blade, 5, Math.min(lv, 6));   // (the stronger the Force, the more of the floor comes with him. A leap never splits it: data/force-grand.js)
  groundRing(ground, PALE, 4.5, 0.42, 0.95);
  groundRing(ground, blade, 7.5, 0.7, 0.55, { delay: 0.05, inner: 0.93 });
  dustRing(ground, 3.6);
  burst(V3(ground.x, ground.y + 0.2, ground.z), STONE, 9, 5, 8, 1);                                      // the floor comes up with him
  sparks(V3(ground.x, ground.y + 0.3, ground.z), PALE, 16, 17, { dir: UP, cone: 0.22, life: 0.42, grav: 6, stretch: 6, size: 0.46 });
  inkSprite({ pos: V3(at.x, ground.y + 0.35, at.z), shape: 'star', points: 8, sharp: 0.2, color: BLUE, size: [0.6, 3], life: 0.14, steps: 2, coreW: 0.42 });
  flashLight(BLUE, 3, 9, V3(ground.x, ground.y + 0.8, ground.z), 0.4);
  gust(V3(ground.x, ground.y + 0.4, ground.z), 6, 24, 0.45);                                            // capes, grass and loose things feel it
}

// going up (or, L null, coming down hard): the air streaks past him, and he leaves a ring every so often
export function climbFx(dt, pp, v, L){
  const sp = v.length(); if (sp < 3) return;
  const past = V3(-v.x / sp, -v.y / sp, -v.z / sp);
  acc += dt * sp * 3;
  for (; acc >= 1; acc--){
    const a = Math.random() * Math.PI * 2, r = rand(0.8, 2.6);
    sparks(V3(pp.x + Math.cos(a) * r - past.x * 1.6, pp.y + 1.1 - past.y * 1.8, pp.z + Math.sin(a) * r - past.z * 1.6), PALE, 1, sp * 2.6, { dir: past, cone: 0.03, life: 0.17, grav: 0, stretch: 9, size: 0.36 });
  }
  if (!L || L.rings >= 4 || pp.y < L.next) return;
  L.next = pp.y + 0.95; L.rings++;
  flat(V3(pp.x, pp.y - 0.1, pp.z), PALE, 0.6, 3.4 - L.rings * 0.45, 0.6, { op: 0.95 - L.rings * 0.08, inner: 0.84 });
}
let acc = 0;

// the top: he hangs, everything still but the motes and the robe spreading
export function topFx(pp){
  for (let i = 0; i < 7; i++){
    const a = i / 7 * Math.PI * 2 + rand(-0.3, 0.3), r = rand(0.7, 1.5);
    inkSprite({ pos: V3(pp.x + Math.cos(a) * r, pp.y + rand(-0.2, 1.4), pp.z + Math.sin(a) * r), vel: V3(0, rand(0.3, 0.9), 0), shape: 'star', points: 4, sharp: 0.2,
                color: BLUE, size: [0.26, 0.1], life: rand(0.5, 0.9), fadeAt: 0.5, rot: 0, coreW: 0.45, inkW: 0.16 });
  }
  gust(V3(pp.x, pp.y - 0.6, pp.z), 3, 7, 0.5, UP);   // the robe lifts and spreads
}

// ...and the glide takes his weight (k how fast he was falling, 0-1): the air packed flat under him, opening out from his feet, and the robe thrown up by it
export function catchFx(pp, k){
  flat(V3(pp.x, pp.y - 0.12, pp.z), PALE, 0.5, 2.6 + 2.6 * k, 0.46, { inner: 0.92, op: 0.85, ease: 4 });
  sparks(V3(pp.x, pp.y + 0.2, pp.z), PALE, 8, 9, { dir: V3(0, -1, 0), cone: 0.5, life: 0.25, grav: 0, stretch: 6, size: 0.36 });
  gust(V3(pp.x, pp.y - 0.5, pp.z), 3, 10 + 8 * k, 0.4, UP);
}

// down on the Force: a step trodden in the air now and then
export function driftFx(dt, pp, v, L){
  L.fx -= dt;
  if (L.fx > 0) return;
  L.fx = 0.34;
  flat(V3(pp.x, pp.y - 0.05, pp.z), BLUE, 0.35, 1.9, 0.5, { op: 0.5 });
  gust(V3(pp.x, pp.y - 0.4, pp.z), 2, 5, 0.3, UP);
}

// the foe below that a dive would fall on: a ring closing on its feet, over and over
export function markFx(e, blade){
  const p = e.group.position, big = e.t && e.t.heavy ? 1.4 : 1;
  inkSprite({ pos: V3(p.x, p.y + 0.14, p.z), normal: UP, shape: 'ring', inner: 0.8, color: blade, size: [3.6 * big, 1.5 * big], ease: 2, life: 0.4, op: 0.95,
              fadeAt: 0.6, coreW: 0.2, coreHot: 1.3, inkW: 0.2, follow: e.group, offset: V3(0, 0.14, 0) });
}

// down again: set on the ground by the Force, or let go from the top and landing hard (locomotion.js draws the hard one's shock)
export function touchFx(at, blade, hard){
  groundRing(at, hard ? PALE : BLUE, hard ? 4.5 : 2.8, 0.45, hard ? 0.8 : 0.6);
  if (hard){ dustRing(at, 2.8); gust(V3(at.x, at.y + 0.3, at.z), 4, 14, 0.35); return; }
  for (let n = 0; n < 6; n++){
    const a = n / 6 * Math.PI * 2 + rand(-0.2, 0.2);
    puff(V3(at.x + Math.cos(a) * 0.5, at.y + 0.2, at.z + Math.sin(a) * 0.5), STONE, 0.8, 0.45, V3(Math.cos(a) * 4, 0.4, Math.sin(a) * 4), { drag: 4, grow0: 0.4, op: 0.6, inkW: 0.04 });
  }
}
