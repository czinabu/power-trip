// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A LIGHTSABER THROUGH A WALL OR THE FLOOR: where the blade goes in it leaves a glowing groove along its way (fx/scorch.js: it
// cools to a burn, then fades) and throws a steady spray of melt back out of the cut. fx/trail.js calls it, every frame a hero's
// blade is in something solid. Numbers: data/saber-hits.js.

import * as THREE from 'three';
import { solids } from '../state.js';
import { solidAt, groundAt } from '../world/collision.js';
import { HIT } from '../data/saber-hits.js';
import { groove } from './scorch.js';
import { sparks, embers, inkSprite } from './ink.js';

const _p = new THREE.Vector3(), _q = new THREE.Vector3(), _way = new THREE.Vector3();
/* where a blade (emitter h, direction d, up to len) goes into something solid standing on the floor: the point on its face and the
   way that face looks. False when it is in nothing, or starts inside it */
export function bladeEntry(h, d, len, out, normal){
  if (solidAt(h.x, h.y, h.z)) return false;
  const STEP = 0.12;
  let t = 0, inside = false;
  for (t = STEP; t <= len + 1e-3; t += STEP){ _p.copy(h).addScaledVector(d, t); if (_p.y > 0.02 && solidAt(_p.x, _p.y, _p.z)){ inside = true; break; } }
  if (!inside) return false;
  let a = t - STEP, b = t;
  for (let i = 0; i < 5; i++){ const m = (a + b) / 2; _p.copy(h).addScaledVector(d, m); if (solidAt(_p.x, _p.y, _p.z)) b = m; else a = m; }
  out.copy(h).addScaledVector(d, a);
  // the face: of the solid it is up against, the side nearest the point
  let best = 0.12, found = false;
  for (const c of solids){
    if (c.mound || out.y > c.h + 0.12 || out.y < (c.y0 || 0) - 0.12) continue;
    const dx = out.x - c.x, dz = out.z - c.z;
    if (c.box){
      const ox = Math.abs(dx) - c.hx, oz = Math.abs(dz) - c.hz, oy = out.y - c.h, off = Math.max(ox, oz, oy);
      if (Math.abs(off) >= best) continue;
      best = Math.abs(off); found = true;
      if (off === oy) normal.set(0, 1, 0); else if (off === ox) normal.set(Math.sign(dx) || 1, 0, 0); else normal.set(0, 0, Math.sign(dz) || 1);
    } else {
      const r = Math.hypot(dx, dz), side = r - c.r, oy = out.y - c.h, off = Math.max(side, oy);
      if (Math.abs(off) >= best) continue;
      best = Math.abs(off); found = true;
      if (off === oy) normal.set(0, 1, 0); else normal.set(dx / (r || 1), 0, dz / (r || 1));
    }
  }
  return found;
}
/* where it goes into the floor (or the top of whatever stands under it) */
export function floorEntry(h, d, len, out, normal){
  if (d.y > -0.05) return false;
  _p.copy(h).addScaledVector(d, len);
  const g = groundAt(_p.x, _p.z, h.y), t = (h.y - g) / -d.y;
  if (t < 0.2 || t > len) return false;
  out.copy(h).addScaledVector(d, t); normal.set(0, 1, 0);
  return true;
}

const from = new THREE.Vector3(), face = new THREE.Vector3();
const start = new THREE.Vector3(), way = new THREE.Vector3();   // where the piece being cut began, and which way it runs
let open = false, acc = 0, piece = -1;
/* one frame of the blade in it: at `at` on a face looking `n`. dt: this frame. Draws the groove from where it was last, and the spray */
export function carve(at, n, color, dt, soft){
  if (open && (face.dot(n) < 0.9 || from.distanceTo(at) > 2.5)) open = false;   // round a corner, or somewhere else: a new groove
  if (!open){ open = true; piece = -1; from.copy(at); start.copy(at); face.copy(n); acc = HIT.wall.every; }
  const run = from.distanceTo(at);
  _way.subVectors(at, from);
  if (run >= HIT.wall.step){
    // one straight piece grows for as long as the cut runs straight; where it bends, the next one starts
    _q.copy(_way).normalize();
    if (piece >= 0 && _q.dot(way) < HIT.wall.bend){ start.copy(from); piece = -1; }
    if (piece >= 0 || start.distanceTo(at) >= HIT.wall.least){ piece = groove(start, at, n, HIT.wall.width, HIT.wall.hold, piece); way.subVectors(at, start).normalize(); }
    from.copy(at);
  }
  acc += dt;
  if (acc >= HIT.wall.every){
    const k = Math.min(3, Math.floor(acc / HIT.wall.every)); acc = 0;
    // thrown back off the face and on along the blade's way
    if (_way.lengthSq() > 1e-6) _way.normalize(); else _way.set(0, 0, 0);
    _way.multiplyScalar(0.7).addScaledVector(n, 0.8); _way.y += 0.25;
    _q.copy(at).addScaledVector(n, 0.03);
    if (!soft) sparks(_q, HIT.cut.hot, k * 2, 7, { dir: _way, cone: 0.45, life: 0.36, size: 0.38, grav: 17 });
    if (Math.random() < 0.35 * k) embers(_q, HIT.cut.molten, 1, 2.4, n);
    inkSprite({ pos: _q, shape: 'disc', color, size: [0.26, 0.34], life: 0.06, fadeAt: 0.3, coreW: 0.5, op: 0.8, pull: 0.12 });
  }
}
export function carveEnd(){ open = false; }
