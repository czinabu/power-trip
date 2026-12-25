// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE ARC TROOPER'S STRIKES, as they look and sound. Each has a shape of its own, so you can tell them apart across a
   fight:
     artillery  a streak down out of the sky, then a tall fountain of earth, grit raining back, a black crater
     gunship    the ship itself low over the line: engines lit, its shadow and its wash on the ground, door guns
                walking green bolts up it
     breach     a fan of fire thrown one way, flat and fast, and a fan of scorches
     ion        no fire at all: a blue dome that snaps out, arcs crawling over the ground, a glow that fades
   (the frag keeps the round orange blast: enemies/grenades.js.)
   strikeFx(d) plays one from plain numbers, so a co-op partner's browser draws the same strike (net/foefire.js 'stk').
   Nothing here hurts anyone: the damage is player/trooper/abilities.js, on the same clock. */

import * as THREE from 'three';
import { G } from '../state.js';
import { scene } from '../engine/renderer.js';
import { V3, rand, clamp } from '../utils.js';
import { S } from '../audio/sfx.js';
import { inkSprite, puff, sparks, groundRing, muzzleFlash } from './ink.js';
import { burst } from './particles.js';
import { flashLight } from './lights.js';
import { scorchGround } from './scorch.js';
import { gust } from './wind.js';
import { engine } from '../audio/sky.js';
import { event } from '../audio/events.js';
import { shipGeo, glowMat } from '../world/warfront.js';
import { squadDuck, squadCheer } from '../allies/squad-react.js';
import { playerPos } from '../player/helpers.js';
import { groundFire, updateGroundFire, resetTeachings } from '../player/teachings/mando.js';

const queue = [];   // { t, fn }
const at = (t, fn) => queue.push({ t, fn });
const shake = (p, amt, reach = 30) => { const q = playerPos(); G.shake = Math.max(G.shake, amt * clamp(1.25 - Math.hypot(p.x - q.x, p.z - q.z) / reach, 0, 1)); };

export function strikeFx(d){
  if (d.k === 'art') artillery(d);
  else if (d.k === 'gun') gunship(d);
  else if (d.k === 'br') breach(d);
  else if (d.k === 'fire') groundFire(d.x, d.z, Math.min(3, d.r), Math.min(8, d.t), false, 0, d.y);   // (a partner's SCORCHED GROUND: player/teachings/mando.js)
  else if (d.k === 'ion') ion(V3(d.x, d.y || 0, d.z), d.r);
}

/* ---------------- ARTILLERY ---------------- */
const SOIL = [0x6d5844, 0x57473a, 0x7d6a54];
function artillery(d){
  const last = Math.max(...d.s.map(s => s[2]));
  at(Math.max(0, d.s[0][2] - 0.5), () => squadDuck(last - d.s[0][2] + 0.9));
  for (const [x, z, t] of d.s){
    at(Math.max(0, t - 0.8), () => S.incoming(V3(x, 0.5, z), Math.min(t, 0.8), false));   // (ours, coming in)
    at(Math.max(0, t - 0.16), () => shell(x, z));
    if (d.big){ at(Math.max(0, t - 0.12), () => shell(x + 0.5, z)); at(Math.max(0, t - 0.14), () => shell(x - 0.4, z + 0.3)); at(t, () => { shake(V3(x, 0, z), 1.6, 60); groundRing(V3(x, 0.1, z), 0xffc890, d.r + 3, 0.5, 0.8); S.boom(V3(x, 0, z), 1.6); }); }   // (HAMMERFALL: data/teachings.js)
    at(t, () => crater(V3(x, 0, z), d.r));
  }
}
function shell(x, z){   // the round itself: a hot streak at the end of its fall
  const dir = V3(0.22, -1, 0.1).normalize();
  for (let i = 0; i < 3; i++) inkSprite({ pos: V3(x - dir.x * (16 - i * 5), -dir.y * (16 - i * 5), z - dir.z * (16 - i * 5)), vel: dir.clone().multiplyScalar(90), shape: 'star', points: 2, sharp: 0.05,
    color: 0xffc27a, size: [2.6, 1.6], life: 0.16, delay: i * 0.012, steps: 1, rot: Math.PI / 2 - 0.2, coreW: 0.5, inkW: 0.05 });
}
function crater(p, R){
  inkSprite({ pos: V3(p.x, 0.5, p.z), shape: 'star', points: 7, sharp: 0.16, color: 0xffd9a0, size: [R * 0.7, R * 1.5], life: 0.1, steps: 1, coreW: 0.5 });
  // the fountain: earth straight up in a narrow column, slower and wider toward the foot
  for (let i = 0; i < 9; i++){
    const up = 1 - i / 9, a = rand(0, 6.28), w = (1 - up) * 2.6 + 0.3;
    puff(V3(p.x + Math.cos(a) * w * 0.35, 0.3, p.z + Math.sin(a) * w * 0.35), SOIL[i % 3], R * (0.34 + 0.2 * (1 - up)), rand(0.75, 1.05), V3(Math.cos(a) * w, 6 + up * 15, Math.sin(a) * w),
      { drag: 1.5, grav: 15, grow0: 0.45, shade: 0.45, inkW: 0.05 });
  }
  for (let i = 0; i < 6; i++){ const a = i / 6 * 6.28 + rand(-0.3, 0.3); puff(V3(p.x + Math.cos(a) * R * 0.3, 0.3, p.z + Math.sin(a) * R * 0.3), SOIL[2], R * 0.36, 0.7, V3(Math.cos(a) * R * 2.4, 1.4, Math.sin(a) * R * 2.4), { drag: 3.4, grow0: 0.4, shade: 0.35, op: 0.75, inkW: 0.03 }); }
  burst(V3(p.x, 0.6, p.z), SOIL[1], 14, 7, 13, 1.3);   // clods
  sparks(V3(p.x, 0.4, p.z), 0xffb45a, 6, 12, { life: 0.35, up: 0.9, size: 0.5 });
  scorchGround(p, R * 1.5, { heat: 0.35, strength: 1 });
  flashLight(0xffc890, 8, R * 3, V3(p.x, 1.2, p.z), 0.16);
  gust(p, R * 2 + 3, 30, 0.5);
  shake(p, 0.7); S.boom(p, 1.25);
}

/* ---------------- THE BREACH ---------------- */
function breach({ x, z, fx, fz, r, a: arc }){
  const p = V3(x, 0.5, z), base = Math.atan2(fx, fz), n = 5;
  inkSprite({ pos: p, shape: 'star', points: 5, sharp: 0.14, color: 0xffe2a8, size: [1.2, 3.2], life: 0.09, steps: 1, coreW: 0.5 });
  for (let j = 0; j < n; j++){
    const a = base + (j / (n - 1) - 0.5) * 2 * arc * 0.82, dx = Math.sin(a), dz = Math.cos(a);
    for (let i = 0; i < 4; i++){
      const v = 14 + i * 9;
      puff(V3(x + dx * 0.5, 0.75, z + dz * 0.5), 0xffe9a0, 0.75 + i * 0.22, 0.32 + i * 0.05, V3(dx * v, rand(0.2, 1.2), dz * v),
        { ramp: [[0, 0xfff0b0], [0.2, 0xffb03a], [0.45, 0xf0601c], [0.7, 0x4a3a34]], drag: 4.2, grow0: 0.35, inkW: 0.08 });
    }
    sparks(p, 0xffc060, 5, 30, { dir: V3(dx, 0.08, dz), cone: 0.14, life: 0.26, grav: 3, stretch: 3, size: 0.5 });
    for (const k of [0.3, 0.62]) scorchGround(V3(x + dx * r * k, 0, z + dz * r * k), 1.5 + k * 1.6, { heat: 0.9, strength: 0.75 });
  }
  flashLight(0xffa040, 11, r * 2, V3(x + fx * 2, 1.2, z + fz * 2), 0.2);
  gust(p, r + 3, 34, 0.4);
  shake(p, 0.8); S.boom(p, 1);
}

/* ---------------- THE ION BURST ---------------- */
const domeGeo = new THREE.SphereGeometry(1, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2);
function ion(p, R){
  const dome = new THREE.Mesh(domeGeo, new THREE.MeshBasicMaterial({ color: 0x8fe4ff, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, blending: THREE.AdditiveBlending }));
  const glow = new THREE.Mesh(new THREE.CircleGeometry(1, 36), new THREE.MeshBasicMaterial({ color: 0x3aa8ff, transparent: true, opacity: 0.45, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending }));
  dome.position.copy(p); glow.position.set(p.x, p.y + 0.06, p.z); glow.rotation.x = -Math.PI / 2; glow.renderOrder = 4;
  scene.add(dome, glow);
  live.push({ t: 0, T: 1.7, step(k, t){
    const g = 1 - (1 - clamp(t / 0.22, 0, 1)) ** 3;
    dome.scale.set(R * g, R * 0.62 * g, R * g); dome.material.opacity = 0.5 * Math.max(0, 1 - t / 0.42); dome.visible = t < 0.42;
    glow.scale.setScalar(R * g); glow.material.opacity = 0.42 * (1 - k) * (0.75 + 0.25 * Math.sin(t * 40));
  }, end(){ scene.remove(dome, glow); dome.material.dispose(); glow.geometry.dispose(); glow.material.dispose(); } });
  groundRing(p, 0x7fd8ff, R + 0.6, 0.3, 1);
  for (let i = 0; i < 9; i++) at(i * 0.09, () => {   // arcs crawling out over the ground
    const a = rand(0, 6.28); let x = p.x + Math.cos(a) * 0.5, z = p.z + Math.sin(a) * 0.5, h = a;
    for (let s = 0; s < 4; s++){
      const L = R / 4.4; h += rand(-0.7, 0.7);
      const nx = x + Math.cos(h) * L, nz = z + Math.sin(h) * L;
      sparks(V3(x, p.y + 0.2, z), 0xbdf2ff, 2, L * 7, { dir: V3(nx - x, 0.05, nz - z).normalize(), cone: 0.03, life: 0.14, grav: 0, stretch: 5, size: 0.45 });
      x = nx; z = nz;
    }
  });
  flashLight(0x6accff, 9, R * 2.6, V3(p.x, p.y + 1.2, p.z), 0.4);
  shake(p, 0.22);
  event('ion', p, { k: 1.3 });
}

/* ---------------- THE GUNSHIP ---------------- */
const live = [];
const hullMat = new THREE.MeshToonMaterial({ vertexColors: true, emissive: 0x1c2430 });   // (this close it isn't hazed as the far fleet is)
const SCALE = 0.44, BOLT_V = 85, GREEN = 0x7dff9a;
const boltGeo = new THREE.BoxGeometry(0.16, 0.16, 2.6), boltMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.55, 2.2, 0.8), toneMapped: false });
let shadowGeo = null;
function shadow(){   // the hull, the wings and the tail, flat on the ground
  if (!shadowGeo){
    const s = new THREE.Shape();
    [[0, 14], [2.4, 11], [2.7, 3], [11.6, 0.5], [11.8, -5], [10.4, -6], [3, -3.5], [3.8, -11], [-3.8, -11], [-3, -3.5], [-10.4, -6], [-11.8, -5], [-11.6, 0.5], [-2.7, 3], [-2.4, 11]].forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y));
    shadowGeo = new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2).scale(1, 1, -1);
  }
  const m = new THREE.Mesh(shadowGeo, new THREE.MeshBasicMaterial({ color: 0x0a0c18, transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide }));
  m.renderOrder = 3; return m;
}
function gunship({ x, z, ux, uz, len, T, s, r }){
  const q = shipGeo('gunship', { color: 0xd4d8da, color2: 0x2a6796 }), g = new THREE.Group(), eng = new THREE.Mesh(q.eng, glowMat(q.glow)), sh = shadow();
  g.add(new THREE.Mesh(q.geo, hullMat), eng);
  g.scale.setScalar(SCALE); sh.scale.setScalar(SCALE); g.rotation.order = sh.rotation.order = 'YXZ';
  const yaw = Math.atan2(ux, uz); g.rotation.y = sh.rotation.y = yaw;
  scene.add(engine(g, 'gunship', { size: 1.1, bus: 'sfx' }), sh);
  const bolts = [], shots = s.flatMap(([bx, bz, t], i) => [0, 1, 2].map(j => ({ x: bx + rand(-0.7, 0.7), z: bz + rand(-0.7, 0.7), t: t - 0.12 + j * 0.05, side: (i + j) % 2 ? 1 : -1 })));
  // down out of the sky behind him, level and low along the line, then up and away
  const ease = (a, b, k) => { const w = clamp((k - a) / (b - a), 0, 1); return w * w * (3 - 2 * w); };
  const pos = (k) => V3(x + ux * len * k, 7.6 + 9 * (1 - ease(0, 0.34, k)) + 13 * ease(0.66, 1, k), z + uz * len * k);
  let dust = 0, clear = false;
  const endAt = Math.max(...s.map(b => b[2]));
  live.push({ t: 0, T, step(k, t, dt){
    g.position.copy(pos(k));
    g.rotation.x = 0.16 * (1 - ease(0.1, 0.36, k)) - 0.3 * ease(0.62, 0.8, k); g.rotation.z = Math.sin(t * 2.2) * 0.05;   // nose down on the way in, up on the way out
    eng.scale.setScalar(1 + 0.06 * Math.sin(t * 60));
    const low = clamp((15 - g.position.y) / 6.5, 0, 1);
    sh.position.set(g.position.x + 0.8, 0.08, g.position.z + 0.5); sh.material.opacity = 0.18 + 0.28 * low;
    if ((dust -= dt) <= 0){   // the wash, kicked out to both sides
      dust = 0.055;
      for (const w of [-1, 1]) puff(V3(g.position.x + uz * w * rand(1, 3), 0.3, g.position.z - ux * w * rand(1, 3)), 0xb0a48f, rand(0.9, 1.5) * (0.5 + low * 0.5), rand(0.5, 0.8), V3(uz * w * 7 + ux * 5, rand(0.6, 1.6), -ux * w * 7 + uz * 5), { drag: 3, grow0: 0.35, shade: 0.25, op: 0.6 * (0.4 + low * 0.6), inkW: 0.02 });
      gust(g.position, 10, 20, 0.12);
    }
    for (const b of shots){
      if (b.gone) continue;
      const from = V3(b.side * 2.9, -0.6, 2.4).multiplyScalar(SCALE).applyAxisAngle(UP, yaw).add(g.position), to = V3(b.x, 0, b.z), D = from.distanceTo(to);
      if (t < b.t - D / BOLT_V) continue;
      b.gone = true;
      const dir = to.sub(from).normalize(), m = new THREE.Mesh(boltGeo, boltMat);
      m.position.copy(from); m.quaternion.setFromUnitVectors(FWD, dir); scene.add(m); bolts.push({ m, dir, left: D });
      muzzleFlash(from, dir, GREEN, 1.5); S.gun('cannon', { pos: from, k: 0.8 });
    }
    for (let i = bolts.length - 1; i >= 0; i--){ const b = bolts[i], d = BOLT_V * dt; b.m.position.addScaledVector(b.dir, d); if ((b.left -= d) <= 0){ scene.remove(b.m); bolts.splice(i, 1); } }
    if (!clear && t > endAt + 0.45){ clear = true; squadCheer(); }
  }, end(){ scene.remove(g, sh); sh.material.dispose(); for (const b of bolts) scene.remove(b.m); } });
  for (const [bx, bz, t] of s) at(t, () => strafed(V3(bx, 0, bz), r));
  at(T * 0.45, () => shake(playerPos(), 0.25));   // (as it goes over: its roar comes with it, audio/sky.js)
}
const UP = V3(0, 1, 0), FWD = V3(0, 0, 1);
function strafed(p, R){   // a stitched line: small sharp hits, green at the heart, a dirt kick
  inkSprite({ pos: V3(p.x, 0.6, p.z), shape: 'star', points: 6, sharp: 0.18, color: 0xb8ffc8, size: [R * 0.6, R * 1.7], life: 0.13, fadeAt: 0.3, steps: 2, coreW: 0.45 });
  for (let i = 0; i < 6; i++){ const a = i / 6 * 6.28 + rand(-0.4, 0.4); puff(V3(p.x + Math.cos(a) * 0.4, 0.4, p.z + Math.sin(a) * 0.4), 0xffe0a0, R * rand(0.3, 0.42), rand(0.4, 0.6), V3(Math.cos(a) * R * 1.8, rand(2.5, 6), Math.sin(a) * R * 1.8), { ramp: [[0, 0xe8ffd8], [0.14, 0xffc860], [0.36, 0xe06a28], [0.6, 0x5a4c42]], drag: 3, grav: 2 }); }
  groundRing(p, GREEN, R + 0.8, 0.28, 0.9);
  sparks(V3(p.x, 0.4, p.z), 0x9affb0, 8, 15, { life: 0.3, up: 0.7, size: 0.55 });
  scorchGround(p, R * 0.95, { heat: 1, strength: 0.8 });
  flashLight(0x9affa8, 9, R * 2.6, V3(p.x, 1.2, p.z), 0.16);
  shake(p, 0.6); S.boom(p, 0.85);
}

export function updateStrikeFx(dt){
  updateGroundFire(dt);
  for (let i = queue.length - 1; i >= 0; i--){ const q = queue[i]; if ((q.t -= dt) <= 0){ queue.splice(i, 1); q.fn(); } }
  for (let i = live.length - 1; i >= 0; i--){
    const L = live[i]; L.t += dt;
    if (L.t >= L.T){ live.splice(i, 1); L.end(); } else L.step(L.t / L.T, L.t, dt);
  }
}
export function resetStrikeFx(){ resetTeachings(); queue.length = 0; for (const L of live) L.end(); live.length = 0; }
export const strikesLive = () => ({ queue: queue.length, live: live.length });   // (the smoke tests)
